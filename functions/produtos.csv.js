// Proxy same-origin do CSV do Google Drive (mesmo arquivo, sempre atualizado).
// Evita CORS/CORP do Drive no navegador e qualquer cache: cada leitura
// busca o arquivo atual no Drive. O site NÃO depende do CSV do Git.
const DRIVE_CSV = "https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download";

export async function onRequest() {
  try {
  const url = DRIVE_CSV + "&_=" + Date.now();
  const r = await fetch(url, {
    headers: { "Cache-Control": "no-cache" },
  });
  if (!r.ok) {
    return new Response("erro ao ler CSV do Drive: " + r.status, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const texto = await r.text();
  return new Response(texto, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "CDN-Cache-Control": "no-store",
      "X-Fonte-Produtos": "google-drive",
    },
  });
  } catch (e) {
    return new Response("erro proxy Drive: " + (e && e.message), { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
