/**
 * Las páginas de error de la plataforma (413, 502, 504…) llegan en HTML, no en JSON. Un error al leerlas
 * nunca reemplaza el mensaje claro que ya tiene la pantalla.
 */
export async function readJsonResponse<T extends object>(response: Response): Promise<Partial<T>> {
  try {
    const payload: unknown = await response.json();
    return payload && typeof payload === "object" ? (payload as Partial<T>) : {};
  } catch {
    return {};
  }
}
