
(function(){
"use strict";
let TODOS=[],catAtiva="todas",listaAtual=[],exibidos=0,ultimoFoco=null;
const LOTE=24;
const $=s=>document.querySelector(s);
function parseCSV(text){const rows=[];let row=[],cell="",q=false;text=text.replace(/^\uFEFF/,"");
for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
if(q){if(c=='"'&&n=='"'){cell+='"';i++;}else if(c=='"')q=false;else cell+=c;}
else if(c=='"')q=true;else if(c==","){row.push(cell);cell="";}
else if(c=="\n"||c=="\r"){if(c=="\r"&&n=="\n")i++;row.push(cell);cell="";if(row.some(v=>v.trim()!==""))rows.push(row);row=[];}
else cell+=c;}
row.push(cell);if(row.some(v=>v.trim()!==""))rows.push(row);
if(!rows.length)return[];const head=rows[0].map(h=>h.trim().toLowerCase());
return rows.slice(1).map(r=>{const o={};head.forEach((h,i)=>o[h]=(r[i]||"").trim());return o;}).filter(p=>p.title);}
function safeUrl(u){try{const x=new URL(u,location.origin);return["http:","https:"].includes(x.protocol)?x.href:"";}catch(e){return"";}}
function preco(p){const v=(p.price||p.preco||"").trim();if(!v||/PREENCHER/i.test(v))return"Preço a definir";
const m=v.match(/([\d.,]+)\s*([A-Z]{3})?/i);if(m){const n=parseFloat(m[1].replace(/\.(?=\d{3})/g,"").replace(",","."));
if(!isNaN(n))return n.toLocaleString("pt-BR",{style:"currency",currency:(m[2]||"BRL").toUpperCase()});}return v;}
function ehAfiliado(p){return (p.tipo&&p.tipo.includes("afiliado"))||/shopee\.com\.br/.test(p.link||p.url||"");}
function categoria(p){const sub=(p.product_type||p.categoria||"").split(">").pop().trim();
if(ehAfiliado(p))return "Achadinhos · "+(sub?sub.charAt(0).toUpperCase()+sub.slice(1):"Papelaria Personalizada");
return "Adesivos próprios";}
function rotuloTipo(p){return ehAfiliado(p)?"Achadinho de afiliado · Papelaria Personalizada":"Adesivo próprio";}
function imagens(p){const lista=[p.image_link||p.imagem||p.image,p.additional_image_link].filter(Boolean)
.flatMap(s=>s.split(/[;|]/)).map(s=>safeUrl(s.trim())).filter(Boolean);return[...new Set(lista)];}


function filtrar(){const termo=($("#busca").value||"").toLowerCase();
return TODOS.filter(p=>(catAtiva==="todas"||categoria(p)===catAtiva)&&
(!termo||(p.title+" "+categoria(p)+" "+(p.keywords||"")).toLowerCase().includes(termo)));}
function criarCard(p,indice){
const card=document.createElement("article");card.className="card";
const imgs=imagens(p);
if(imgs[0]){const img=document.createElement("img");img.src=imgs[0];img.alt=p.title;
img.width=600;img.height=600;img.decoding="async";
img.loading=indice<4?"eager":"lazy";if(indice<4)img.fetchPriority="high";
card.appendChild(img);}
const info=document.createElement("div");info.className="info";
const cat=document.createElement("span");cat.className="cat";cat.textContent=categoria(p);info.appendChild(cat);
const h=document.createElement("h3");h.textContent=p.title;info.appendChild(h);
const pr=document.createElement("div");pr.className="preco";pr.textContent=preco(p);info.appendChild(pr);
card.appendChild(info);
const b=document.createElement("button");b.type="button";b.className="btn btn-card";
b.textContent="Ver detalhes";b.setAttribute("aria-label","Ver detalhes de "+p.title);
b.addEventListener("click",e=>{e.stopPropagation();ultimoFoco=b;abrir(p);});
card.appendChild(b);
card.addEventListener("click",()=>{ultimoFoco=b;abrir(p);});
return card;}
function atualizarStatus(){
const total=listaAtual.length,restam=total-exibidos;
$("#contador").textContent=total?
"Mostrando "+exibidos+" de "+total+" item(ns) — achadinhos de afiliado e adesivos próprios":
"Nenhum produto encontrado para essa busca.";
const wrap=$("#ver-mais-wrap"),btn=$("#ver-mais");
if(wrap)wrap.hidden=restam<=0;
if(btn&&restam>0)btn.textContent="Ver mais produtos ("+Math.min(LOTE,restam)+" de "+restam+" restantes)";}
function carregarMais(moverFoco){
if(exibidos>=listaAtual.length){atualizarStatus();return;}
const grid=$("#grid"),frag=document.createDocumentFragment();
const lote=listaAtual.slice(exibidos,exibidos+LOTE);
let primeiroBotao=null;
lote.forEach((p,i)=>{const card=criarCard(p,exibidos+i);
if(!primeiroBotao)primeiroBotao=card.querySelector("button");
frag.appendChild(card);});
grid.appendChild(frag);exibidos+=lote.length;atualizarStatus();
if(moverFoco&&primeiroBotao)primeiroBotao.focus({preventScroll:true});}
function render(){
listaAtual=filtrar();exibidos=0;$("#grid").textContent="";
if(!listaAtual.length){atualizarStatus();return;}
carregarMais(false);}
function abrir(p){const imgs=imagens(p);$("#d-titulo").textContent=p.title;
$("#d-preco").textContent=preco(p);$("#d-desc").textContent=p.description||p.descricao||"";
$("#d-meta").textContent=[categoria(p),p.brand,p.availability==="in stock"?"Em estoque":p.availability].filter(Boolean).join(" · ");
const main=$("#d-img");main.src=imgs[0]||"";main.alt=p.title;
const mini=$("#d-mini");mini.textContent="";
imgs.forEach((u,i)=>{const m=document.createElement("img");m.src=u;m.alt=p.title;if(!i)m.className="ativa";
m.onclick=()=>{main.src=u;mini.querySelectorAll("img").forEach(x=>x.classList.remove("ativa"));m.classList.add("ativa");};mini.appendChild(m);});
const link=safeUrl(p.link||p.url||"");const btn=$("#d-comprar");
const afiliado=ehAfiliado(p);
if(afiliado){btn.href=link||"#";btn.style.display=link?"inline-block":"none";
btn.textContent="Comprar na Shopee";btn.rel="sponsored nofollow noopener";}
else{const num=((window.MWMS_CONFIG||{}).whatsapp||"5515933009235").replace(/\D/g,"");
const pr=preco(p);const msg="Olá! Quero comprar: "+p.title+(pr&&pr!=="Preço a definir"?" ("+pr+")":"")+
". Vi no site: "+location.origin+"/?produto="+encodeURIComponent(p.id||p.title);
btn.href="https://wa.me/"+num+"?text="+encodeURIComponent(msg);
btn.style.display="inline-block";btn.textContent="Comprar pelo WhatsApp";btn.rel="noopener";}
$("#overlay").classList.add("aberto");document.body.style.overflow="hidden";
history.replaceState(null,"","/?produto="+encodeURIComponent(p.id||p.title));$("#fechar").focus({preventScroll:true});}
function fechar(){$("#overlay").classList.remove("aberto");document.body.style.overflow="";history.replaceState(null,"",location.pathname);if(ultimoFoco)ultimoFoco.focus({preventScroll:true});}
async function buscar(url){const sep=url.includes("?")?"&":"?";
const r=await fetch(url+sep+"_="+Date.now(),{cache:"no-store",headers:{"Cache-Control":"no-cache"}});
if(!r.ok)throw new Error(r.status);
const l=parseCSV(await r.text());if(!l.length)throw new Error("vazio");return l;}
async function iniciar(){const cfg=window.MWMS_CONFIG||{};
// Só o CSV do Drive (via proxy /produtos.csv). Sem fallback do Git:
// se falhar, tenta de novo em vez de mostrar lista velha.
// Fonte principal: CSV do Drive via proxy. Direto do Drive e CSV local
// são só emergência, para a loja nunca ficar vazia.
const fontes=[new URLSearchParams(location.search).get("csv"),
cfg.produtosCsvUrl||"/produtos.csv",
"https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download",
"/produtos-achadinhos.csv"].filter(Boolean);
for(const fonte of fontes){if(TODOS.length)break;
for(let tentativa=0;tentativa<2&&!TODOS.length;tentativa++){
try{TODOS=await buscar(fonte);}catch(e){console.warn(fonte,e);
await new Promise(r=>setTimeout(r,500));}}}
if(!TODOS.length)$("#contador").textContent="Não consegui carregar os produtos agora. Recarregue a página.";
// Chips: "Todas" primeiro, depois categorias da maior para a menor
// quantidade (empate: ordem alfabética), com a contagem no rótulo.
const contagem=new Map();
TODOS.forEach(p=>{const c=categoria(p);contagem.set(c,(contagem.get(c)||0)+1);});
const catsOrdenadas=[...contagem.entries()]
.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"pt-BR"));
const cats=[["todas",TODOS.length],...catsOrdenadas];
const chips=$("#chips");
cats.forEach(([c,n])=>{const b=document.createElement("button");b.type="button";
b.className="chip"+(c==="todas"?" ativo":"");b.dataset.categoria=c;
b.setAttribute("aria-pressed",c==="todas"?"true":"false");
const rotulo=document.createElement("span");rotulo.textContent=c==="todas"?"Todas":c;
const num=document.createElement("span");num.className="chip-num";num.textContent=n;
b.append(rotulo,num);
b.onclick=()=>{catAtiva=c;
chips.querySelectorAll(".chip").forEach(x=>{x.classList.remove("ativo");x.setAttribute("aria-pressed","false");});
b.classList.add("ativo");b.setAttribute("aria-pressed","true");
// No mobile a lista rola na horizontal: traz o chip ativo para a vista.
b.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});
render();};chips.appendChild(b);});
let buscaTimer;$("#busca").addEventListener("input",()=>{clearTimeout(buscaTimer);buscaTimer=setTimeout(render,150);});
const btnMais=$("#ver-mais");if(btnMais)btnMais.addEventListener("click",()=>carregarMais(true));
// Rolagem gradual automática, exceto economia de dados/movimento reduzido:
// nesses casos só o botão "Ver mais" carrega o próximo lote.
const semAuto=(navigator.connection&&navigator.connection.saveData)||
matchMedia("(prefers-reduced-motion: reduce)").matches;
const sentinela=$("#sentinela");
if(sentinela&&!semAuto&&"IntersectionObserver" in window){
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))carregarMais(false);},
{rootMargin:"600px 0px"}).observe(sentinela);}
render();
$("#fechar").onclick=fechar;$("#overlay").addEventListener("click",e=>{if(e.target.id==="overlay")fechar();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")fechar();});
const id=new URLSearchParams(location.search).get("produto")||decodeURIComponent(location.hash.slice(1));
if(id){const p=TODOS.find(x=>(x.id||x.title)===id);if(p)abrir(p);}}
document.addEventListener("DOMContentLoaded",iniciar);
})();
