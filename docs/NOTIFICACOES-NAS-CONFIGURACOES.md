# Acesso às notificações na conta

O botão Ativar notificações era condicionado à detecção de PushManager/Notification e desaparecia em navegadores sem essas APIs. Isso ocultava também o caminho de orientação, inclusive em navegadores internos no Android e antes de abrir o app da tela inicial no iPhone.

Em Minha conta, a seção permanente Notificações neste aparelho agora mantém o botão para todos os cargos reais. A ativação verifica capacidade e permissão no clique, orienta a instalação/abertura correta quando necessária e explica como liberar uma permissão bloqueada. No Android e computador compatíveis não se exige instalação para pedir autorização. Cada usuário autoriza somente o próprio aparelho.

O estado de execução pela tela inicial é separado do registro local de instalação; ter instalado antes não significa estar usando o app instalado agora. A detecção de plataforma ocorre também sem Service Worker. Falha na preparação do servidor não deixa mais o botão permanentemente desabilitado: o clique pode repetir a preparação e solicitar um novo toque para preservar o gesto exigido pelo navegador. A permissão local é conferida ao voltar ao app sem consulta extra ao servidor.

Em Usuários e permissões há um atalho Minhas notificações e a explicação de que o administrador não pode conceder a permissão de navegador para outra pessoa. Controles de teste e desativação de inscrições ativas continuam disponíveis na conta. O banner fora das configurações continua sumindo após a ativação/instalação, conforme o comportamento solicitado anteriormente.

Validação: renderização do controle para seis cargos, botão disponível antes de detectar suporte, visitante/demonstração, orientação de Android compatível, navegador interno sem push, iPhone fora/dentro do modo app e bloqueio de permissão. Os testes não certificam entrega em aparelho físico. Referência de plataforma: [WebKit — Web Push em apps da tela inicial](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
