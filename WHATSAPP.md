# Webhook oficial do WhatsApp — FAMILIA IGREJA

Callback: https://familiaigreja-eta.vercel.app/api/whatsapp/webhook

## Configuração
1. Preencha no painel da Meta a URL acima e o token de verificação entregue pela implantação. O token real fica no segredo WHATSAPP_VERIFY_TOKEN da hospedagem; não faz parte do código ou deste documento.
2. No FAMILIA IGREJA, entre como Administrador e abra Configurações > WhatsApp. Cadastre App ID, WhatsApp Business Account ID (WABA), Phone Number ID e App Secret. O WABA ID é diferente do ID do portfólio empresarial. O App Secret é criptografado no servidor e nunca é retornado ao navegador. A alteração exige a senha atual da conta.
3. Na Meta, verifique e salve o callback, assine o campo messages e envie os testes do painel. O App Secret precisa estar cadastrado para aceitar eventos POST.
4. O modo de desenvolvimento da Meta limita o recebimento. Publicação, permissões e assinatura da conta WhatsApp continuam sendo configuradas pelo responsável no painel da Meta. O aplicativo Meta não é publicado automaticamente por esta entrega.

## Implementação
GET valida hub.mode e hub.verify_token e devolve hub.challenge em texto puro, sem sessão. POST exige X-Hub-Signature-256 válido: HMAC-SHA256 do corpo original com o App Secret. O token de verificação não substitui o App Secret.

O webhook é uma rota pública específica anterior à autenticação por cookie e ao controle de origem; sua autorização é a assinatura da Meta. As outras rotas continuam protegidas. Eventos de WABA ou Phone Number ID diferentes dos cadastrados são ignorados sem capturar dados.

Mensagens e estados sent, delivered, read, failed e deleted são armazenados com payload criptografado. Uma chave derivada do identificador da mensagem, tipo e estado impede duplicações nas novas tentativas de entrega. BSUIDs são preservados no payload, inclusive quando não há telefone. HTTP 200 só é retornado após armazenamento durável; falhas permitem repetição pela Meta. O corpo é limitado a 3 MB e a persistência é feita em blocos de 100 eventos. Não há logs de texto/telefone, exposição pública do conteúdo ou vinculação automática de pessoas.

Configurações exibe último recebimento autenticado e contagens por tipo/estado; não exibe eventos brutos nem App Secret.

## Escopo
Esta entrega recebe e armazena eventos. Não envia mensagens, não cadastra modelos na Meta e não altera presença em escalas a partir de texto ou telefone. Envio automático e botões de confirmação exigem token de acesso, modelos aprovados, consentimento e vínculo seguro entre convite e resposta.

## Referências oficiais
- https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview/
- https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint
