import { strict as assert } from "node:assert";
import { test } from "node:test";
import { safeReturnPath } from "../src/lib/return-path";

const origin = "https://chetechstore.com";

test("conserva las rutas internas, con su búsqueda y su ancla", () => {
  assert.equal(safeReturnPath("/carrito"), "/carrito");
  assert.equal(
    safeReturnPath("/cuenta/pedidos?pagina=2#detalle"),
    "/cuenta/pedidos?pagina=2#detalle",
  );
  assert.equal(safeReturnPath("/productos?buscar=placa+lg"), "/productos?buscar=placa+lg");
});

test("usa la ruta de respaldo si falta el valor", () => {
  assert.equal(safeReturnPath(undefined), "/cuenta");
  assert.equal(safeReturnPath(null, "/"), "/");
  assert.equal(safeReturnPath(""), "/cuenta");
});

test("rechaza toda ruta que pueda terminar en otro dominio", () => {
  const ataques = [
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    decodeURIComponent("/%09/evil.com"),
    decodeURIComponent("/%0a/evil.com"),
    "/\u0000/evil.com",
  ];
  for (const ataque of ataques) {
    const resultado = safeReturnPath(ataque);
    assert.equal(resultado, "/cuenta", `${JSON.stringify(ataque)} debería usar el respaldo`);
    assert.equal(new URL(resultado, origin).origin, origin);
  }
});
