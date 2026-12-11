# Família Igreja — pesquisa de design, movimento e desempenho

Pesquisa em 11/12/2026. Avaliação voltada ao app existente: React 19, TypeScript, Vite na Vercel e API Vinext/Workers. As cores, a logo, os módulos e as regras de acesso foram preservados.

## As nove referências indicadas

| Referência | O que foi encontrado | Adequação ao app |
| --- | --- | --- |
| [HorizonX](https://horizonx.so/) | Biblioteca premium de kits, componentes e efeitos. | Referência visual; não foram adquiridos nem incorporados recursos premium. Efeitos 3D não são prioridade para as tarefas da igreja. |
| [Inspora](https://www.inspora.design/info) | Curadoria de web, produto, marca, motion e outras disciplinas. | Boa para hierarquia visual, composição e consistência. É inspiração, não um pacote que acelera a API. |
| [affectUI](https://www.affectui.com/) | Componentes React; parte gratuita MIT e parte Pro. | Boa referência para formulários, estados de carregamento e diálogos. A disponibilidade gratuita deve ser conferida por item; não foram copiados componentes Pro. |
| [Bencho](https://bencho.dev/about) | Componentes interativos React; blocos gratuitos MIT e opção Pro. | Entre os mais úteis da lista para retorno visual de botões, foco e pequenas interações. |
| [60fps](https://60fps.design/) | Catálogo de detalhes e animações de aplicativos. | Principal referência de motion móvel. O nome do site não representa uma medição de FPS do nosso app. |
| [BoardUI](https://www.boardui.com/) | Design system React para dashboards, com tokens, componentes e modelos Pro. | A referência da lista mais próxima da organização de um sistema de gestão. Usada como referência de hierarquia; não houve cópia de templates comerciais. |
| [Land-book](https://land-book.com/pro) | Galeria de sites e seções, com acesso gratuito e plano Pro. | Útil para apresentação e páginas de entrada. Tem menor relação com regras de escalas e desempenho de listas. |
| [Saaspo](https://saaspo.com/) | Curadoria de páginas e seções de produtos SaaS. | Boa para clareza e organização das telas; não é uma biblioteca de navegação ou de banco de dados. |
| [Footer](https://www.footer.design/) | Galeria especializada em rodapés. | Útil para páginas públicas. Menor prioridade para o aplicativo autenticado. |

Os sites são referências de naturezas diferentes: galerias, bibliotecas e produtos comerciais. Não são nove repositórios de código intercambiáveis.

## Repositórios gratuitos pesquisados

Estrelas aproximadas exibidas pelo GitHub na consulta, sujeitas a mudança. Entre estes candidatos, shadcn/ui tem mais estrelas; esse indicador mede popularidade, não garante ausência de falhas ou maior desempenho.

| Repositório | Estrelas na consulta | Licença / função | Decisão |
| --- | --- | --- | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | 130,5 mil | MIT; componentes acessíveis e personalizáveis. | Melhor referência geral para componentes consistentes. O projeto já tem recursos compatíveis; não se substituiu o sistema inteiro nem se instalaram pacotes em massa. |
| [TanStack Query](https://github.com/TanStack/query) | 50,9 mil | MIT; estado de servidor, consultas e cache. | Candidato para uma migração futura de consultas. Nesta atualização, foi melhorado o mecanismo existente, mantendo isolamento por conta e invalidação ao alterar dados. Não foi instalado. |
| [Motion](https://github.com/motiondivision/motion) | 36,3 mil | MIT; animações React/JavaScript. | Recomendado se houver necessidade de gestos e animações complexas. As interações atuais foram resolvidas com CSS, sem acrescentar esse runtime ao carregamento. |
| [TanStack Virtual](https://github.com/TanStack/virtual) | 7,2 mil | MIT; virtualização de listas grandes. | Considerar após medir listas reais extensas. Nesta etapa, os cálculos repetidos das escalas foram removidos antes de alterar o comportamento de rolagem. Não foi instalado. |
| [Bencho — código gratuito](https://github.com/cabralorenzo/bencho) | 209 | Blocos gratuitos; o site informa licença MIT para esses blocos. | Referência para microinterações. Nenhum som automático ou bloco comercial foi acrescentado. |

## Escolha para a Família Igreja

Usar BoardUI e shadcn como referências de organização e componentes; Bencho e 60fps para interações discretas; React e o mecanismo de consultas já existente para melhorar o desempenho. O código desta atualização é próprio; não depende de assinatura ou de recursos pagos desses sites.

## Melhorias implementadas

- Carregamento sob demanda de Cultos/Contribuir/Ações solidárias, Bíblia/Escola/curso de Batismo, Vida em comunidade, preferências de aniversário, WhatsApp e estado das integrações. A estrutura e a navegação continuam montadas enquanto o código do módulo carrega.
- Placeholder com estrutura visual durante o carregamento e uma tela de recuperação para falha de download de módulo.
- Quadro de escalas com índices de equipes, confirmações, materiais e checklist. Os cartões reutilizam esses índices em vez de percorrer as mesmas listas repetidamente.
- Texto de busca preparado quando os dados mudam; atualização dos resultados com a prioridade de digitação preservada pelo React.
- Botão Limpar filtros e quantidade de resultados anunciada para leitores de tela.
- Consultas repetidas de atenção e Bíblia diária aproveitam o cache temporário em memória, separado por conta/permissões. Alterações de dados invalidam esse cache.
- Corrigida uma condição em que a conclusão de uma consulta antiga podia retirar uma nova consulta do controle de deduplicação.
- Microinterações curtas em botões, cartões, detalhes e pop-ups, com preferência de movimento reduzido respeitada.
- Foco de teclado visível, alvos maiores no celular, filtros de largura completa e opções de visualização em duas colunas.
- Removido o desfoque do fundo dos pop-ups no celular para reduzir o custo visual, mantendo a camada escura e a ordem de sobreposição já corrigida.

## Medições e validação

JavaScript principal do build Vercel: **514.277 → 445.805 bytes**, redução de **68.472 bytes (13,3%)** antes da compressão. O build final informa aproximadamente 130,57 KB gzip para esse arquivo. O código dos módulos continua disponível em arquivos separados, baixados quando necessários; não é uma redução de 13,3% em todos os recursos ou em todo tempo de carregamento.

Teste sintético de índices: 2.000 escalas / 40.000 participações, aproximadamente 14 ms para indexar nesta máquina. O teste verifica que ler os 2.000 cartões não volta a percorrer os dados de origem. Não é medição de celular, FPS ou da base real da igreja.

Passaram TypeScript, 1.746 verificações da API, testes de isolamento/cache/recuperação de estado, testes da interface de convites e seleção de equipe, 13 verificações de renderização e verificações de arquivos sensíveis.

Conferência interativa local com dados fictícios: painel, busca e Limpar filtros, navegação para Cultos, Contribuir e Bíblia diária, filtros no celular (390 × 844), abertura e edição de uma escala e publicação com sucesso. Não houve erro de console no trecho conferido. Não foram alterados registros reais da igreja para testar.

Essas melhorias não equivalem a certificar todos os módulos em todos os aparelhos e redes. Integrações externas continuam dependendo das configurações oficiais já combinadas.

## Arquivos principais

app/interaction.css; app/module-loader.tsx; app/schedule-index.ts; app/schedule-pipeline.tsx; app/church-app.tsx; app/client-requests.ts; app/home-actions.tsx; app/product-experience.tsx; app/layout.tsx; vercel/main.tsx; scripts/test-app-resume.mjs; scripts/test-ui-performance.mjs.
