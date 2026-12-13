# Reformulação visual e navegação — Família Igreja

## Entrega

Sistema visual unificado para entrada/cadastro/recuperação, dashboard, integrantes, cinco ministérios e suas seções, organização, comunidade, formação, administração e configurações. Logo, cores da igreja, fotografia, permissões e funções existentes preservadas.

`app/redesign.css` centraliza o acabamento visual e a adaptação responsiva. `app/dashboard-intro.tsx` apresenta ações apropriadas ao cargo. `app/dialog-focus.tsx` gerencia o foco e o fechamento dos diálogos sobrepostos. `app/quick-navigation.tsx` permite buscar módulos e seções por nome, ministério e termos como Pix, agenda e devocional. O acesso rápido usa os mesmos seletores de permissão do menu e não consulta cadastros pessoais. Módulos secundários podem ser antecipados ao passar o mouse ou receber foco, sem novas dependências de runtime.

## Fontes pesquisadas em 13/12/2026

Estrelas são indicadores de adoção, não certificação de qualidade. Contagens mudam. Os links permitem conferir a versão atual.

| Referência | Condição consultada | Uso nesta entrega |
| --- | --- | --- |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Licença principal MIT; há serviços/pacotes adicionais com condições próprias | Hierarquia, contraste, foco e padrões de formulários; sem serviços de geração |
| [React Bits](https://github.com/DavidHDev/react-bits) | Coleção gratuita, MIT + Commons Clause; Pro separado | Referência de microinterações; sem shaders, runtime ou componentes Pro |
| [Uiverse](https://github.com/uiverse-io/galaxy) | MIT | Referência de controles CSS e estados de interação |
| [Motion Primitives](https://github.com/ibelick/motion-primitives) | MIT | Alternativa identificada para o nome genérico “animation ui”; movimento discreto implementado em CSS |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT | Identidade própria e revisão visual em navegador; ferramentas externas não instaladas |
| [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) | Guia aberto; skill local com revisão fixada | Acessibilidade, formulários e navegação |
| [Awesome DESIGN.md](https://github.com/VoltAgent/awesome-design-md) | MIT, referências de identidade de terceiros | Arquivo DESIGN.md próprio para impedir divergências futuras |
| [shadcn-ui-mcp-server](https://github.com/Jpisnice/shadcn-ui-mcp-server) | MIT | Avaliado; não é necessário instalar um servidor MCP para usar padrões de componentes |
| [Magic MCP](https://github.com/21st-dev/magic-mcp) | Proxy ISC para serviço 21st MCP com chave e condições próprias | Avaliado, não conectado nem contratado |
| [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Skill pública com termos próprios | Direção visual, tipografia e revisão por capturas |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Apache 2.0 | Avaliado; testes de navegador executados com o controle já disponível, sem instalar outro MCP |

As nove referências anteriores — HorizonX, Inspora, Affect UI, Bencho, 60fps.design, BoardUI, Land-book, SaaSPO e Footer.design — orientaram a exploração anterior. Nenhum kit pago foi incluído. A implementação usa os componentes e ícones já presentes, sem novas dependências.

## Verificação

- Revisão anterior desta reformulação: 29 contextos principais + 58 seções ministeriais em desktop e novamente em 390 × 844. Conferidos login, cadastro, recuperação, perfil, dashboard do membro e edição/publicação/exclusão de uma escala fictícia.
- Nesta revisão: abertura de 90 destinos do acesso rápido em 390 × 844, incluindo 58 seções ministeriais, e os mesmos 90 destinos no computador. Sem mensagem de erro nem overflow horizontal do documento; o painel administrativo no desktop foi capturado ainda no estado de carregamento e sua apresentação completa foi conferida no teste de celular. Console da revisão sem erros.
- Busca sem acentos, abertura por Enter, setas, Ctrl+K, Escape, restauração de foco e tabulação dentro de formulário sobre detalhes conferidos no navegador.
- Conta de membro não encontra Tesouraria no acesso rápido. Teste automatizado compara restrições de membros, integrantes, líderes, pastores e administradores, inclusive dados infantis.
- TypeScript, contraste dos tokens, renderização por perfil, retomada de sessão/rascunhos, índices de escalas, interface de participantes, notificações e regras de API verificados pelos scripts do projeto. A suíte API desta execução concluiu 1.742 verificações; a contagem depende das condições de data dos cenários.
- Verificação de arquivos publicáveis sem padrões conhecidos de credenciais. Builds frontend e Worker fazem parte do empacotamento da entrega.

Testes interativos usaram somente contas fictícias, banco em memória e arquivos de QA. Não foram emitidas notas, enviados pagamentos, mensagens externas ou cadastros reais. Isso não certifica integrações sem credenciais oficiais nem desempenho em todos os aparelhos físicos. Não houve medição de FPS ou garantia de ausência de travamentos.
