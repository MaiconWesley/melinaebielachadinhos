// Configuração visual da vitrine (banner, cores, estilo, redes sociais).
// GET: devolve a config compartilhada do KV (binding VITRINE_KV), se existir;
//      senão o padrão do repositório (/assets/vitrine-config.json).
// POST: grava no KV — exige binding VITRINE_KV + variável VITRINE_ADMIN_TOKEN
//      no Cloudflare Pages e o cabeçalho x-vitrine-token igual a ela.
// Sem KV/token, POST responde 501 e o editor salva só no aparelho
// (localStorage) + exporta JSON. Nunca aceita escrita pública sem token.
const CHAVE = "vitrine-config-v1";
const LIMITE = 512 * 1024;

function json(dados, status) {
  return new Response(JSON.stringify(dados), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
function limpo(c) {
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  const cores = c.cores && typeof c.cores === "object" ? c.cores : {};
  const banner = c.banner && typeof c.banner === "object" ? c.banner : {};
  const cor = (v, r) => (/^#[0-9a-fA-F]{6}$/.test(v || "") ? v : r);
  const txt = (v, n) => String(v == null ? "" : v).slice(0, n);
  const url = (v, data) => {
    v = txt(v, 400000).trim();
    if (!v) return "";
    if (data && /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(v)) return v;
    try { const x = new URL(v); return ["http:", "https:"].includes(x.protocol) ? x.href : ""; }
    catch (e) { return ""; }
  };
  return {
    versao: 1,
    estilo: ["classico", "grande", "lista"].includes(c.estilo) ? c.estilo : "classico",
    cores: {
      primaria: cor(cores.primaria, "#5b1a6e"), destaque: cor(cores.destaque, "#ff2e7e"),
      fundo: cor(cores.fundo, "#fff7fb"), texto: cor(cores.texto, "#24142e"),
      botao: cor(cores.botao, "#ff2e7e"),
    },
    banner: {
      mostrar: banner.mostrar !== false, imagem: url(banner.imagem, true),
      titulo: txt(banner.titulo, 120), subtitulo: txt(banner.subtitulo, 240),
      link: url(banner.link), botaoTexto: txt(banner.botaoTexto, 40),
    },
    redes: (Array.isArray(c.redes) ? c.redes.slice(0, 40) : []).map((r) => ({
      nome: txt(r && r.nome, 60), icone: txt(r && r.icone, 30) || "generico",
      link: url(r && r.link), logo: url(r && r.logo, true),
    })).filter((r) => r.nome),
  };
}

export async function onRequestGet(context) {
  const env = context.env || {};
  if (env.VITRINE_KV) {
    try {
      const bruto = await env.VITRINE_KV.get(CHAVE);
      if (bruto) return json({ fonte: "compartilhada", config: limpo(JSON.parse(bruto)) });
    } catch (e) { /* cai para o padrão */ }
  }
  try {
    const url = new URL("/assets/vitrine-config.json", context.request.url);
    const r = env.ASSETS ? await env.ASSETS.fetch(url) : await fetch(url);
    if (r.ok) return json({ fonte: "padrao", config: limpo(await r.json()) });
  } catch (e) { /* padrão embutido no front */ }
  return json({ fonte: "padrao", config: null });
}

export async function onRequestPost(context) {
  const env = context.env || {};
  if (!env.VITRINE_KV || !env.VITRINE_ADMIN_TOKEN) {
    return json({
      erro: "persistencia_compartilhada_desligada",
      mensagem: "KV/token ainda não ligados no Cloudflare Pages. O editor salva neste aparelho e exporta o JSON.",
    }, 501);
  }
  const token = context.request.headers.get("x-vitrine-token") || "";
  if (!token || token !== env.VITRINE_ADMIN_TOKEN) {
    return json({ erro: "nao_autorizado", mensagem: "Senha do servidor incorreta." }, 401);
  }
  const bruto = await context.request.text();
  if (bruto.length > LIMITE) return json({ erro: "grande_demais", mensagem: "Configuração acima de 512 KB (reduza a imagem do banner)." }, 413);
  let config;
  try { config = limpo(JSON.parse(bruto).config || JSON.parse(bruto)); }
  catch (e) { return json({ erro: "json_invalido" }, 400); }
  if (!config) return json({ erro: "json_invalido" }, 400);
  await env.VITRINE_KV.put(CHAVE, JSON.stringify(config));
  return json({ ok: true, fonte: "compartilhada", config });
}
