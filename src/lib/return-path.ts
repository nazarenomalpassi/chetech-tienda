const RETURN_PATH_BASE = "https://return-path.invalid";
// Los navegadores y `new URL` borran tabulaciones y saltos de línea: "/\t/sitio.com" termina siendo
// "//sitio.com", otro dominio. Por eso se rechaza cualquier carácter de control antes de resolver.
const UNSAFE_RETURN_PATH = /[\\\u0000-\u001F\u007F]/;

/** Devuelve una ruta interna segura para volver después del ingreso, o `fallback` si no lo es. */
export function safeReturnPath(
  value: FormDataEntryValue | string | null | undefined,
  fallback = "/cuenta",
) {
  const candidate = typeof value === "string" ? value.slice(0, 300) : "";
  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    UNSAFE_RETURN_PATH.test(candidate)
  )
    return fallback;

  try {
    const resolved = new URL(candidate, RETURN_PATH_BASE);
    if (resolved.origin !== RETURN_PATH_BASE) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
