// Feed do catálogo Pinterest gerado na hora a partir do MESMO CSV do Drive.
// Só produtos próprios (afiliado Shopee nunca entra no catálogo).
// Assim, atualizar o CSV do Drive atualiza site e Pinterest juntos.
const DRIVE_CSV = "https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download";
const COLUNAS = ["id","title","description","link","image_link","additional_image_link","price","availability","brand","product_type","condition"];

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (q) { if (c === '"' && n === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && n === "\n") i++; row.push(cell); cell = ""; if (row.some(v => v.trim() !== "")) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some(v => v.trim() !== "")) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1).map(r => { const o = {}; head.forEach((h, i) => o[h] = (r[i] || "").trim()); return o; });
}
const esc = v => /[",\n]/.test(v || "") ? '"' + String(v).replace(/"/g, '""') + '"' : (v || "");

export async function onRequest() {
  try {
  const r = await fetch(DRIVE_CSV + "&_=" + Date.now(), {
    headers: { "Cache-Control": "no-cache" },
  });
  if (!r.ok) return new Response("erro Drive " + r.status, { status: 502, headers: { "Cache-Control": "no-store" } });
  const produtos = parseCSV(await r.text()).filter(p =>
    p.title && !(p.tipo || "").includes("afiliado") && !/shopee\.com\.br/.test(p.link || ""));
  const linhas = [COLUNAS.join(",")];
  for (const p of produtos) {
    linhas.push(COLUNAS.map(c => {
      let v = p[c] || "";
      if (c === "image_link" || c === "additional_image_link") v = v.replace(/\.svg(\?|$)/g, ".png$1");
      return esc(v);
    }).join(","));
  }
  return new Response(linhas.join("\n") + "\n", {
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
