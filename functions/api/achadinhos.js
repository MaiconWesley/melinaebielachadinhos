// Indice da API de fontes de achadinhos.
const BASE = "https://melinaebielachadinhos.mwms.com.br/api/fontes";
export function onRequest() {
  const corpo = {
    api: "Fontes de achadinhos — Melina & Biel Achadinhos",
    uso: "Cole a URL .xml em Fontes no Pega Oferta (ofertas.mwms.com.br). Ele le os 15 primeiros itens, extrai preco da descricao e converte o link da loja para a sua tag.",
    fontes: [
      { nome: "Achados do Dia + Achadinhos do Momento (combinado, intercalado)", rss: BASE + "/achadinhos.xml", json: BASE + "/achadinhos.json", csv: BASE + "/achadinhos.csv" },
      { nome: "Achados do Dia", origem: "https://achadosdodia.github.io/", rss: BASE + "/achados-do-dia.xml", json: BASE + "/achados-do-dia.json", csv: BASE + "/achados-do-dia.csv" },
      { nome: "Achadinhos do Momento", origem: "https://achadinhosdomomento.com.br/", rss: BASE + "/achadinhos-do-momento.xml", json: BASE + "/achadinhos-do-momento.json", csv: BASE + "/achadinhos-do-momento.csv" },
    ],
    parametros: {
      limite: "itens retornados (padrao 50, max 500). No Pega Oferta so os 15 primeiros entram por coleta.",
      offset: "pula N itens (paginar o catalogo)",
      loja: "filtra por loja: shopee, mercado livre, amazon, magalu, aliexpress...",
      categoria: "filtra por categoria (ex.: casa, cozinha, beleza)",
      busca: "filtra por texto no titulo",
      preco_max: "preco maximo (ex.: 50)",
    },
    exemplos: [
      BASE + "/achadinhos.xml?limite=15",
      BASE + "/achados-do-dia.xml?loja=shopee&categoria=cozinha",
      BASE + "/achadinhos.json?preco_max=50&limite=20",
    ],
  };
  return new Response(JSON.stringify(corpo, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" },
  });
}
