// Bulk Pinterest (CSV oficial) gerado na hora a partir do MESMO CSV do Drive.
// 100 Pins = 50 produtos mais recentes com foto JPG/PNG x 2 Pins.
// Pasta Papelaria, Publish date (UTC) futura, 3-5 Pins por hora-relógio,
// janela 04:00-23:00 America/Sao_Paulo (UTC-3, sem horário de verão).
// A extensão baixa este arquivo e importa em Configurações > Importar conteúdo.
const DRIVE_CSV = "https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download";
const COLUNAS = ["Title", "Media URL", "Pinterest board", "Thumbnail", "Description", "Link", "Publish date", "Keywords"];
const TOTAL_PRODUTOS = 50;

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
const corta = (v, max) => { v = String(v || "").replace(/\s+/g, " ").trim(); return v.length <= max ? v : v.slice(0, max - 1).trimEnd() + "…"; };

// Aleatório com semente (mesmo dia + mesmos produtos = mesmo agendamento,
// baixar de novo não muda as datas nem duplica a leva).
function rng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  return function () {
    h += 0x6D2B79F5; let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Slots futuros: começa na próxima hora cheia local, 3-5 por hora-relógio,
// só entre 04:00 e 22:59 locais. Retorna datas em UTC.
function slots(total, rand) {
  const out = [];
  const agoraLocal = new Date(Date.now() - 3 * 3600e3); // relógio de SP em campos UTC
  let cursor = Date.UTC(agoraLocal.getUTCFullYear(), agoraLocal.getUTCMonth(), agoraLocal.getUTCDate(), agoraLocal.getUTCHours() + 1, 0, 0);
  while (out.length < total) {
    const d = new Date(cursor);
    const horaLocal = d.getUTCHours();
    if (horaLocal >= 4 && horaLocal <= 22) {
      const qtd = 3 + Math.floor(rand() * 3); // 3, 4 ou 5
      const minutos = new Set();
      while (minutos.size < qtd) minutos.add(2 + Math.floor(rand() * 56));
      for (const m of [...minutos].sort((a, b) => a - b)) {
        if (out.length >= total) break;
        out.push(new Date(cursor + m * 60e3 + 3 * 3600e3)); // local -> UTC
      }
    }
    cursor += 3600e3;
  }
  return out;
}
const fmtUTC = d => d.toISOString().slice(0, 19); // 2026-12-27T07:02:00 (UTC, formato da ajuda)

export async function onRequest() {
  try {
    const r = await fetch(DRIVE_CSV + "&_=" + Date.now(), { headers: { "Cache-Control": "no-cache" } });
    if (!r.ok) return new Response("erro Drive " + r.status, { status: 502, headers: { "Cache-Control": "no-store" } });
    const todos = parseCSV(await r.text()).filter(p =>
      p.title && p.link && /^https?:\/\//.test(p.image_link || "") && /\.(jpe?g|png)(\?|$)/i.test(p.image_link));
    const produtos = todos.slice(-TOTAL_PRODUTOS); // mais recentes (fim do CSV)
    if (!produtos.length) return new Response("sem produtos com foto no CSV do Drive", { status: 502, headers: { "Cache-Control": "no-store" } });

    const hojeLocal = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const rand = rng(hojeLocal + "|" + produtos[0].id + "|" + produtos[produtos.length - 1].id + "|" + produtos.length);
    const datas = slots(produtos.length * 2, rand);

    const linhas = [COLUNAS.join(",")];
    produtos.forEach((p, i) => {
      const img1 = p.image_link;
      const img2 = /\.(jpe?g|png)(\?|$)/i.test(p.additional_image_link || "")
        ? p.additional_image_link
        : img1.replace(/\.jpe?g(\?|$)/i, "$1"); // mesma foto real, URL variante
      let desc = corta(p.description || p.title, 500);
      if (/shopee\.com\.br/.test(p.link) && !/afiliado/i.test(desc)) desc = corta(desc + " Link de afiliado.", 500);
      const base = corta(p.title, 100);
      const detalhe = corta(p.title, 90) + " — detalhe";
      [[base, img1], [detalhe, img2]].forEach(([titulo, img], j) => {
        linhas.push([titulo, img, "Papelaria", "", desc, p.link, fmtUTC(datas[i * 2 + j]), p.keywords || "papelaria personalizada"]
          .map(esc).join(","));
      });
    });

    return new Response(linhas.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="pinterest-bulk.csv"',
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "CDN-Cache-Control": "no-store",
        "X-Fonte-Produtos": "google-drive",
        "X-Total-Pins": String(produtos.length * 2),
      },
    });
  } catch (e) {
    return new Response("erro bulk Pinterest: " + (e && e.message), { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
