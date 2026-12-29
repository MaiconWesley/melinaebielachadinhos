// API de fontes de achadinhos (Cloudflare Pages Functions).
// Transforma sites publicos de achadinhos em RSS/JSON/CSV no dominio da
// vitrine, no formato que o Pega Oferta le em Fontes (RSS: title/link/
// description com preco "de R$ X por R$ Y"/media:content). O link entregue
// e o link da loja (de afiliado do site de origem); quem converte a tag
// para a do usuario e o fluxo de conversao do Pega Oferta.
const SITE = "https://melinaebielachadinhos.mwms.com.br";
const UA = "Mozilla/5.0 (compatible; MelinaBielAchadinhosAPI/1.0; +" + SITE + "/api/achadinhos)";

export const FONTES = {
  "achados-do-dia": { nome: "Achados do Dia", origem: "https://achadosdodia.github.io/" },
  "achadinhos-do-momento": { nome: "Achadinhos do Momento", origem: "https://achadinhosdomomento.com.br/" },
};

const LOJAS = {
  ml: "Mercado Livre", shp: "Shopee", amz: "Amazon", mgl: "Magalu",
  ali: "AliExpress", shein: "Shein", casasbahia: "Casas Bahia",
};
const DOMINIOS_LOJA = [
  [/mercadolivre\.com|meli\.la|mercadolibre\./i, "Mercado Livre"],
  [/shopee\.com/i, "Shopee"],
  [/amazon\.com|amzn\.to/i, "Amazon"],
  [/magazineluiza\.com|magazinevoce\.com|magalu/i, "Magalu"],
  [/aliexpress\.com|s\.click\.aliexpress/i, "AliExpress"],
  [/shein\.com/i, "Shein"],
  [/casasbahia\.com/i, "Casas Bahia"],
  [/grupoboticario\.com|boticario\.com/i, "Grupo Boticário"],
  [/americanas\.com/i, "Americanas"],
  [/kabum\.com/i, "KaBuM!"],
];
export const lojaDoLink = (u) => {
  for (const [re, nome] of DOMINIOS_LOJA) if (re.test(u || "")) return nome;
  return "";
};

const decode = (v) => String(v || "")
  .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const texto = (v) => decode(String(v || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const xml = (v) => String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cdata = (v) => "<![CDATA[" + String(v || "").replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>";
export const brl = (n) => "R$ " + Number(n || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export function precoBR(v) {
  if (typeof v === "number") return v > 0 ? v : 0;
  const m = String(v || "").replace(/\s/g, "").match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
const abs = (u, base) => { try { return new URL(decode(u), base).href; } catch { return ""; } };
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };

async function buscar(url, accept) {
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Accept: accept || "text/html,application/xhtml+xml,application/json,*/*", "Accept-Language": "pt-BR" },
    cf: { cacheTtl: 600, cacheEverything: true },
  });
  if (!r.ok) throw new Error(url + " respondeu HTTP " + r.status);
  return r.text();
}

