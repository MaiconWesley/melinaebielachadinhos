// Produtos vêm da planilha de papelaria (Google Sheets), lida pelo
// proxy same-origin /produtos.csv (Cloudflare Pages Function) sem cache.
// Atualizar a planilha atualiza o site. CSV do Drive: só RSS/bulk.
window.MWMS_CONFIG = {
  produtosCsvUrl: "/produtos.csv",
  whatsapp: "5515933009235"
};
