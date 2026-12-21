# SELEÇÃO 24

Loja virtual estática com catálogo, busca, filtros, carrinho e solicitação de cobrança Pix.

## Publicação na Vercel

1. Importe este repositório na Vercel.
2. Use o preset **Other** e mantenha Build Command vazio.
3. Configure a variável de ambiente `VELANI_API_KEY` com a Secret Key da Velani (prefixo `sk_live_`) nas configurações do projeto.
4. Faça um novo deploy após configurar a variável.

A chave secreta deve existir somente nas variáveis de ambiente da Vercel. Nunca coloque a chave no HTML, no GitHub ou em código executado no navegador.

## Pagamentos Pix

A função `api/criar-cobranca.js` calcula o total usando o catálogo do servidor (não confia nos preços enviados pelo navegador) e chama a API oficial da Velani. A API documenta cobrança mínima de R$ 5,00.

O checkout exibe o QR Code e o código Pix retornados pela Velani. **A criação da cobrança não significa que o pagamento foi confirmado.** Antes de liberar produtos ou considerar um pedido pago, é necessário consultar o status da transação ou implementar e validar o webhook da Velani.

## Limitações atuais

- Não há persistência de pedidos nem painel administrativo.
- Não há webhook de confirmação de pagamento implementado.
- Confira se a cobrança via API está habilitada para a sua conta Velani.
- Confirme disponibilidade, preço e estoque dos produtos antes de anunciar.

## Desenvolvimento

Abra `index.html` em um servidor local para visualizar a vitrine. O checkout depende da função serverless da Vercel e da variável `VELANI_API_KEY`.
