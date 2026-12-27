// Feed RSS 2.0 (auto-publish Pinterest) gerado na hora do MESMO CSV do Drive.
// Item: title, link, description (com imagem), media:content/enclosure, guid, pubDate.
// Mais recentes primeiro. pubDate estável por posição no CSV (produto novo no
// fim = data mais nova), pra o Pinterest detectar só itens novos sem duplicar.
const DRIVE_CSV = "https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download";
const SITE = "https://melinaebielachadinhos.mwms.com.br";
const BASE = Date.UTC(2026, 11, 1, 12, 0, 0); // 2026-12-01T12:00Z + 1h por produto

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
const xml = v => String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cdata = v => "<![CDATA[" + String(v || "").replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>";
const corta = (v, max) => { v = String(v || "").replace(/\s+/g, " ").trim(); return v.length <= max ? v : v.slice(0, max - 1).trimEnd() + "…"; };
const tipoImg = u => /\.png(\?|$)/i.test(u) ? "image/png" : "image/jpeg";

export async function onRequest() {
  try {
    const r = await fetch(DRIVE_CSV + "&_=" + Date.now(), { headers: { "Cache-Control": "no-cache" } });
    if (!r.ok) return new Response("erro Drive " + r.status, { status: 502, headers: { "Cache-Control": "no-store" } });
    const todos = parseCSV(await r.text())
      .map((p, i) => ({ ...p, _pos: i }))
      .filter(p => p.title && p.link && /^https?:\/\//.test(p.image_link || "") && /\.(jpe?g|png)(\?|$)/i.test(p.image_link));
    if (!todos.length) return new Response("sem produtos com foto no CSV do Drive", { status: 502, headers: { "Cache-Control": "no-store" } });
    const produtos = [...todos].reverse(); // recentes primeiro

    const itens = produtos.map(p => {
      const titulo = corta(p.title, 100);
      const preco = p.price ? " Preço: R$ " + p.price.replace(/\s*BRL/i, "").replace(".", ",") + "." : "";
      const afiliado = /afiliado/i.test(p.tipo || "") || /shopee\.com\.br/i.test(p.link) ? " Link de afiliado." : "";
      const desc = corta(p.description || p.title, 480) + preco + afiliado;
      const pub = new Date(BASE + p._pos * 3600e3).toUTCString();
      // Pin aponta pro detalhe no site (botão Comprar leva ao afiliado/WhatsApp),
      // não direto pra Shopee: domínio reivindicado e clique rastreável na vitrine.
      const detalhe = SITE + "/?produto=" + encodeURIComponent(p.id || p.title);
      return [
        "    <item>",
        "      <title>" + xml(titulo) + "</title>",
        "      <link>" + xml(detalhe) + "</link>",
        "      <guid isPermaLink=\"false\">" + xml(p.id || detalhe) + "</guid>",
        "      <pubDate>" + pub + "</pubDate>",
        "      <description>" + cdata('<img src="' + p.image_link + '" alt="' + titulo.replace(/"/g, "") + '" /><p>' + desc + "</p>") + "</description>",
        '      <media:content url="' + xml(p.image_link) + '" medium="image" type="' + tipoImg(p.image_link) + '" />',
        '      <enclosure url="' + xml(p.image_link) + '" type="' + tipoImg(p.image_link) + '" length="0" />',
        "    </item>",
      ].join("\n");
    }).join("\n");

    const feed = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">',
      "  <channel>",
      "    <title>Melina &amp; Biel Achadinhos — Papelaria Personalizada</title>",
      "    <link>" + SITE + "/</link>",
      '    <atom:link href="' + SITE + '/rss.xml" rel="self" type="application/rss+xml" />',
      "    <description>Achadinhos de papelaria personalizada e adesivos próprios. Alguns links são de afiliado.</description>",
      "    <language>pt-BR</language>",
      "    <lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>",
      itens,
      "  </channel>",
      "</rss>",
    ].join("\n");

    return new Response(feed, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "CDN-Cache-Control": "no-store",
        "X-Fonte-Produtos": "google-drive",
        "X-Total-Itens": String(produtos.length),
      },
    });
  } catch (e) {
    return new Response("erro rss: " + (e && e.message), { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
