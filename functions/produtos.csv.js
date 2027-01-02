// Proxy same-origin da planilha de papelaria (Google Sheets), fonte
// principal da vitrine desde 01/01/2027 (decisão do usuário).
// Planilha "Links afiliados shopee", aba Página1, sem cabeçalho:
// A=título, B=link de afiliado, C=imagem, D=preço.
// Aqui ela vira CSV com cabeçalho no formato que assets/produtos.js lê.
// Sem cache: cada leitura busca a planilha atual.
// O CSV do Drive continua existindo para RSS/bulk do Pinterest
// (functions/rss.xml.js e pinterest-bulk.csv.js), alimentado pelas rodadas.
const PLANILHA_CSV =
  "https://docs.google.com/spreadsheets/d/1xhEXLzj8v3xETlfavC9sGN_OCINZZzOW_mHHhWiCfKo/export?format=csv&gid=0";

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
  return rows;
}
const esc = v => '"' + String(v || "").replace(/"/g, '""') + '"';

export async function onRequest() {
  try {
    const r = await fetch(PLANILHA_CSV + "&_=" + Date.now(), {
      headers: { "Cache-Control": "no-cache" },
      redirect: "follow",
    });
    if (!r.ok) {
      return new Response("erro ao ler planilha: " + r.status, {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }
    const linhas = parseCSV(await r.text())
      .map(c => [(c[0] || "").trim(), (c[1] || "").trim(), (c[2] || "").trim(), (c[3] || "").trim()])
      .filter(c => c[0] && c[1]);
    const saida = ["title,link,image_link,price,tipo,product_type"];
    for (const [title, link, image, price] of linhas) {
      const afiliado = /shopee\.com\.br/.test(link);
      saida.push([
        esc(title), esc(link), esc(image), esc(price),
        afiliado ? "afiliado_shopee" : "proprio",
        esc("Achadinhos de Papelaria Personalizada"),
      ].join(","));
    }
    return new Response(saida.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "CDN-Cache-Control": "no-store",
        "X-Fonte-Produtos": "google-sheets",
        "X-Total-Produtos": String(linhas.length),
      },
    });
  } catch (e) {
    return new Response("erro proxy planilha: " + (e && e.message), { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
