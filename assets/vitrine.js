/* Editor visual da vitrine: banner, cores, 3 estilos e redes sociais.
   Fonte da configuração, nesta ordem:
   1) compartilhada via /api/vitrine-config (Cloudflare KV, se ligado);
   2) salva neste aparelho pelo editor (/editar.html, localStorage);
   3) padrão do repositório (/assets/vitrine-config.json). */
(function () {
"use strict";
var CHAVE_LOCAL = "vitrine-config-v1";
var PADRAO = {
  versao: 1, estilo: "classico",
  cores: { primaria: "#5b1a6e", destaque: "#ff2e7e", fundo: "#fff7fb", texto: "#24142e", botao: "#ff2e7e" },
  banner: { mostrar: true, imagem: "", titulo: "Melina & Biel Achadinhos",
    subtitulo: "Papelaria personalizada e achadinhos selecionados para você 💜", link: "", botaoTexto: "" },
  redes: [
    { nome: "Instagram", icone: "instagram", link: "https://www.instagram.com/melinaebiel.achadinhos/", logo: "" },
    { nome: "Pinterest", icone: "pinterest", link: "https://www.pinterest.com/melinaebielachadinhos/", logo: "" },
    { nome: "WhatsApp", icone: "whatsapp", link: "https://wa.me/5515933009235", logo: "" },
    { nome: "Facebook", icone: "facebook", link: "", logo: "" },
    { nome: "YouTube", icone: "youtube", link: "", logo: "" },
    { nome: "TikTok", icone: "tiktok", link: "", logo: "" },
    { nome: "Shopee", icone: "shopee", link: "", logo: "" },
    { nome: "Mercado Livre", icone: "mercadolivre", link: "", logo: "" },
    { nome: "Shein", icone: "shein", link: "", logo: "" },
    { nome: "Kwai", icone: "kwai", link: "", logo: "" }
  ]
};
/* Ícones embutidos (desenho simples + cor da marca). Logo própria, se
   informada no editor, substitui o ícone. */
var ICONES = {
  facebook:     { rotulo: "Facebook", cor: "#1877f2", svg: '<path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/>' },
  instagram:    { rotulo: "Instagram", cor: "linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)", svg: '<rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17" cy="7" r="1.3"/>' },
  youtube:      { rotulo: "YouTube", cor: "#ff0000", svg: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.5v5l4.5-2.5z" fill="#ff0000"/>' },
  tiktok:       { rotulo: "TikTok", cor: "#111111", svg: '<path d="M16.5 4c.3 1.9 1.5 3.2 3.5 3.4v2.6c-1.3 0-2.5-.4-3.5-1.1v5.6a5.4 5.4 0 1 1-5.4-5.4c.3 0 .6 0 .9.1v2.8a2.7 2.7 0 1 0 1.8 2.5V4h2.7z"/>' },
  shopee:       { rotulo: "Shopee", cor: "#ee4d2d", svg: '<path d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 0 1 6 0h-2a1 1 0 0 0-2 0H9z"/>' },
  mercadolivre: { rotulo: "Mercado Livre", cor: "#ffe600", svg: '<path d="M4 9a8 8 0 0 1 14.9-2.5L20 10l-2.6.4A5.5 5.5 0 0 0 12 7.5c-2 0-3.7 1-4.6 2.5H4V9zm16 6a8 8 0 0 1-14.9 2.5L4 14l2.6-.4a5.5 5.5 0 0 0 5.4 2.9c2 0 3.7-1 4.6-2.5H20v1z" fill="#2d3277"/>' },
  shein:        { rotulo: "Shein", cor: "#111111", svg: '<text x="12" y="17" text-anchor="middle" font-size="14" font-weight="800" font-family="Arial,sans-serif">S</text>' },
  kwai:         { rotulo: "Kwai", cor: "#ff4906", svg: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M10 8.5v7l6-3.5z" fill="#ff4906"/>' },
  pinterest:    { rotulo: "Pinterest", cor: "#e60023", svg: '<text x="12" y="17.5" text-anchor="middle" font-size="15" font-weight="800" font-style="italic" font-family="Georgia,serif">P</text>' },
  whatsapp:     { rotulo: "WhatsApp", cor: "#25d366", svg: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm4.4 12.6c-.2.6-1.2 1.1-1.7 1.1-.4.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .6-.2 1z"/>' },
  generico:     { rotulo: "Outra rede", cor: "#5b1a6e", svg: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z" fill="none" stroke="#fff" stroke-width="1.6"/>' }
};
function corOk(v, reserva) { return /^#[0-9a-fA-F]{6}$/.test(v || "") ? v : reserva; }
function urlOk(u, permitirData) {
  u = String(u || "").trim();
  if (!u) return "";
  if (permitirData && /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(u)) return u;
  try { var x = new URL(u, location.origin); return ["http:", "https:"].indexOf(x.protocol) >= 0 ? x.href : ""; }
  catch (e) { return ""; }
}
function texto(v, max) { return String(v == null ? "" : v).slice(0, max || 300); }
function normalizar(c) {
  c = (c && typeof c === "object") ? c : {};
  var cores = c.cores || {}, banner = c.banner || {};
  var redes = Array.isArray(c.redes) ? c.redes.slice(0, 40).map(function (r) {
    r = r || {};
    return { nome: texto(r.nome, 60), icone: ICONES[r.icone] ? r.icone : "generico",
      link: urlOk(r.link), logo: urlOk(r.logo, true) };
  }).filter(function (r) { return r.nome; }) : PADRAO.redes;
  return {
    versao: 1,
    estilo: ["classico", "grande", "lista"].indexOf(c.estilo) >= 0 ? c.estilo : "classico",
    cores: {
      primaria: corOk(cores.primaria, PADRAO.cores.primaria),
      destaque: corOk(cores.destaque, PADRAO.cores.destaque),
      fundo: corOk(cores.fundo, PADRAO.cores.fundo),
      texto: corOk(cores.texto, PADRAO.cores.texto),
      botao: corOk(cores.botao, PADRAO.cores.botao)
    },
    banner: {
      mostrar: banner.mostrar !== false,
      imagem: urlOk(banner.imagem, true),
      titulo: texto(banner.titulo, 120), subtitulo: texto(banner.subtitulo, 240),
      link: urlOk(banner.link), botaoTexto: texto(banner.botaoTexto, 40)
    },
    redes: redes
  };
}
function iconeEl(rede, classe) {
  var span = document.createElement("span");
  span.className = classe || "rede-icone";
  if (rede.logo) {
    var img = document.createElement("img"); img.src = rede.logo; img.alt = "";
    img.loading = "lazy"; span.appendChild(img); span.classList.add("com-logo");
  } else {
    var ic = ICONES[rede.icone] || ICONES.generico;
    span.style.background = ic.cor;
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">' + ic.svg + "</svg>";
  }
  return span;
}
function aplicar(cfg) {
  cfg = normalizar(cfg);
  var raiz = document.documentElement.style;
  raiz.setProperty("--roxo", cfg.cores.primaria);
  raiz.setProperty("--roxo2", cfg.cores.primaria);
  raiz.setProperty("--rosa", cfg.cores.destaque);
  raiz.setProperty("--fundo", cfg.cores.fundo);
  raiz.setProperty("--texto", cfg.cores.texto);
  raiz.setProperty("--btn", cfg.cores.botao);
  document.body.classList.remove("estilo-classico", "estilo-grande", "estilo-lista");
  document.body.classList.add("estilo-" + cfg.estilo);
  renderBanner(cfg); renderSocial(cfg);
  return cfg;
}
function renderBanner(cfg) {
  var alvo = document.getElementById("banner-vitrine");
  if (!alvo) return;
  alvo.textContent = "";
  var b = cfg.banner;
  if (!b.mostrar || (!b.imagem && !b.titulo && !b.subtitulo)) { alvo.hidden = true; return; }
  alvo.hidden = false;
  alvo.className = "banner-vitrine" + (b.imagem ? " com-imagem" : "");
  if (b.imagem) {
    var img = document.createElement("img"); img.src = b.imagem; img.alt = b.titulo || "Banner da vitrine";
    alvo.appendChild(img);
  }
  var caixa = document.createElement("div"); caixa.className = "banner-texto";
  if (b.titulo) { var h = document.createElement("p"); h.className = "banner-titulo"; h.textContent = b.titulo; caixa.appendChild(h); }
  if (b.subtitulo) { var p = document.createElement("p"); p.className = "banner-sub"; p.textContent = b.subtitulo; caixa.appendChild(p); }
  if (b.link && b.botaoTexto) {
    var a = document.createElement("a"); a.className = "btn banner-btn"; a.href = b.link;
    a.target = "_blank"; a.rel = "noopener"; a.textContent = b.botaoTexto; caixa.appendChild(a);
  }
  alvo.appendChild(caixa);
  if (b.link && !b.botaoTexto) {
    alvo.classList.add("clicavel"); alvo.setAttribute("role", "link"); alvo.tabIndex = 0;
    alvo.onclick = function () { window.open(b.link, "_blank", "noopener"); };
    alvo.onkeydown = function (e) { if (e.key === "Enter") window.open(b.link, "_blank", "noopener"); };
  } else { alvo.removeAttribute("role"); alvo.onclick = null; alvo.onkeydown = null; }
}
var ultimoFocoSocial = null;
function renderSocial(cfg) {
  var antigas = document.querySelectorAll(".social-fab,.social-overlay");
  antigas.forEach(function (el) { el.remove(); });
  if (!document.getElementById("grid")) return; /* só na vitrine */
  var comLink = cfg.redes.filter(function (r) { return r.link; });
  var fab = document.createElement("button");
  fab.type = "button"; fab.className = "social-fab";
  fab.setAttribute("aria-label", "Abrir nossas redes sociais");
  fab.setAttribute("aria-haspopup", "dialog");
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true">' +
    '<circle cx="6" cy="12" r="2.6" fill="#fff" stroke="none"/><circle cx="17.5" cy="5.5" r="2.6" fill="#fff" stroke="none"/>' +
    '<circle cx="17.5" cy="18.5" r="2.6" fill="#fff" stroke="none"/><path d="M8.3 10.8l6.9-4M8.3 13.2l6.9 4"/></svg>';
  var overlay = document.createElement("div"); overlay.className = "social-overlay";
  var modal = document.createElement("div"); modal.className = "social-modal";
  modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "social-titulo");
  var fechar = document.createElement("button"); fechar.type = "button"; fechar.className = "fechar";
  fechar.setAttribute("aria-label", "Fechar"); fechar.textContent = "✕";
  var titulo = document.createElement("h2"); titulo.id = "social-titulo"; titulo.textContent = "Nossas redes sociais";
  var sub = document.createElement("p"); sub.className = "social-sub";
  sub.textContent = "Siga a Melina & Biel Achadinhos onde você preferir 💜";
  modal.append(fechar, titulo, sub);
  if (!comLink.length) {
    var vazio = document.createElement("p"); vazio.className = "social-vazio";
    vazio.textContent = "Nenhuma rede configurada ainda. Adicione os links em “Editar vitrine”.";
    modal.appendChild(vazio);
  }
  comLink.forEach(function (rede) {
    var a = document.createElement("a"); a.className = "social-item"; a.href = rede.link;
    a.target = "_blank"; a.rel = "noopener";
    var nome = document.createElement("span"); nome.className = "social-nome"; nome.textContent = rede.nome;
    var seta = document.createElement("span"); seta.className = "social-seta"; seta.textContent = "›"; seta.setAttribute("aria-hidden", "true");
    a.append(iconeEl(rede), nome, seta); modal.appendChild(a);
  });
  overlay.appendChild(modal);
  function abrir() { ultimoFocoSocial = fab; overlay.classList.add("aberto"); document.body.style.overflow = "hidden"; fechar.focus({ preventScroll: true }); }
  function fecharModal() { overlay.classList.remove("aberto"); document.body.style.overflow = ""; if (ultimoFocoSocial) ultimoFocoSocial.focus({ preventScroll: true }); }
  fab.addEventListener("click", abrir);
  fechar.addEventListener("click", fecharModal);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) fecharModal(); });
  overlay.addEventListener("keydown", function (e) { if (e.key === "Escape") fecharModal(); });
  document.body.append(fab, overlay);
}
function local() {
  try { var bruto = localStorage.getItem(CHAVE_LOCAL); return bruto ? normalizar(JSON.parse(bruto)) : null; }
  catch (e) { return null; }
}
async function carregar() {
  var fonte = "padrao", cfg = null;
  try {
    var r = await fetch("/api/vitrine-config", { cache: "no-store" });
    if (r.ok) { var dados = await r.json(); cfg = dados.config || dados; fonte = dados.fonte || "padrao"; }
  } catch (e) { /* sem API (teste local): cai para o padrão/local */ }
  if (fonte !== "compartilhada") {
    var salva = local();
    if (salva) { cfg = salva; fonte = "local"; }
  }
  if (!cfg) {
    try { var r2 = await fetch("/assets/vitrine-config.json", { cache: "no-store" }); if (r2.ok) cfg = await r2.json(); }
    catch (e) { /* usa PADRAO embutido */ }
  }
  return { config: aplicar(cfg || PADRAO), fonte: fonte };
}
window.VITRINE = { PADRAO: PADRAO, ICONES: ICONES, CHAVE_LOCAL: CHAVE_LOCAL,
  normalizar: normalizar, aplicar: aplicar, carregar: carregar, iconeEl: iconeEl, local: local };
if (document.getElementById("grid")) {
  var previa = new URLSearchParams(location.search).get("previa") === "1";
  if (previa) {
    aplicar(PADRAO);
    window.addEventListener("message", function (e) {
      if (e.origin === location.origin && e.data && e.data.tipo === "vitrine-previa") aplicar(e.data.config);
    });
  } else {
    carregar();
  }
}
})();
