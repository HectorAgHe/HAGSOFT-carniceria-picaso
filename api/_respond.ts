/**
 * Utilidad común para las funciones de Vercel en api/.
 * Vercel no ejecuta el Express de src/server.ts: cada archivo de api/ es una función
 * independiente que responde la misma ruta (/api/store, /api/catalog, ...).
 * En local y en cualquier hosting con Node se sigue usando src/server.ts.
 */
export async function respond(label: string, load: () => Promise<unknown>, errorMsg: string) {
  try {
    return Response.json(await load(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error(`[${label}]`, err);
    return Response.json({ error: errorMsg }, { status: 500 });
  }
}
