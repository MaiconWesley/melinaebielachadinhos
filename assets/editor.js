/* Painel de edição da vitrine (/editar.html). PIN local com hash +
   salvamento compartilhado opcional via /api/vitrine-config (KV). */
(function () {
"use strict";
var $ = function (s) { return document.querySelector(s); };
var CHAVE_PIN = "vitrine-editor-pin-hash";
var cfg = null, previaPronta = false, timerPrevia = null;

async function hash(texto) {
  var dados = new TextEncoder().encode("vitrine:" + texto);
  var buf = await crypto.subtle.digest("SHA-256", dados);
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function mensagem(texto, erro) {
  var el = $("#salvar-msg"); el.textContent = texto; el.style.color = erro ? "#b00020" : "#1b7a43";
}

/* ---------- PIN ---------- */
function mostrarPin() {
  var temPin = !!localStorage.getItem(CHAVE_PIN);
  $("#pin-caixa").hidden = false; $("#painel").hidden = true;
  $("#pin-titulo").textContent = temPin ? "🔒 Senha do editor" : "🔒 Crie a senha do editor";
  $("#pin-texto").textContent = temPin
    ? "Digite a senha que você criou neste aparelho para abrir o painel."
    : "Primeira vez neste aparelho: escolha uma senha para proteger o painel de edição.";
  $("#pin-confirma-wrap").hidden = temPin;
  $("#pin-ok").textContent = temPin ? "Entrar" : "Criar senha e entrar";
  $("#pin").focus();
}
$("#pin-ok").addEventListener("click", async function () {
  var pin = $("#pin").value, salvo = localStorage.getItem(CHAVE_PIN);
  $("#pin-erro").textContent = "";
  if (pin.length < 4) { $("#pin-erro").textContent = "A senha precisa de pelo menos 4 caracteres."; return; }
  if (!salvo) {
    if (pin !== $("#pin-confirma").value) { $("#pin-erro").textContent = "As senhas não conferem."; return; }
    localStorage.setItem(CHAVE_PIN, await hash(pin));
  } else if (await hash(pin) !== salvo) {
    $("#pin-erro").textContent = "Senha incorreta."; return;
  }
  $("#pin-caixa").hidden = true; $("#painel").hidden = false;
  iniciar();
});
$("#pin").addEventListener("keydown", function (e) { if (e.key === "Enter") $("#pin-ok").click(); });

/* ---------- Formulário <-> configuração ---------- */
function preencher() {
  document.querySelectorAll('input[name="estilo"]').forEach(function (r) { r.checked = r.value === cfg.estilo; });
  $("#cor-primaria").value = cfg.cores.primaria; $("#cor-destaque").value = cfg.cores.destaque;
  $("#cor-fundo").value = cfg.cores.fundo; $("#cor-texto").value = cfg.cores.texto;
  $("#cor-botao").value = cfg.cores.botao;
  $("#banner-mostrar").checked = cfg.banner.mostrar;
  $("#banner-titulo").value = cfg.banner.titulo; $("#banner-subtitulo").value = cfg.banner.subtitulo;
  $("#banner-imagem").value = cfg.banner.imagem.indexOf("data:") === 0 ? "" : cfg.banner.imagem;
  $("#banner-imagem").placeholder = cfg.banner.imagem.indexOf("data:") === 0
    ? "Imagem enviada do aparelho (cole um link para trocar)" : "https://…/banner.jpg";
  $("#banner-link").value = cfg.banner.link; $("#banner-botao").value = cfg.banner.botaoTexto;
  renderRedes(); enviarPrevia();
}
function lerFormulario() {
  var imagemDigitada = $("#banner-imagem").value.trim();
  cfg = VITRINE.normalizar({
    estilo: (document.querySelector('input[name="estilo"]:checked') || {}).value,
    cores: { primaria: $("#cor-primaria").value, destaque: $("#cor-destaque").value,
      fundo: $("#cor-fundo").value, texto: $("#cor-texto").value, botao: $("#cor-botao").value },
    banner: { mostrar: $("#banner-mostrar").checked,
      imagem: imagemDigitada || (cfg.banner.imagem.indexOf("data:") === 0 ? cfg.banner.imagem : ""),
      titulo: $("#banner-titulo").value, subtitulo: $("#banner-subtitulo").value,
      link: $("#banner-link").value, botaoTexto: $("#banner-botao").value },
    redes: cfg.redes
  });
  return cfg;
}
function mudou() { lerFormulario(); enviarPrevia(); }
function enviarPrevia() {
  clearTimeout(timerPrevia);
  timerPrevia = setTimeout(function () {
    var frame = $("#previa");
    if (frame.contentWindow) frame.contentWindow.postMessage({ tipo: "vitrine-previa", config: cfg }, location.origin);
  }, 120);
}
$("#previa").addEventListener("load", function () { previaPronta = true; enviarPrevia(); });

/* ---------- Redes sociais ---------- */
function renderRedes() {
  var caixa = $("#redes"); caixa.textContent = "";
  cfg.redes.forEach(function (rede, i) {
    var div = document.createElement("div"); div.className = "rede";
    var topo = document.createElement("div"); topo.className = "rede-topo";
    var nomeTopo = document.createElement("strong");
    nomeTopo.textContent = rede.nome + (rede.link ? "" : "  (sem link — não aparece)");
    var botoes = document.createElement("div"); botoes.className = "rede-botoes";
    [["↑", "Mover para cima", function () { mover(i, -1); }],
     ["↓", "Mover para baixo", function () { mover(i, 1); }],
     ["✕", "Remover", function () { cfg.redes.splice(i, 1); renderRedes(); enviarPrevia(); }]]
    .forEach(function (b) {
      var btn = document.createElement("button"); btn.type = "button"; btn.textContent = b[0];
      btn.title = b[1]; btn.setAttribute("aria-label", b[1] + ": " + rede.nome);
      btn.addEventListener("click", b[2]); botoes.appendChild(btn);
    });
    topo.append(VITRINE.iconeEl(rede), nomeTopo, botoes);
    var campos = document.createElement("div"); campos.className = "campos";
    campos.append(
      campo("Nome da rede", rede.nome, function (v) { rede.nome = v; nomeTopo.textContent = v; enviarPrevia(); }),
      campoIcone(rede),
      campo("Link (https://…)", rede.link, function (v) { rede.link = v.trim(); enviarPrevia(); }, "url"),
      campo("Logo própria — link da imagem (opcional)",
        rede.logo.indexOf("data:") === 0 ? "" : rede.logo,
        function (v) { rede.logo = v.trim(); renderRedes(); enviarPrevia(); }, "url")
    );
    div.append(topo, campos); caixa.appendChild(div);
  });
}
function campo(rotulo, valor, aoMudar, tipo) {
  var label = document.createElement("label"); label.textContent = rotulo;
  var input = document.createElement("input"); input.value = valor || "";
  if (tipo) input.inputMode = tipo;
  input.addEventListener("input", function () { aoMudar(input.value); });
  label.appendChild(input); return label;
}
function campoIcone(rede) {
  var label = document.createElement("label"); label.textContent = "Ícone embutido";
  var select = document.createElement("select");
  Object.keys(VITRINE.ICONES).forEach(function (chave) {
    var op = document.createElement("option"); op.value = chave;
    op.textContent = VITRINE.ICONES[chave].rotulo; select.appendChild(op);
  });
  select.value = rede.icone;
  select.addEventListener("change", function () { rede.icone = select.value; renderRedes(); enviarPrevia(); });
  label.appendChild(select); return label;
}
function mover(i, delta) {
  var j = i + delta;
  if (j < 0 || j >= cfg.redes.length) return;
  var tmp = cfg.redes[i]; cfg.redes[i] = cfg.redes[j]; cfg.redes[j] = tmp;
  renderRedes(); enviarPrevia();
}
$("#rede-nova").addEventListener("click", function () {
  cfg.redes.push({ nome: "Nova rede", icone: "generico", link: "", logo: "" });
  renderRedes(); enviarPrevia();
  var ultima = $("#redes").lastElementChild;
  if (ultima) { ultima.scrollIntoView({ behavior: "smooth", block: "center" }); ultima.querySelector("input").select(); }
});
Object.keys(VITRINE.ICONES).forEach(function (chave) {
  if (chave === "generico") return;
  var btn = document.createElement("button"); btn.type = "button";
  btn.textContent = "＋ " + VITRINE.ICONES[chave].rotulo;
  btn.addEventListener("click", function () {
    cfg.redes.push({ nome: VITRINE.ICONES[chave].rotulo, icone: chave, link: "", logo: "" });
    renderRedes(); enviarPrevia();
  });
  $("#atalhos").appendChild(btn);
});

/* ---------- Banner: upload reduzido ---------- */
$("#banner-upload").addEventListener("change", function (e) {
  var arquivo = e.target.files[0]; if (!arquivo) return;
  var img = new Image();
  img.onload = function () {
    var escala = Math.min(1, 1600 / img.naturalWidth);
    var canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    cfg.banner.imagem = canvas.toDataURL("image/jpeg", 0.82);
    URL.revokeObjectURL(img.src);
    preencher();
    mensagem("Imagem do banner pronta na prévia. Toque em Salvar para guardar.");
  };
  img.onerror = function () { mensagem("Não consegui ler essa imagem. Tente outra.", true); };
  img.src = URL.createObjectURL(arquivo);
});

/* ---------- Salvar / exportar / importar / restaurar ---------- */
$("#salvar").addEventListener("click", async function () {
  lerFormulario();
  var token = $("#token-servidor").value.trim();
  try {
    var r = await fetch("/api/vitrine-config", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-vitrine-token": token },
      body: JSON.stringify({ config: cfg })
    });
    if (r.ok) {
      localStorage.removeItem(VITRINE.CHAVE_LOCAL);
      mensagem("✅ Salvo para todo mundo! A vitrine já está com o visual novo para todos os visitantes.");
      $("#fonte-atual").textContent = "Fonte atual: compartilhada (Cloudflare KV) — vale para todos.";
      return;
    }
    if (r.status === 401) { mensagem("Senha do servidor incorreta — nada foi salvo. Confira e tente de novo.", true); return; }
  } catch (e) { /* sem API: salva local */ }
  try {
    localStorage.setItem(VITRINE.CHAVE_LOCAL, JSON.stringify(cfg));
    mensagem("✅ Salvo neste aparelho. Para valer para todos os visitantes, exporte o JSON e mande " +
      "para o Felipe publicar, ou ligue o salvamento compartilhado (passo a passo abaixo).");
    $("#fonte-atual").textContent = "Fonte atual: salva neste aparelho (só você vê assim aqui).";
  } catch (e) {
    mensagem("Não coube neste aparelho (imagem do banner muito grande?). Use um link de imagem e salve de novo.", true);
  }
});
$("#restaurar").addEventListener("click", function () {
  if (!confirm("Voltar ao visual padrão? Suas alterações salvas neste aparelho serão apagadas.")) return;
  localStorage.removeItem(VITRINE.CHAVE_LOCAL);
  cfg = VITRINE.normalizar(JSON.parse(JSON.stringify(VITRINE.PADRAO)));
  preencher(); mensagem("Visual padrão restaurado na prévia. Toque em Salvar se quiser manter assim.");
});
$("#exportar").addEventListener("click", function () {
  lerFormulario();
  var blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "vitrine-config.json"; a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  mensagem("JSON exportado. Mande esse arquivo para o Felipe publicar como padrão do site.");
});
$("#importar").addEventListener("change", function (e) {
  var arquivo = e.target.files[0]; if (!arquivo) return;
  arquivo.text().then(function (texto) {
    cfg = VITRINE.normalizar(JSON.parse(texto).config || JSON.parse(texto));
    preencher(); mensagem("Configuração importada para a prévia. Toque em Salvar para guardar.");
  }).catch(function () { mensagem("Esse arquivo não é um JSON de configuração válido.", true); });
});

/* ---------- Início ---------- */
async function iniciar() {
  var resultado = await VITRINE.carregar(); /* aplica na página do editor também */
  cfg = resultado.config;
  $("#fonte-atual").textContent = resultado.fonte === "compartilhada"
    ? "Fonte atual: compartilhada (Cloudflare KV) — vale para todos."
    : resultado.fonte === "local"
      ? "Fonte atual: salva neste aparelho (só você vê assim aqui)."
      : "Fonte atual: padrão do site.";
  ["estilos", "cor-primaria", "cor-destaque", "cor-fundo", "cor-texto", "cor-botao",
   "banner-mostrar", "banner-titulo", "banner-subtitulo", "banner-imagem",
   "banner-link", "banner-botao"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", mudou);
    document.getElementById(id).addEventListener("change", mudou);
  });
  preencher();
}
mostrarPin();
})();
