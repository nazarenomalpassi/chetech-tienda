import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeReturnPath } from "@/lib/auth";
import { siteConfig } from "@/config/site";

// Detrás del proxy de Railway, request.url trae la dirección interna (localhost:8080).
// En producción se vuelve siempre al dominio público configurado.
function siteBase(request: NextRequest) {
  return process.env.NODE_ENV === "production" ? siteConfig.baseUrl : request.url;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const next = safeReturnPath(request.nextUrl.searchParams.get("next"), "/cuenta");
  const supabase = await createServerSupabaseClient();
  let error = null;
  if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else if (tokenHash && type)
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  else error = new Error("missing_token");
  if (error) return NextResponse.redirect(new URL("/ingresar?error=enlace-invalido", siteBase(request)));
  // Con el mail recién confirmado, los pedidos que hizo sin cuenta pasan a su cuenta.
  await supabase.rpc("storefront_claim_guest_orders").then(
    () => undefined,
    () => undefined,
  );
  return NextResponse.redirect(new URL(next, siteBase(request)));
}