function normalizar(p, fonte) {
  const link = abs(p.link, FONTES[fonte].origem);
  const titulo = texto(p.titulo).replace(/\bde\s+R\$\s*[\d.]+,\d{2}\s+por\s+R\$\s*[\d.]+,\d{2}/gi, "")
    .replace(/R\$\s*[\d.]+,\d{2}/g, "").replace(/\s{2,}/g, " ").trim().slice(0, 180);
  const preco = precoBR(p.preco);
  if (!titulo || !/^https?:\/\//.test(link) || preco <= 0) return null;
  const antigo = precoBR(p.preco_antigo);
  const data = p.publicado_em && !Number.isNaN(Date.parse(p.publicado_em)) ? new Date(p.publicado_em).toISOString() : null;
  return {
    id: fonte + ":" + (p.id || hash(link + titulo)),
    titulo, link, preco,
    preco_antigo: antigo > preco ? antigo : null,
    desconto_pct: antigo > preco ? Math.round(((antigo - preco) / antigo) * 100) : (p.desconto_pct || null),
    loja: p.loja || lojaDoLink(link) || "",
    categoria: texto(p.categoria || ""),
    imagem: abs(p.imagem, FONTES[fonte].origem),
    cupom: texto(p.cupom || "").toUpperCase(),
    codigo: texto(p.codigo || ""),
    fonte, fonte_nome: FONTES[fonte].nome,
    publicado_em: data,
  };
}
const dedupe = (lista) => {
  const vistos = new Set(), out = [];
  for (const p of lista) {
    if (!p) continue;
    const chave = p.link.replace(/[?#].*$/, "") + "|" + p.titulo.toLowerCase();
    if (vistos.has(chave)) continue;
    vistos.add(chave); out.push(p);
  }
  return out;
};

/* ---------------- Achados do Dia: ofertas.json publico ---------------- */
// Schema do site: {i:id,t:titulo,j:loja,l:link,g:imagem,p:preco,f:desconto%,
// a:categoria,d:"R$ preco antigo",c:codigo do site,q:publicado em}
async function achadosDoDia() {
  const bruto = JSON.parse(await buscar("https://achadosdodia.github.io/ofertas.json", "application/json"));
  const itens = Array.isArray(bruto) ? bruto : (bruto.ofertas || bruto.produtos || []);
  return dedupe(itens.map((o) => normalizar({
    id: o.i, titulo: o.t, loja: LOJAS[o.j] || "", link: o.l, imagem: o.g,
    preco: o.p, preco_antigo: o.d, desconto_pct: o.f || null,
    categoria: o.a, codigo: o.c,
    publicado_em: o.q ? o.q + (/(Z|[+-]\d\d:?\d\d)$/.test(o.q) ? "" : "-03:00") : null,
  }, "achados-do-dia")));
}

/* ------------- Achadinhos do Momento: HTML/JSON-LD/detalhe ------------- */
function* objetosJson(valor, profundidade = 0) {
  if (!valor || typeof valor !== "object" || profundidade > 8) return;
  if (Array.isArray(valor)) { for (const v of valor) yield* objetosJson(v, profundidade + 1); return; }
  yield valor;
  for (const v of Object.values(valor)) yield* objetosJson(v, profundidade + 1);
}
function deObjetoJson(o, fonte) {
  const titulo = o.name || o.title || o.titulo || o.nome || o.headline;
  const link = o.url || o.link || o.href || o.permalink || o.offerUrl ||
    (o.offers && (Array.isArray(o.offers) ? o.offers[0]?.url : o.offers.url));
  const oferta = Array.isArray(o.offers) ? o.offers[0] : o.offers;
  const preco = o.price ?? o.preco ?? o.valor ?? oferta?.price ?? oferta?.lowPrice;
  if (!titulo || !link || preco == null) return null;
  const imagem = Array.isArray(o.image) ? o.image[0] : (o.image?.url || o.image || o.imagem || o.thumbnailUrl);
  return normalizar({
    id: o["@id"] || o.id || o.sku, titulo, link, imagem, preco,
    preco_antigo: o.oldPrice ?? o.preco_antigo ?? o.highPrice ?? oferta?.highPrice,
    categoria: o.category || o.categoria, publicado_em: o.datePublished || o.dateCreated,
  }, fonte);
}
function meta(html, nome) {
  const re = new RegExp("<meta[^>]+(?:property|name)=[\"']" + nome + "[\"'][^>]+content=[\"']([^\"']+)[\"']", "i");
  const re2 = new RegExp("<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+(?:property|name)=[\"']" + nome + "[\"']", "i");
  return decode((html.match(re) || html.match(re2) || [])[1] || "");
}
const attr = (tag, nome) => decode((tag.match(new RegExp(nome + "=[\"']([^\"']*)[\"']", "i")) || [])[1] || "");
const precosNoTexto = (t) => [...String(t).matchAll(/R\$\s*([\d.]+,\d{2})/g)].map((m) => precoBR(m[1])).filter((n) => n > 0);
const GENERICO = /^(ver oferta|comprar|ver na loja|saiba mais|clique aqui|oferta|produto|ver produto|eu quero|aproveitar)$/i;

function candidatosHtml(html, base, fonte) {
  const produtos = [], internos = [], debug = { jsonld: 0, scripts_json: 0, anchors_loja: 0, anchors_internos: 0, urls_loja_soltas: 0 };
  // 1) JSON-LD e JSON embutido (__NEXT_DATA__ etc.)
  for (const m of html.matchAll(/<script[^>]+type=["']application\/(?:ld\+)?json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const dados = JSON.parse(decode(m[1]).trim());
      for (const o of objetosJson(dados)) { const p = deObjetoJson(o, fonte); if (p) { produtos.push(p); debug.jsonld++; } }
    } catch { /* script nao-JSON */ }
  }
  for (const m of html.matchAll(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      for (const o of objetosJson(JSON.parse(m[1]))) { const p = deObjetoJson(o, fonte); if (p) { produtos.push(p); debug.scripts_json++; } }
    } catch { /* ignora */ }
  }
  // 2) Anchors: card com link da loja, ou link interno de detalhe
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = abs(attr(m[1], "href"), base);
    if (!href || href.startsWith("javascript:") || href.includes("wa.me") || href.includes("whatsapp") || href.includes("instagram.com") || href.includes("facebook.com")) continue;
    const imgTag = (m[2].match(/<img\b[^>]*>/i) || [])[0] || "";
    const imagem = attr(imgTag, "src") || attr(imgTag, "data-src") || (attr(imgTag, "srcset").split(/\s+/)[0] || "");
    let titulo = texto(m[2]);
    if (!titulo || GENERICO.test(titulo) || titulo.length < 8) titulo = attr(imgTag, "alt") || attr(m[1], "aria-label") || attr(m[1], "title") || titulo;
    const precos = precosNoTexto(texto(m[2]));
    if (lojaDoLink(href)) {
      const p = normalizar({ titulo, link: href, imagem, preco: precos.length ? Math.min(...precos) : 0, preco_antigo: precos.length > 1 ? Math.max(...precos) : 0 }, fonte);
      if (p) { produtos.push(p); debug.anchors_loja++; }
      else if (titulo && titulo.length >= 8) internos.push({ url: href, titulo, imagem }); // loja sem preco no card: detalhe nao resolve, mas guarda
    } else if (new URL(href).hostname === new URL(base).hostname &&
               /\/(produto|achadinho|oferta|item|p)\//i.test(new URL(href).pathname)) {
      internos.push({ url: href, titulo, imagem, preco: precos.length ? Math.min(...precos) : 0 });
      debug.anchors_internos++;
    }
  }
  // 3) URLs de loja soltas no HTML (JSON escapado de framework), com contexto
  const soltas = new Set();
  for (const m of html.matchAll(/https?:\\?\/\\?\/[^\s"'<>\\]+/g)) {
    const u = m[0].replace(/\\\//g, "/").replace(/[),.;]+$/, "");
    if (!lojaDoLink(u) || soltas.has(u)) continue;
    soltas.add(u);
    const ctx = html.slice(Math.max(0, m.index - 1500), m.index + 800);
    const precos = precosNoTexto(texto(ctx));
    const titulo = texto((ctx.match(/"(?:title|titulo|name|nome)"\s*:\s*"([^"]{8,180})"/i) || [])[1] || "");
    const imagem = (ctx.match(/https?:\\?\/\\?\/[^\s"'<>\\]+\.(?:jpe?g|png|webp)/i) || [])[0]?.replace(/\\\//g, "/") || "";
    const p = normalizar({ titulo, link: u, imagem, preco: precos.length ? Math.min(...precos) : 0, preco_antigo: precos.length > 1 ? Math.max(...precos) : 0 }, fonte);
    if (p) { produtos.push(p); debug.urls_loja_soltas++; }
  }
  return { produtos, internos, debug };
}

function extrairLojaHtml(html, base, tituloPadrao, imagemPadrao, fonte) {
  const precosPagina = precosNoTexto(texto(html));
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = abs(attr(m[1], "href"), base);
    if (!href || !lojaDoLink(href)) continue;
    const imgTag = (m[2].match(/<img\b[^>]*>/i) || [])[0] || "";
    const precos = precosNoTexto(texto(m[2]));
    const usados = precos.length ? precos : precosPagina;
    const titulo = (tituloPadrao && tituloPadrao.length >= 8 && !GENERICO.test(tituloPadrao)) ? tituloPadrao
      : (attr(imgTag, "alt") || attr(m[1], "aria-label") || texto(m[2]));
    const prod = normalizar({ titulo, link: href, imagem: imagemPadrao || attr(imgTag, "src"),
      preco: usados.length ? Math.min(...usados) : 0,
      preco_antigo: usados.length > 1 ? Math.max(...usados) : 0 }, fonte);
    if (prod) return prod;
  }
  return null;
}

async function precoNaLoja(link, debugOut, titulo) {
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
    const r = await fetch(link, { headers: { "User-Agent": UA, Accept: "text/html,*/*", "Accept-Language": "pt-BR" },
      signal: ctrl.signal, cf: { cacheTtl: 3600, cacheEverything: true } });
    clearTimeout(t);
    const html = await r.text();
    let preco = precoBR(meta(html, "product:price:amount") || meta(html, "og:price:amount") || meta(html, "twitter:data1"));
    if (!preco) {
      const metas = [meta(html, "og:title"), meta(html, "og:description"), meta(html, "description"),
        texto((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "")].join(" ");
      const precosMeta = precosNoTexto(metas);
      if (precosMeta.length) preco = precosMeta[0];
    }
    if (!preco) {
      for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
        try { for (const o of objetosJson(JSON.parse(decode(m[1]).trim()))) {
          const oferta = Array.isArray(o.offers) ? o.offers[0] : o.offers;
          preco = precoBR(oferta?.price ?? oferta?.lowPrice ?? o.price);
          if (preco) break;
        } } catch {}
        if (preco) break;
      }
    }
    if (!preco) {
      const m = html.match(/"(?:price|preco|salePrice|currentPrice)"\s*:\s*"?([\d]+(?:[.,]\d{1,2})?)/i);
      preco = precoBR(m?.[1]);
    }
    const precosTexto = precosNoTexto(texto(html));
    // Shopee: ids no link final -> API publica do item (preco em centavos x1000)
    const shopee = r.url.match(/-i\.(\d+)\.(\d+)/);
    if (!preco && shopee) {
      try {
        const api = await fetch("https://shopee.com.br/api/v4/item/get?itemid=" + shopee[2] + "&shopid=" + shopee[1],
          { headers: { "User-Agent": UA, Accept: "application/json", Referer: r.url }, cf: { cacheTtl: 3600, cacheEverything: true } });
        const dados = await api.json().catch(() => null);
        const item = dados?.data || dados?.item || {};
        const bruto = item.price ?? item.price_min ?? item.models?.[0]?.price;
        if (bruto) preco = bruto / 100000;
        if (debugOut) (debugOut.shopee_api = debugOut.shopee_api || []).push({ status: api.status, preco: preco || 0, chaves: Object.keys(item).slice(0, 15) });
        if (!meta(html, "og:image") && item.image) var imagemShopee = "https://down-br.img.susercontent.com/file/" + item.image;
      } catch (e) { if (debugOut) (debugOut.shopee_api = debugOut.shopee_api || []).push({ erro: String(e?.message || e) }); }
    }
    // Mercado Livre: busca publica por titulo, casa pelo permalink/titulo parecido
    if (!preco && /mercadolivre|meli\.la/i.test(link) && titulo) {
      try {
        const api = await fetch("https://api.mercadolibre.com/sites/MLB/search?limit=5&q=" + encodeURIComponent(titulo),
          { headers: { Accept: "application/json" }, cf: { cacheTtl: 3600, cacheEverything: true } });
        const dados = await api.json().catch(() => null);
        const norm = (t) => texto(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\W+/).filter((w) => w.length > 2);
        const alvo = new Set(norm(titulo));
        let melhor = null, melhorScore = 0;
        for (const res of dados?.results || []) {
          const score = norm(res.title).filter((w) => alvo.has(w)).length / Math.max(1, alvo.size);
          if (score > melhorScore) { melhorScore = score; melhor = res; }
        }
        if (debugOut) (debugOut.ml_api = debugOut.ml_api || []).push({ status: api.status, resultados: dados?.results?.length || 0, melhor: melhor?.title || "", score: melhorScore, preco: melhor?.price || 0 });
        if (melhor && melhorScore >= 0.5) preco = melhor.price;
      } catch (e) { if (debugOut) (debugOut.ml_api = debugOut.ml_api || []).push({ erro: String(e?.message || e) }); }
    }
    if (debugOut && (debugOut.lojas = debugOut.lojas || []).length < 3) {
      const trechos = [...html.matchAll(/(?:price|preco|preço|R\$|amount)/gi)].slice(0, 6)
        .map((m) => html.slice(Math.max(0, m.index - 60), m.index + 120).replace(/\s+/g, " "));
      debugOut.lojas.push({ link, final: r.url.split("?")[0], status: r.status, preco_meta: preco, precos_texto: precosTexto.slice(0, 10), og_image: meta(html, "og:image"), html_bytes: html.length, trechos });
    }
    return { preco, imagem: meta(html, "og:image") || (typeof imagemShopee !== "undefined" ? imagemShopee : "") };
  } catch (e) {
    if (debugOut && (debugOut.lojas = debugOut.lojas || []).length < 3) debugOut.lojas.push({ link, erro: String(e?.message || e) });
    return { preco: 0, imagem: "" };
  }
}

async function detalheMomento(cand, debugOut) {
  const html = await buscar(cand.url);
  if (debugOut && (debugOut.detalhes = debugOut.detalhes || []).length < 3) {
    debugOut.detalhes.push({ url: cand.url, titulo_card: cand.titulo, preco_card: cand.preco || 0, imagem_card: cand.imagem || "",
      precos_pagina: precosNoTexto(texto(html)).slice(0, 8),
      links_externos: [...new Set([...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map((m) => abs(m[1], cand.url))
        .filter((u) => u && new URL(u).hostname !== new URL(cand.url).hostname))].slice(0, 12),
      og_title: meta(html, "og:title"), og_image: meta(html, "og:image") });
  }
  const { produtos } = candidatosHtml(html, cand.url, "achadinhos-do-momento");
  const tituloPagina = meta(html, "og:title") || texto((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const imagemPagina = meta(html, "og:image") || cand.imagem;
  const precos = precosNoTexto(texto(html));
  let cupom = (texto(html).match(/cupom[:\s]+([A-Z0-9_-]{3,24})/i) || [])[1] || "";
  if (/^(copiado|aplicado|disponivel|disponível|valido|válido|ativo|aqui|abaixo)$/i.test(cupom)) cupom = "";
  const achado = produtos.find((p) => lojaDoLink(p.link)) || extrairLojaHtml(html, cand.url, cand.titulo || tituloPagina, imagemPagina, "achadinhos-do-momento") || produtos[0];
  if (achado) {
    if (!achado.imagem) achado.imagem = abs(imagemPagina, cand.url);
    if (GENERICO.test(achado.titulo) || achado.titulo.length < 8) achado.titulo = texto(cand.titulo || tituloPagina).slice(0, 180);
    if (cupom && !achado.cupom) achado.cupom = cupom.toUpperCase();
    return achado;
  }
  const antesWhats = html.split(/chat\.whatsapp\.com/i)[0];
  const linksLoja = [...new Set([...antesWhats.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)]
    .map((m) => abs(m[1], cand.url)).filter((u) => u && lojaDoLink(u)))].slice(0, 3);
  if (!linksLoja.length) return null; // Pega Oferta so aceita loja oficial
  for (const linkLoja of linksLoja) {
    const { preco, imagem } = await precoNaLoja(linkLoja, debugOut, tituloPagina || cand.titulo);
    if (preco > 0) return normalizar({ titulo: tituloPagina || cand.titulo, link: linkLoja, imagem: imagem || imagemPagina, preco, cupom }, "achadinhos-do-momento");
  }
  return null;
}

async function momentoViaWpRest(debugOut) {
  const base = FONTES["achadinhos-do-momento"].origem;
  let restBase = "achadinho";
  try {
    const tipos = JSON.parse(await buscar(base + "wp-json/wp/v2/types", "application/json"));
    const achado = Object.values(tipos).find((t) => /achad/i.test((t.slug || "") + " " + (t.name || "") + " " + (t.rest_base || "")));
    if (debugOut) debugOut.wp_tipos = Object.values(tipos).map((t) => t.slug + "->" + t.rest_base);
    if (achado?.rest_base) restBase = achado.rest_base;
  } catch (e) { if (debugOut) debugOut.wp_tipos_erro = String(e?.message || e); }
  const bruto = JSON.parse(await buscar(base + "wp-json/wp/v2/" + restBase + "?per_page=100&_embed=1", "application/json"));
  if (!Array.isArray(bruto)) throw new Error("WP REST sem lista");
  const produtos = [];
  for (const item of bruto) {
    const titulo = texto(item.title?.rendered || "");
    const imagem = item._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";
    const html = [item.content?.rendered || "", item.excerpt?.rendered || "",
      JSON.stringify(item.acf || {}), JSON.stringify(item.meta || {})].join("\n");
    let prod = extrairLojaHtml(html, base, titulo, imagem, "achadinhos-do-momento");
    if (!prod) {
      const { produtos: cand } = candidatosHtml(html, base, "achadinhos-do-momento");
      prod = cand.find((p) => lojaDoLink(p.link));
      if (prod && titulo) prod.titulo = titulo.slice(0, 180);
      if (prod && imagem && !prod.imagem) prod.imagem = imagem;
    }
    if (prod) { prod.id = "achadinhos-do-momento:wp:" + item.id; prod.publicado_em = item.date_gmt ? item.date_gmt + "Z" : prod.publicado_em; produtos.push(prod); }
  }
  if (debugOut) Object.assign(debugOut, { wp_rest_itens: bruto.length, wp_rest_produtos: produtos.length });
  return dedupe(produtos);
}

async function achadinhosDoMomento(limite, debugOut) {
  const base = FONTES["achadinhos-do-momento"].origem;
  const html = await buscar(base);
  const { produtos, internos, debug } = candidatosHtml(html, base, "achadinhos-do-momento");
  if (debugOut) Object.assign(debugOut, debug, {
    html_bytes: html.length,
    scripts: [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]).slice(0, 20),
    internos_amostra: internos.slice(0, 10).map((i) => i.url),
  });
  let lista = dedupe(produtos);
  // Completa com paginas de detalhe internas ate o limite pedido
  const unicos = [...new Map(internos.filter((i) => !lojaDoLink(i.url)).map((i) => [i.url, i])).values()];
  const faltam = unicos.slice(0, Math.max(0, Math.min(15, limite - lista.length + 5)));
  for (let i = 0; i < faltam.length && lista.length < limite; i += 5) {
    const lote = await Promise.allSettled(faltam.slice(i, i + 5).map((c) => detalheMomento(c, debugOut)));
    for (const r of lote) if (r.status === "fulfilled" && r.value) lista.push(r.value);
    lista = dedupe(lista);
  }
  return lista;
}

/* ------------------------------ API ------------------------------ */
export async function coletar(fontesPedidas, limite, debugOut) {
  const resultados = await Promise.allSettled(fontesPedidas.map(async (f) => ({
    fonte: f,
    produtos: f === "achados-do-dia" ? await achadosDoDia() : await achadinhosDoMomento(Math.max(limite, 15), debugOut),
  })));
  const porFonte = {}, erros = {};
  resultados.forEach((r, i) => {
    if (r.status === "fulfilled") porFonte[r.value.fonte] = r.value.produtos;
    else erros[fontesPedidas[i]] = String(r.reason?.message || r.reason);
  });
  // Combinado: intercala as fontes (Pega Oferta le so os 15 primeiros do RSS)
  const combinado = [];
  const filas = fontesPedidas.map((f) => [...(porFonte[f] || [])]);
  while (filas.some((f) => f.length)) for (const fila of filas) if (fila.length) combinado.push(fila.shift());
  return { produtos: dedupe(combinado), porFonte, erros };
}

function filtrar(produtos, url) {
  const q = url.searchParams;
  const loja = (q.get("loja") || "").toLowerCase(), cat = (q.get("categoria") || "").toLowerCase(),
        busca = (q.get("busca") || "").toLowerCase(), max = precoBR(q.get("preco_max") || "");
  let lista = produtos.filter((p) =>
    (!loja || p.loja.toLowerCase().includes(loja)) &&
    (!cat || p.categoria.toLowerCase().includes(cat)) &&
    (!busca || p.titulo.toLowerCase().includes(busca)) &&
    (!max || p.preco <= max));
  const offset = Math.max(0, parseInt(q.get("offset") || "0", 10) || 0);
  const limite = Math.min(500, Math.max(1, parseInt(q.get("limite") || "50", 10) || 50));
  return { total: lista.length, lista: lista.slice(offset, offset + limite), limite, offset };
}

const descricao = (p) => [
  p.preco_antigo ? "De " + brl(p.preco_antigo) + " por " + brl(p.preco) : brl(p.preco),
  p.desconto_pct ? "(" + p.desconto_pct + "% OFF)" : "",
  p.loja ? "na " + p.loja : "",
  p.categoria ? "· " + p.categoria : "",
  p.cupom ? "· Cupom: " + p.cupom : "",
  "· via " + p.fonte_nome + ". Link de afiliado; preco pode mudar na loja.",
].filter(Boolean).join(" ");

function rss(produtos, titulo, self) {
  const itens = produtos.map((p, i) => [
    "    <item>",
    "      <title>" + xml(p.titulo) + "</title>",
    "      <link>" + xml(p.link) + "</link>",
    '      <guid isPermaLink="false">' + xml(p.id) + "</guid>",
    "      <pubDate>" + new Date(p.publicado_em || Date.now() - i * 60000).toUTCString() + "</pubDate>",
    "      <description>" + cdata((p.imagem ? '<img src="' + p.imagem + '" alt="" />' : "") + "<p>" + xml(descricao(p)) + "</p>") + "</description>",
    p.imagem ? '      <media:content url="' + xml(p.imagem) + '" medium="image" />' : "",
    p.imagem ? '      <enclosure url="' + xml(p.imagem) + '" type="image/jpeg" length="0" />' : "",
    p.categoria ? "      <category>" + xml(p.categoria) + "</category>" : "",
    "    </item>",
  ].filter(Boolean).join("\n")).join("\n");
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>" + xml(titulo) + "</title>",
    "    <link>" + SITE + "/</link>",
    '    <atom:link href="' + xml(self) + '" rel="self" type="application/rss+xml" />',
    "    <description>Fonte de achadinhos para o Pega Oferta: link da loja para conversao de tag. Alguns links sao de afiliado.</description>",
    "    <language>pt-BR</language>",
    "    <lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>",
    itens, "  </channel>", "</rss>"].join("\n");
}

const csvCelula = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
function csv(produtos) {
  const head = "id,title,description,link,image_link,price,preco_antigo,desconto_pct,loja,categoria,cupom,fonte,publicado_em";
  const linhas = produtos.map((p) => [p.id, p.titulo, descricao(p), p.link, p.imagem,
    p.preco.toFixed(2), p.preco_antigo ? p.preco_antigo.toFixed(2) : "", p.desconto_pct || "",
    p.loja, p.categoria, p.cupom, p.fonte, p.publicado_em || ""].map(csvCelula).join(","));
  return [head, ...linhas].join("\n") + "\n";
}

export async function responder(request, fontesPedidas, formato, titulo) {
  const url = new URL(request.url);
  const debug = url.searchParams.get("debug") === "1" ? {} : null;
  const limitePedido = Math.min(500, Math.max(1, parseInt(url.searchParams.get("limite") || "50", 10) || 50));
  try {
    const { produtos, porFonte, erros } = await coletar(fontesPedidas, limitePedido, debug);
    const { total, lista } = filtrar(produtos, url);
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": debug ? "no-store" : "public, max-age=300, s-maxage=600, stale-while-revalidate=3600",
      "X-Total-Produtos": String(total),
      "X-Fontes": fontesPedidas.map((f) => f + "=" + (porFonte[f]?.length ?? "erro")).join(","),
    };
    if (!lista.length && Object.keys(erros).length === fontesPedidas.length) {
      return new Response(JSON.stringify({ erro: "nenhuma fonte respondeu", erros, debug }, null, 2),
        { status: 502, headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (formato === "xml") return new Response(rss(lista, titulo, url.href),
      { headers: { ...headers, "Content-Type": "application/rss+xml; charset=utf-8" } });
    if (formato === "csv") return new Response(csv(lista),
      { headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" } });
    return new Response(JSON.stringify({
      fonte: fontesPedidas.join("+"), titulo, atualizado_em: new Date().toISOString(),
      total, retornados: lista.length, erros: Object.keys(erros).length ? erros : undefined,
      debug: debug || undefined,
      produtos: lista.map((p) => ({ ...p, descricao: descricao(p) })),
    }, null, 2), { headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
  } catch (e) {
    return new Response(JSON.stringify({ erro: String(e?.message || e), debug }, null, 2),
      { status: 502, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
}
