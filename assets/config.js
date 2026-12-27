// Produtos vêm do CSV do Google Drive, lido pelo proxy same-origin
// /produtos.csv (Cloudflare Pages Function) sempre sem cache.
// NÃO há fallback para CSV do Git: atualizar o Drive atualiza o site.
window.MWMS_CONFIG = {
  produtosCsvUrl: "/produtos.csv",
  whatsapp: "5515933009235"
};
