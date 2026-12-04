import { after, NextResponse } from "next/server";
import { mercadoPagoConfig, verifySignature } from "@/lib/commerce/mercadopago";
import { applyMercadoPagoPayment } from "@/lib/commerce/payments";
import { afterOrderChange } from "@/lib/commerce/after-order-change";
import { createServiceClient } from "@/lib/supabase/service";

// Aviso de pago de Mercado Pago. Solo se acepta con firma válida y el pago se vuelve a consultar antes de
// tocar el pedido; aplicar el mismo pago dos veces no cambia nada.
export async function POST(request: Request) {
  const config = mercadoPagoConfig();
  const service = createServiceClient();
  if (!config || !service || !config.webhookSecret) {
    return NextResponse.json({ error: "Mercado Pago no está configurado." }, { status: 503 });
  }

  const url = new URL(request.url);
  const body = (await request.json().catch(() => ({}))) as { type?: string; action?: string; data?: { id?: unknown } };
  const type = url.searchParams.get("type") ?? body.type ?? "";
  const dataId = url.searchParams.get("data.id") ?? String(body.data?.id ?? "");
  if (!dataId) return NextResponse.json({ ok: true, ignored: "sin id" });

  const valid = verifySignature({
    signature: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId,
    secret: config.webhookSecret,
  });
  if (!valid) return NextResponse.json({ error: "Firma inválida." }, { status: 401 });

  if (type !== "payment") return NextResponse.json({ ok: true, ignored: type || "sin tipo" });

  try {
    // Aplicar un pago es idempotente: un aviso repetido no duplica nada. El aviso se anota recién después
    // de procesarlo, así un intento que falla no deja marcado como "ya visto" el reintento de Mercado Pago.
    const result = await applyMercadoPagoPayment(dataId);
    const eventKey = `${type}:${dataId}:${request.headers.get("x-request-id") ?? ""}`;
    await service
      .rpc("storefront_register_webhook", { p_provider: "mercadopago", p_event_key: eventKey.slice(0, 200) })
      .then(
        () => undefined,
        () => undefined,
      );
    after(() => afterOrderChange(result.ok ? result.order.id : null));
    return NextResponse.json({ ok: result.ok });
  } catch (cause) {
    console.error("Error al procesar el aviso de Mercado Pago", cause);
    // 500 hace que Mercado Pago reintente más tarde.
    return NextResponse.json({ error: "No se pudo procesar el aviso." }, { status: 500 });
  }
}
