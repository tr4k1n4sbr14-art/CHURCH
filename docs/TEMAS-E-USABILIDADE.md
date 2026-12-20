# Temas e simplificação da interface

## Mudanças

- Botão de modo claro/escuro na entrada e no cabeçalho do app. Ícone de sol/lua, rótulo acessível e estado anunciado. A preferência fica no navegador, com `next-themes` já instalado; primeira abertura acompanha o aparelho. Também atualiza a cor da barra do navegador.
- Cores de superfícies, texto, bordas e estados adaptadas ao modo noturno por tokens semânticos. As 1.075 cores claras migradas mantêm o valor original como fallback. Logo, fotografia e cores principais da igreja preservadas. QR Code continua sobre fundo branco.
- Formulário de escala apresenta os dados do encontro e participantes antes dos campos complementares. Seção expansível preserva chegada, término, local, responsável, status e orientações. Na edição com informações adicionais ela abre automaticamente. Nenhuma validação de permissão ou operação de publicação foi removida.
- Feedback curto ao pressionar botões, alternar tema e abrir detalhes/busca. Salvamento recebe indicador de atividade, sem percentual fictício. Carregamento usa opacidade. Respeita redução de movimento, sem gestos obrigatórios, efeitos magnéticos, animações WebGL ou novas dependências.
- Campos e alvos de ação com dimensões confortáveis e melhor contraste. Botão do tema acessível por teclado e com estado anunciado.

## Referências e escolhas

Os prints são referências visuais, não uma obrigação de aplicar todos os efeitos. Foram priorizadas redução de escolhas simultâneas, alvos de toque e continuidade. Exigir pressionamento prolongado ou mover botões sob o cursor dificultaria tarefas frequentes.

[next-themes](https://github.com/pacocoursey/next-themes): MIT, biblioteca já presente, usada efetivamente para preferência persistente e inicialização. [Motion Primitives](https://github.com/ibelick/motion-primitives): MIT, referência de movimentos de interface; não foi copiado código nem adicionada sua dependência. Web Design Guidelines e os padrões existentes orientaram acessibilidade e layout. Não houve instalação ou contratação de serviços pagos.

## Validação e limite

O teste `scripts/test-appearance.mjs` executa o script real de inicialização do provedor com preferências clara, escura e do aparelho, confere contraste AA dos tokens noturnos e verifica que os fallbacks mantêm as cores claras anteriores. Renderiza o formulário real de escala, conferindo preservação de todos os campos, equipe, rascunho/publicação e abertura das opções na edição.

Também foram executadas verificações de tipos, renderização das telas, permissões da navegação, isolamento de conta/rascunhos, seleção de participantes, interface de notificações, arquivos publicáveis e builds de produção. Os testes usam apenas dados fictícios.

Nesta entrega o executor de navegador falhou antes de abrir a prévia. Não houve conferência visual interativa nem medição de animação em celular físico; isso permanece pendente. Os testes automatizados não certificam o contraste de todas as combinações de conteúdo possível nem integrações externas sem os respectivos dados oficiais.
