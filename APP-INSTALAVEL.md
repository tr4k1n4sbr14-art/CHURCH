# FAMILIA IGREJA — instalação e notificações

## Instalar
O app é uma PWA instalada pelo próprio site: https://familiaigreja-eta.vercel.app/ . No Android/Chrome, use Instalar app ou o menu do navegador. No iPhone/iPad, abra no Safari, use Compartilhar > Adicionar à Tela de Início e depois abra o ícone instalado. Não é uma publicação nas lojas de aplicativos nem um pacote APK/IPA.

O manifesto tem identificação estável, modo standalone, ícones de 192 e 512 px em SVG com a logo PNG original incorporada sem modificar seus pixels, variante maskable e PNG de fallback para Apple. O arquivo de marca original permanece transparente.

## Ativar notificações
Entre na sua conta, use Ativar notificações e conceda a permissão do aparelho. No iOS/iPadOS, o push requer versão compatível (16.4+) e instalação na Tela de Início. Minha conta permite testar ou desativar neste aparelho. Sair da conta desativa a inscrição local no servidor e solicita a remoção no navegador.

A tela bloqueada mostra somente um aviso genérico da FAMILIA IGREJA, sem dados financeiros, infantis ou devocionais. O toque abre a central de notificações; o acesso aos detalhes continua autenticado e conforme o cargo.

## Envio
Escalas e alterações relevantes, eventos, comunicados Importantes/Urgentes e atualizações administrativas pertinentes entram numa fila durável por dispositivo. Comunicados Normais permanecem na central interna. A fila é criada na mesma transação do aviso e processada em segundo plano com waitUntil; falha de push não desfaz uma operação do sistema. Endpoints e chaves de inscrição ficam criptografados.

Vercel executa diariamente a rotina de lembretes e novas tentativas, aproximadamente às 08h de São Paulo. A precisão do plano Hobby pode variar; não se promete minuto exato. A rotina considera cultos e escalas nas próximas 36 horas, com identificadores que evitam lembretes repetidos. Requisições autenticadas de uso do aplicativo também processam a fila.

A entrega é Web Push padrão, com VAPID e payload aes128gcm, usando somente destinos de push conhecidos de Google, Apple, Mozilla e Microsoft. O transporte Node exige HMAC com prazo; a rotina agendada exige CRON_SECRET. Falhas temporárias têm recuo e até seis tentativas; inscrições expiradas (404/410) são desativadas. A notificação ser aceita pelo serviço não comprova que o aparelho a exibiu.

Permissão, conexão, limites de hospedagem, expiração, economia de bateria e modos Foco/Não Perturbe podem impedir ou atrasar o recebimento. Não há promessa de entrega absoluta nem uso de alertas críticos para contornar escolhas do usuário.

## Configuração protegida
Servidor do app: PUSH_RELAY_URL, PUSH_RELAY_SECRET, PUSH_VAPID_PUBLIC_KEY. Vercel: PUSH_RELAY_SECRET, PUSH_VAPID_PUBLIC_KEY, PUSH_VAPID_PRIVATE_KEY e CRON_SECRET. A chave pública é fornecida ao navegador autenticado; chave privada e segredos não entram no bundle nem no Git. Não regenere o par VAPID a cada implantação: inscrições existentes dependem dele.

## Sem conexão
O service worker armazena apenas a página pública sem conexão, scripts estáticos e a marca. Não guarda respostas de API, HTML autenticado, dados pessoais ou formulários. É necessária conexão para consultar e salvar dados da conta. Atualizações podem ser aplicadas pelo botão Atualizar app, respeitando o aviso de alterações não salvas.

## Validação
Os testes verificam manifesto e ícone original, cache público, offline, abertura segura, criptografia, fila, HMAC, pausa, logout, lembretes, recuperação e destinos permitidos. Envios são simulados em ambiente de testes; não foram usadas inscrições de pessoas reais. Instalação e entrega devem ser confirmadas em um Android e iPhone reais após a pessoa autorizar as notificações.

Referências: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ e https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
