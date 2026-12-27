# Melina & Biel Achadinhos — Papelaria Personalizada — melinaebielachadinhos.mwms.com.br (Cloudflare Pages)

Vitrine de **achadinhos de afiliado da Shopee** (papelaria personalizada, não são produtos próprios) e, separados, **adesivos próprios** impressos.
Não usar este catálogo para produtos de afiliado Shopee: as Diretrizes para Comerciantes do
Pinterest proíbem catálogo de varejo para afiliados. Afiliado segue em Pins comuns / CSV bulk.

## Antes de publicar (obrigatório)
1. Preencher preço real, quantidade por kit e prazo em cada página de produto.
2. Preencher contato (e-mail/WhatsApp/cidade), frete e devolução.
3. No feed, trocar `PREENCHER_EX_24.99_BRL` pelo preço real no formato `24.99 BRL`
   (o placeholder é inválido de propósito, para não enviar sem preço).
4. Revisar privacidade/termos/devolução.

## Deploy Cloudflare Pages
Opção A (upload direto): Cloudflare Dashboard → Workers & Pages → Create → Pages →
Upload assets → arrastar o conteúdo desta pasta (ou o zip) → projeto ex. `achadinhos`.
Opção B (Wrangler): `npx wrangler pages deploy . --project-name=achadinhos`

Domínio: no projeto Pages → Custom domains → adicionar `melinaebielachadinhos.mwms.com.br`
(a Cloudflare cria o CNAME automaticamente se o DNS do mwms.com.br estiver nela).

## Reivindicar no Pinterest
1. Pinterest Business → Configurações → Reivindicar → Site → `melinaebielachadinhos.mwms.com.br`.
2. Copiar o código e substituir `SUBSTITUIR_CODIGO_PINTEREST` na meta `p:domain_verify`
   de todas as páginas (ou rodar busca/substituição), redeploy e clicar Verificar.
   Alternativa: registro TXT no DNS da Cloudflare com o código fornecido.
3. Pinterest Tag: Anúncios → Conversões → criar Tag, substituir `SUBSTITUIR_TAG_ID`
   no snippet comentado no `<head>` e descomentar.
4. Catálogo: Business → Catálogos → Fontes de dados → Forneça o link de um URL →
   `https://melinaebielachadinhos.mwms.com.br/catalogo-pinterest.csv`
   (ou `.xml`). Ingestão diária automática.

## Arquivos
- `index.html`, `produtos/` (3 coleções), `contato/frete/devolucao/privacidade/termos.html`
- `catalogo-pinterest.csv` e `catalogo-pinterest.xml` (feed produtos próprios)
- `gerar_site.py` regenera páginas e feeds

## Produtos dinâmicos via CSV no Google Drive/Planilhas
Sim: a home e `/produtos/` leem um CSV publicado na web e renderizam os cards.
Colunas (mesmas do feed Pinterest): `id,title,description,link,image_link,price,availability`
(+ opcionais). Modelo: `produtos-modelo-drive.csv` — importe no Google Planilhas.

Publicar a planilha como CSV:
1. Google Planilhas → Arquivo → Compartilhar → **Publicar na web**.
2. Escolher a aba e formato **Valores separados por vírgula (.csv)** → Publicar.
3. Copiar a URL gerada (`https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?output=csv`).
4. Colar em `assets/config.js` em `produtosCsvUrl` e redeploy.
   Teste sem redeploy: abrir o site com `?csv=URL_DO_CSV`.

CORS (importante):
- Use a URL **Publicar na web** (`/pub?output=csv`): é a forma que o navegador
  consegue ler de outro domínio. Link comum de compartilhamento do Drive
  (`drive.google.com/file/d/.../view`) e `uc?export=download` costumam falhar
  por CORS/redirecionamento para login.
- A planilha publicada fica **pública para quem tem o link**: nunca coloque
  custo, margem ou dado interno nela, só dados do anúncio.
- Se o Drive falhar (CORS, fora do ar, CSV vazio), o site cai automaticamente
  para o fallback local `/catalogo-pinterest.csv`; se esse também falhar,
  mantém os cards estáticos do HTML. Erros aparecem no console do navegador.
- Atualização: editar a planilha reflete no site na próxima visita
  (o Google pode levar alguns minutos para republicar). Preço no formato
  `24.99 BRL` é exibido como R$ 24,99; placeholder `PREENCHER...` vira "a definir".
- Alternativa sem CORS: hospedar o mesmo CSV no próprio domínio
  (substituir `catalogo-pinterest.csv`) — é também a URL do feed do Pinterest.

## Produtos via Google Drive (configurado)
- Arquivo: `produtos-achadinhos.csv` no Google Drive, compartilhado por link (somente leitura): https://drive.google.com/file/d/16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi/view?usp=drivesdk
- URL de download usada pelo site (`assets/config.js`): https://drive.usercontent.google.com/download?id=16xW6FxmOxgdeF9oW-LEPXMOTzZXebAgi&export=download
- Conteúdo: 53 linhas = 50 produtos afiliados Shopee (papelaria personalizada) + 3 coleções próprias de adesivos impressos. Colunas: id,title,description,link,image_link,additional_image_link,price,availability,brand,product_type,condition,tipo,keywords. `tipo` = afiliado_shopee ou produto_proprio.
- CORS verificado: a URL usercontent responde `Access-Control-Allow-Origin: *`, então o navegador lê direto de melinaebielachadinhos.mwms.com.br. Se falhar, o site usa o fallback local `/produtos-achadinhos.csv`.
- Para atualizar: editar/substituir o mesmo arquivo no Drive (não apagar e recriar, senão o ID muda e é preciso atualizar `assets/config.js`).
- Atenção: catálogo Pinterest continua sendo só produtos próprios (`catalogo-pinterest.csv`); afiliados Shopee não entram no catálogo de varejo.
