(function(){
"use strict";
function parseCSV(text){
  const rows=[];let row=[],cell="",q=false;
  text=text.replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
    if(q){if(c=='"'&&n=='"'){cell+='"';i++;}else if(c=='"')q=false;else cell+=c;}
    else if(c=='"')q=true;
    else if(c==","){row.push(cell);cell="";}
    else if(c=="\n"||c=="\r"){if(c=="\r"&&n=="\n")i++;row.push(cell);cell="";if(row.some(v=>v.trim()!==""))rows.push(row);row=[];}
    else cell+=c;}
  row.push(cell);if(row.some(v=>v.trim()!==""))rows.push(row);
  if(!rows.length)return[];
  const head=rows[0].map(h=>h.trim().toLowerCase());
  return rows.slice(1).map(r=>{const o={};head.forEach((h,i)=>o[h]=(r[i]||"").trim());return o;})
    .filter(p=>p.title);
}
function safeUrl(u){try{const x=new URL(u,location.origin);return["http:","https:"].includes(x.protocol)?x.href:"";}catch(e){return"";}}
function preco(p){
  const v=(p.price||p.preco||"").trim();
  if(!v||/PREENCHER/i.test(v))return"Preço: a definir";
  const m=v.match(/([\d.,]+)\s*([A-Z]{3})?/i);
  if(m){const n=parseFloat(m[1].replace(/\.(?=\d{3})/g,"").replace(",","."));
    if(!isNaN(n))return n.toLocaleString("pt-BR",{style:"currency",currency:(m[2]||"BRL").toUpperCase()});}
  return v;
}
function render(lista,el){
  el.textContent="";
  lista.forEach(p=>{
    const card=document.createElement("div");card.className="card";
    const imgUrl=safeUrl(p.image_link||p.imagem||p.image||"");
    if(imgUrl){const img=document.createElement("img");img.src=imgUrl;img.alt=p.title;img.loading="lazy";card.appendChild(img);}
    const h=document.createElement("h3");h.textContent=p.title;card.appendChild(h);
    if(p.description||p.descricao){const d=document.createElement("p");d.textContent=p.description||p.descricao;card.appendChild(d);}
    const pr=document.createElement("p");const b=document.createElement("strong");b.textContent=preco(p);pr.appendChild(b);
    const av=(p.availability||"").toLowerCase();
    if(av&&av!=="in stock")pr.appendChild(document.createTextNode(av==="out of stock"?" · Esgotado":" · "+p.availability));
    card.appendChild(pr);
    const link=safeUrl(p.link||p.url||"");
    if(link){const a=document.createElement("a");a.className="btn";a.href=link;a.textContent="Ver produto";card.appendChild(a);}
    el.appendChild(card);
  });
}
async function buscar(url){
  const r=await fetch(url,{cache:"no-store"});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const lista=parseCSV(await r.text());
  if(!lista.length)throw new Error("CSV vazio/sem coluna title");
  return lista;
}
async function iniciar(){
  const els=document.querySelectorAll("[data-produtos]");
  if(!els.length)return;
  const cfg=window.MWMS_CONFIG||{};
  const override=new URLSearchParams(location.search).get("csv");
  const fontes=[override,cfg.produtosCsvUrl,cfg.produtosCsvFallback||"/catalogo-pinterest.csv"].filter(Boolean);
  let lista=null,fonte="";
  for(const f of fontes){try{lista=await buscar(f);fonte=f;break;}
    catch(e){console.warn("[produtos] falha em",f,e.message);}}
  if(!lista){console.warn("[produtos] nenhuma fonte carregou; mantendo cards estáticos");return;}
  els.forEach(el=>render(lista,el));
  console.info("[produtos]",lista.length,"produtos de",fonte);
}
document.addEventListener("DOMContentLoaded",iniciar);
})();
