
(function(){
"use strict";
let TODOS=[],catAtiva="todas";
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
function categoria(p){return (p.product_type||p.categoria||"Papelaria").split(">").pop().trim();}
function imagens(p){const lista=[p.image_link||p.imagem||p.image,p.additional_image_link].filter(Boolean)
.flatMap(s=>s.split(/[;|]/)).map(s=>safeUrl(s.trim())).filter(Boolean);return[...new Set(lista)];}

function textoShare(p){const imgs=imagens(p);
return "🛍️ *ACHADINHO* 🛍️\n\n"+p.title+"\n💰 "+preco(p)+"\n\n"+(p.description||"").slice(0,220)+
"\n\n👉 Comprar: "+(p.link||"")+(imgs[0]?"\n🖼️ Foto: "+imgs[0]:"")+"\n\n— Melina & Biel Achadinhos";}
function botoesShare(p){const wrap=document.createElement("div");wrap.className="share";
const imgs=imagens(p),link=p.link||"",texto=textoShare(p);
function btn(rotulo,fn){const b=document.createElement("button");b.type="button";b.className="share-btn";b.textContent=rotulo;
b.onclick=e=>{e.stopPropagation();fn(b);};wrap.appendChild(b);return b;}
btn("📤 Compartilhar",async b=>{
  try{const dados={title:p.title,text:texto,url:link};
    if(imgs[0]&&navigator.canShare){try{const r=await fetch(imgs[0]);const blob=await r.blob();
      const file=new File([blob],"produto.jpg",{type:blob.type||"image/jpeg"});
      if(navigator.canShare({files:[file]}))dados.files=[file];}catch(e){}}
    if(navigator.share)await navigator.share(dados);
    else{await navigator.clipboard.writeText(texto);b.textContent="✅ Copiado!";setTimeout(()=>b.textContent="📤 Compartilhar",2000);}
  }catch(e){}});
btn("💬 WhatsApp",()=>window.open("https://wa.me/?text="+encodeURIComponent(texto),"_blank","noopener"));
btn("📌 Pinterest",()=>window.open("https://www.pinterest.com/pin/create/button/?url="+encodeURIComponent(link)+
  "&media="+encodeURIComponent(imgs[0]||"")+"&description="+encodeURIComponent(p.title+" — "+preco(p)),"_blank","noopener"));
btn("f Facebook",()=>window.open("https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(link)+
  "&quote="+encodeURIComponent(texto),"_blank","noopener"));
btn("✈️ Telegram",()=>window.open("https://t.me/share/url?url="+encodeURIComponent(link)+
  "&text="+encodeURIComponent(texto),"_blank","noopener"));
btn("🔗 Copiar",async b=>{try{await navigator.clipboard.writeText(texto);b.textContent="✅ Copiado!";
  setTimeout(()=>b.textContent="🔗 Copiar",2000);}catch(e){prompt("Copie:",texto);}});
return wrap;}

function filtrar(){const termo=($("#busca").value||"").toLowerCase();
return TODOS.filter(p=>(catAtiva==="todas"||categoria(p)===catAtiva)&&
(!termo||(p.title+" "+categoria(p)+" "+(p.keywords||"")).toLowerCase().includes(termo)));}
function render(){const grid=$("#grid");grid.textContent="";const lista=filtrar();
$("#contador").textContent=lista.length+" produto(s)";
lista.forEach(p=>{const card=document.createElement("article");card.className="card";
const imgs=imagens(p);if(imgs[0]){const img=document.createElement("img");img.src=imgs[0];img.alt=p.title;img.loading="lazy";card.appendChild(img);}
const info=document.createElement("div");info.className="info";
const cat=document.createElement("span");cat.className="cat";cat.textContent=categoria(p);info.appendChild(cat);
const h=document.createElement("h3");h.textContent=p.title;info.appendChild(h);
const pr=document.createElement("div");pr.className="preco";pr.textContent=preco(p);info.appendChild(pr);
card.appendChild(info);
const b=document.createElement("span");b.className="btn btn-card";b.textContent="Ver detalhes";card.appendChild(b);
card.appendChild(botoesShare(p));card.onclick=()=>abrir(p);grid.appendChild(card);});}
function abrir(p){const imgs=imagens(p);$("#d-titulo").textContent=p.title;
$("#d-preco").textContent=preco(p);$("#d-desc").textContent=p.description||p.descricao||"";
$("#d-meta").textContent=[categoria(p),p.brand,p.availability==="in stock"?"Em estoque":p.availability].filter(Boolean).join(" · ");
const main=$("#d-img");main.src=imgs[0]||"";main.alt=p.title;
const mini=$("#d-mini");mini.textContent="";
imgs.forEach((u,i)=>{const m=document.createElement("img");m.src=u;m.alt=p.title;if(!i)m.className="ativa";
m.onclick=()=>{main.src=u;mini.querySelectorAll("img").forEach(x=>x.classList.remove("ativa"));m.classList.add("ativa");};mini.appendChild(m);});
const link=safeUrl(p.link||p.url||"");const btn=$("#d-comprar");
btn.href=link||"#";btn.style.display=link?"inline-block":"none";
btn.textContent=p.tipo&&p.tipo.includes("afiliado")?"Comprar na Shopee":"Comprar";
const ds=$("#d-share");ds.textContent="";ds.appendChild(botoesShare(p));$("#overlay").classList.add("aberto");document.body.style.overflow="hidden";
history.replaceState(null,"","#"+encodeURIComponent(p.id||p.title));}
function fechar(){$("#overlay").classList.remove("aberto");document.body.style.overflow="";history.replaceState(null,"",location.pathname);}
async function buscar(url){const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw new Error(r.status);
const l=parseCSV(await r.text());if(!l.length)throw new Error("vazio");return l;}
async function iniciar(){const cfg=window.MWMS_CONFIG||{};
const fontes=[new URLSearchParams(location.search).get("csv"),cfg.produtosCsvUrl,cfg.produtosCsvFallback||"/produtos-achadinhos.csv"].filter(Boolean);
for(const f of fontes){try{TODOS=await buscar(f);break;}catch(e){console.warn(f,e);}}
const cats=["todas",...new Set(TODOS.map(categoria))];
const chips=$("#chips");cats.forEach(c=>{const b=document.createElement("button");b.className="chip"+(c==="todas"?" ativo":"");
b.textContent=c==="todas"?"Todas":c;b.onclick=()=>{catAtiva=c;chips.querySelectorAll(".chip").forEach(x=>x.classList.remove("ativo"));b.classList.add("ativo");render();};chips.appendChild(b);});
$("#busca").addEventListener("input",render);render();
$("#fechar").onclick=fechar;$("#overlay").addEventListener("click",e=>{if(e.target.id==="overlay")fechar();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")fechar();});
const id=decodeURIComponent(location.hash.slice(1));
if(id){const p=TODOS.find(x=>(x.id||x.title)===id);if(p)abrir(p);}}
document.addEventListener("DOMContentLoaded",iniciar);
})();
