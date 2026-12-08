# Revisão funcional — 8 de dezembro de 2026

## Problemas corrigidos

- A criação de escala não permitia montar a equipe antes da publicação. O formulário agora inclui participantes, pesquisa, seleção múltipla e função individual, além de **Salvar rascunho** e **Publicar escala**.
- Escalas existentes passam a abrir o mesmo editor em **Gerenciar participantes**.
- Ministérios sem equipe deixam de apresentar apenas um seletor vazio: a liderança pode selecionar uma conta cadastrada, vincular explicitamente a pessoa ao ministério e incluí-la na escala, preservando os dados digitados no formulário.
- A escala e sua equipe são gravadas na mesma transação. Uma função inválida ou um conflito de horário não deixa escala parcial nem publicação sem equipe.
- Notificações da publicação direta consideram a equipe selecionada, mesmo quando as participações ainda serão inseridas na transação.
- Contas antigas de Membro já vinculadas ao ministério recebem acesso de Integrante ao serem escaladas. Administrador, Pastor e liderança são preservados.
- Confirmações existentes são preservadas ao editar a equipe. Participantes removidos deixam de integrar a seleção ativa.
- A troca simultânea de horário e equipe remove os vínculos desmarcados antes da validação do novo horário, dentro da mesma transação, mantendo as proteções contra conflitos.
- Responsáveis, funções e participantes são filtrados pelo ministério correto. Seletores dependentes explicam quando faltam registros, em vez de parecerem sem funcionamento.
- O formulário reinicia seu estado ao trocar o registro em edição. Escolher um evento para uma escala nova aproveita título, horário e endereço nos campos ainda vazios.

## Revisão e verificações automatizadas

| Área | Fluxos cobertos |
|---|---|
| Acesso e segurança | Cadastro, nascimento válido, login, sessões, recuperação, proteção contra elevação de cargo, escopo da igreja, criptografia e isolamento da demonstração |
| Integrantes e ministérios | Cadastros, vínculos, funções, edição conjunta, vários ministérios e limites de líder/vice/integrante/membro |
| Escalas e eventos | Rascunho, publicação direta com equipe, edição, funções, confirmação, substituição, ausência, presença, conflitos e notificações |
| Recursos ministeriais | Biblioteca, repertório, materiais e arquivos privados, coreografias, setores, checklists e área infantil com restrições |
| Comunidade | Comunicados, reuniões e atas publicadas, grupos, inscrições, pedidos e privacidade |
| Formação | Bíblia diária, escolha da leitura, devocional pessoal, cursos, aulas, inscrições e progresso |
| Cultos e contribuições | Transmissão, encerramento, gravação, salvos individuais, dados Pix publicados e proteção de configurações não publicadas |
| Solidariedade | Campanhas, necessidades, promessas, cancelamento, confirmação de entrega e isolamento dos dados de participantes |
| Administrativo | Permissões, contas e movimentações, contas a pagar, compras, aprovações, patrimônio, manutenção, documentos e limites de período |
| Instalação e avisos | Manifesto, ícones, cache público, inscrição push, fila, falhas e novas tentativas, preferências por aparelho e orientação única de instalação |

Comandos executados: `node scripts/test-church.mjs` (1.537 verificações), `node scripts/test-schedule-ui.mjs`, `node scripts/test-product-ui.mjs`, `node scripts/test-pwa.mjs`, TypeScript sem emissão, verificação de arquivos sensíveis e construções para Vercel e Sites.

As verificações usam banco e arquivos isolados. Nenhuma escala, participante fictício ou movimentação foi criada nos dados reais da igreja.

## Limites da verificação

Os testes de interface verificam renderização e dados dos seletores; não substituem a validação interativa em cada aparelho. Instalação e recebimento de push exigem permissão e um dispositivo compatível.

WhatsApp permanece sem envio de produção até a configuração do número e das credenciais oficiais. A emissão fiscal real depende dos dados fiscais, certificado, credenciamento e documento aceito pela autoridade; testes do conector não equivalem a uma nota autorizada. O Pix estático não confirma recebimentos automaticamente. Essas integrações não são marcadas como concluídas por simulação.
