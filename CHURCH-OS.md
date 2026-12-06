# IGREJA FAMILIA — Gestão ministerial

Aplicação em português brasileiro com React 19, TypeScript, Vinext, Cloudflare Workers, SQLite/D1 e migrações Drizzle. Os dados ministeriais são persistidos no servidor. O armazenamento do navegador não é utilizado como banco de dados.

## Primeiro acesso

1. Abra o endereço publicado e entre pela proteção privada da hospedagem.
2. Informe o nome da igreja, o nome do administrador, e-mail e uma senha de pelo menos 12 caracteres.
3. O sistema cria a igreja, o primeiro administrador e os cinco ministérios: Louvor, Mídia, Dança, Infantil e Diaconato, com funções editáveis. Nenhum integrante, criança, evento, escala ou indicador fictício é incluído.
4. Cadastre os integrantes. Use os vínculos ministeriais para participação em mais de um ministério, funções e liderança.
5. Em **Usuários e permissões**, crie os acessos individuais e associe cada usuário ao integrante correspondente. Líder e vice-líder precisam de ministério de gestão definido.

A liderança no cadastro ministerial é uma responsabilidade organizacional; o perfil do usuário é o que concede acesso no servidor. Configure ambos ao designar líderes.

## Fluxo de escala

Crie uma escala como **Rascunho**, salve e abra seus detalhes. Adicione a equipe e as funções; depois publique. O sistema cria notificações internas. Cada integrante pode confirmar presença, declarar indisponibilidade ou solicitar ausência. Líderes acompanham as respostas, editam a equipe e registram frequência. Uma ausência aprovada atualiza a resposta para **Não poderá comparecer**.

O integrante comum não pode alterar a escala, sua equipe nem registrar sua própria frequência. A confirmação de disponibilidade e a presença efetiva são registros distintos. Não se atribuem conclusões disciplinares às ausências.

## Módulos

- Painel com totais reais, distribuição por ministério, próximos compromissos, avisos e atividades recentes.
- Ministérios, integrantes, múltiplos vínculos, funções, liderança e recursos (repertórios, coreografias, figurinos, setores e atividades).
- Escalas em cartões, lista e calendário; eventos e agenda mensal, semanal e diária.
- Frequência, solicitações de ausência e relatórios de participação.
- Comunicados por ministério ou gerais e notificações internas. Lembretes de eventos nas próximas 24 horas são gerados quando o usuário acessa o sistema.
- Reuniões, participantes, atas, decisões, responsáveis e prazos.
- Turmas infantis e matrículas com responsável legal, sem exigir conta da criança.
- Aniversários somente mediante autorização no cadastro e configuração da igreja; o mural não divulga o ano de nascimento.
- Usuários, permissões, configurações e auditoria administrativa.
- CSV com proteção contra fórmulas de planilha. **Salvar PDF** abre a impressão do navegador com layout próprio para relatório; escolha **Salvar como PDF**.

## Perfis e segurança

- **Administrador:** gestão geral e auditoria; não pode desativar seu próprio acesso.
- **Pastor:** supervisão geral. A permissão **Permitir gestão** é configurável pelo administrador. Não recebe acesso infantil sensível automaticamente.
- **Líder:** gestão limitada ao ministério definido no perfil.
- **Vice-líder:** consulta no próprio ministério; a gestão precisa de autorização explícita.
- **Integrante:** perfil e histórico próprios, escalas publicadas de seus ministérios, respostas individuais, eventos, comunicados e solicitações de ausência.

As permissões são verificadas em cada operação no servidor. Consultas e alterações usam a igreja da sessão, sem aceitar `church_id` enviado pelo cliente. Todas as referências são verificadas. Dados infantis exigem permissão específica, além do escopo ministerial. Líderes não alteram os dados pessoais compartilhados entre ministérios; fazem a gestão dos vínculos. Observações administrativas são exclusivas do administrador.

SQLite/D1 não oferece RLS nativo: a separação por igreja e função é implementada na API, com chaves estrangeiras, índices únicos e consultas parametrizadas no banco. Exclusões de registros operacionais são lógicas; cadastros duplicados são bloqueados. A auditoria mantém autor, ação, horário, entidade e alterações. Fotos são armazenadas no cadastro como PNG/JPEG/WebP com limite de 900 KB; não se aceitam URLs de rastreamento ou SVG no campo.

Senhas usam PBKDF2-SHA256 com salt exclusivo e 100.000 iterações. Sessões possuem token aleatório, hash no banco, cookie HttpOnly, SameSite Strict e Secure em HTTPS; duram até 12 horas. A API valida origem e JSON nas alterações. Login tem limite por e-mail/IP de oito tentativas em 15 minutos.

## Senhas e recuperação

Altere sua senha em **Minha conta**. Para recuperação, o administrador abre o usuário e gera um código temporário de uso único, válido por 30 minutos. O usuário escolhe **Esqueci minha senha**, informa o código e define a nova senha. A recuperação revoga as sessões anteriores. Entregue o código por um canal já confiável.

Não há serviço de e-mail, WhatsApp ou SMS configurado e não existe simulação de envio. A recuperação por e-mail exigirá um provedor real e credenciais. Não há senha padrão nem administrador embutido na produção.

## Acesso por link e demonstração

A página de entrada está liberada por link. Os dados da igreja continuam exigindo e-mail, senha e perfil autorizado na aplicação. O cadastro de um usuário e a política da hospedagem são controles separados; a abertura por link não concede acesso automático aos cadastros reais.

Para avaliação, use **Entrar na demonstração** na tela de login, sem cadastro. Também é possível entrar com a conta de teste compartilhada informada pelo proprietário. Ela usa uma igreja de demonstração separada no banco e dados inteiramente fictícios, identificados por uma faixa permanente. O acesso permite consultar painel, pipeline, ministérios, repertórios, aulas, materiais e relatórios; o servidor bloqueia alterações, troca de senha, criação de usuários, permissões e acesso aos registros da igreja real. Arquivos reais também não são acessíveis pela conta de demonstração.

O ambiente de exemplo é preparado de forma idempotente no primeiro acesso. Não substitui nem altera a igreja já cadastrada. Contém dez pessoas fictícias, cinco ministérios, escalas e exemplos das funcionalidades especializadas. A conta de teste é destinada a ser compartilhada para avaliação, e não deve receber dados pessoais reais. Sugestões podem ser enviadas diretamente à pessoa que compartilhou o link; esta versão não envia mensagens nem coleta opiniões automaticamente.

A abertura da hospedagem deve ser feita pelo proprietário no controle de acesso do Site. O código não altera essa política automaticamente. O administrador real continua acessando com sua própria conta.

## Desenvolvimento local

Requisitos: Node.js 22.13 ou superior, npm e Git. O projeto usa o perfil portable do starter Sites.

```text
npm ci
npm run db:generate
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_light_swarm.sql
npm run dev
```

Execute `db:generate` somente quando alterar o esquema. Aplique cada migração local apenas uma vez. O banco local e o hospedado são separados. No ambiente local, a proteção de hospedagem é simulada apenas em loopback: acesse `/signin-with-chatgpt?return_to=/` antes de configurar a igreja. Essa simulação não é incluída na publicação.

O manifesto `.openai/hosting.json` declara o identificador do Site e a ligação `DB`. Migrações da produção são aplicadas pelo fluxo de publicação Sites. Não edite migrações que já foram aplicadas. Não inclua `.wrangler`, `.sites-runtime`, `.env` ou bancos locais no repositório ou em entregas.

## Verificação

```text
node node_modules/typescript/bin/tsc --noEmit
node scripts/test-church.mjs
npm run build
```

O teste de integração executa a API real com um adaptador D1 sobre SQLite em memória e aplica as migrações reais. Verifica cinco perfis, restrições entre ministérios, CRUD, persistência entre requisições, publicações, confirmação, frequência, ausência, atas, dados infantis, auditoria, duplicidades, validação, CSRF, troca e recuperação de senha. Os dados de teste não são enviados à produção.

Na entrega, foram concluídas 103 verificações automatizadas, verificação TypeScript, compilação e inspeção visual do painel em desktop e celular (390 px), com criação de integrante pelo formulário e persistência após recarregar. Isso não equivale a auditoria externa de segurança, validação jurídica de LGPD ou teste completo em todos os modelos de dispositivo. Defina procedimentos internos de consentimento, retenção e cópia de segurança antes de inserir dados sensíveis.

## Estrutura

- `app/church-app.tsx`: telas, navegação, formulários e portal.
- `app/church-panels.tsx`: atividades e gráficos ministeriais.
- `app/catalog.ts`: campos, rótulos e módulos.
- `app/api/[...path]/route.ts`: autenticação, autorização, validação e operações de dados.
- `db/schema.ts` e `drizzle/`: banco relacional e migrações.
- `scripts/test-church.mjs`: testes de integração sem dados de produção.
- `worker/`, `vite.config.ts`, `.openai/hosting.json`: execução e hospedagem.

## Limites conhecidos

O cadastro inicial é de uma igreja por instalação. Cada líder ou vice-líder recebe um ministério de gestão por perfil; integrantes podem pertencer a vários ministérios. Fotos utilizam a própria base de dados nesta versão. O mural de aniversários respeita o consentimento cadastrado pelo administrador. Os dados e notificações são atualizados ao abrir o sistema, quando a janela volta ao foco e a cada minuto durante a sessão, sem push móvel ou entrega externa. A exportação PDF depende do recurso de impressão do navegador.

## Expansão — ministérios especializados e pipeline

A expansão preserva os dados existentes e acrescenta a migração `0001_sparkling_komodo.sql`, com 12 tabelas novas e campos opcionais para missão, objetivos, responsabilidades e chegada da equipe. Não reaplique a migração inicial em uma igreja já cadastrada.

Em **Escalas**, a visualização padrão é **Pipeline**. Ela reúne todas as escalas que o perfil pode consultar. A visão **por ministério** mantém uma coluna para cada equipe; a visão **por andamento** agrupa em Rascunhos, Aguardando respostas, Equipe confirmada e Concluídas. A classificação de confirmação é calculada a partir das respostas reais, sem criar uma segunda escala ou duplicar eventos. Filtre por nome, ministério, publicação e período; usuários vinculados a integrantes também podem selecionar suas próprias escalas.

Cada cartão mostra data, horário, local, chegada (quando informada), equipe, confirmações, pendências, contagem de materiais e conclusão do checklist. Clique para abrir o painel detalhado. O quadro é uma visão de acompanhamento; a publicação e conclusão são alteradas pelos formulários e controles autorizados, sem arrastar cartões entre ministérios ou conceder acesso a outras equipes.

Para abrir um ambiente especializado, entre em **Ministérios** e clique no ministério:

- **Louvor:** biblioteca permanente de músicas, artista, tom e links de YouTube, Spotify, cifra e letra. No detalhe de uma escala, adicione músicas da biblioteca, defina tom, vocal e observações, e altere a ordem pelas setas. O histórico da música mostra as escalas em que foi usada.
- **Dança:** biblioteca de coreografias e apresentações ligadas à escala, com música, referências, vídeo, figurino, orientações, sequência e ensaio. Os ensaios informados nas apresentações também aparecem no calendário geral.
- **Mídia:** checklist personalizável por escala, dividido em Preparação, Operação e Encerramento. Cada tarefa tem responsável e registro de conclusão. Um integrante designado pode concluir sua própria tarefa em escala publicada; isso não lhe permite alterar a escala ou outras tarefas. Tutoriais e procedimentos são publicados na biblioteca de materiais.
- **Infantil:** turmas, professores e auxiliares vinculados, planejamento de aulas com tema, passagem bíblica, objetivo, professor, materiais, atividade e referências. Cadastros infantis, autorizações e permanências continuam restritos a administradores e gestores com permissão infantil explícita. Para retirada, cadastre antes uma autorização para a criança, registre a entrada na escala e selecione um responsável autorizado na saída. O horário e o usuário da entrada e retirada são registrados pelo servidor; uma segunda retirada é bloqueada.
- **Diaconato:** setores personalizados, distribuição dos integrantes já escalados por setor, horário de chegada e orientações. Checklists de preparação e encerramento acompanham o serviço. Recepção, acolhimento e outros setores são cadastrados pela igreja, sem preencher dados operacionais fictícios.

Todos os ambientes têm apresentação, missão e responsabilidades, equipe, escalas, calendário, eventos/ensaios, reuniões, comunicados, materiais, participação e histórico. Somente o administrador altera missão e responsabilidades. Lideranças continuam limitadas ao ministério definido no perfil. O integrante consulta apenas seus ministérios e conteúdos publicados.

### Materiais e arquivos

Cada ministério possui uma biblioteca por categoria. Crie o material como rascunho, informe um link HTTP/HTTPS ou abra seus detalhes para anexar um arquivo; depois publique. O vínculo com uma escala é opcional. Materiais vinculados aparecem no detalhe daquela escala. Os links abrem a plataforma de origem em nova aba.

Arquivos são armazenados em R2 privado pela ligação `BUCKET`, com metadados no banco e limite de 8 MB por arquivo. São aceitos PDF, imagens PNG/JPEG/WebP, textos, planilhas, documentos, apresentações e pequenos áudios/vídeos. Vídeos maiores podem ser publicados por link. A leitura do arquivo passa pela autenticação e pelas permissões do ministério; não existe endereço público direto para o objeto armazenado. O download usa anexo e proteção de tipo de conteúdo. A substituição remove o arquivo anterior após atualizar os metadados.

O sistema registra responsáveis de retirada que já possuam cadastro de integrante. O cadastro de responsável legal da matrícula não concede automaticamente autorização de retirada: cadastre essa autorização de maneira explícita. A autorização digital é um apoio ao procedimento local de conferência da identidade.

### Verificação da expansão

Foram concluídas **187 verificações automatizadas**, incluindo os testes anteriores e testes de módulos especializados, ordenação de repertório, arquivos em armazenamento R2 isolado, visibilidade de rascunhos, links inválidos, tarefas do próprio responsável, aulas, setores e retirada infantil autorizada. A base local de verificação é separada da produção; escalas identificadas como `[TESTE LOCAL]` não são publicadas no banco da igreja.


## FAMILIA IGREJA: comunidade única
O cadastro público cria somente contas Membro na igreja fixa church, com sessão individual e sem privilégios administrativos. Não existe criação de outra igreja no autocadastro. E-mails de registros anteriores não vinculam pessoas automaticamente: a administração deve conferir a identidade antes de reconciliar cadastros. Não há envio de verificação de e-mail configurado.

Em qualquer ministério, Materiais > Adicionar arquivo ou link cadastra o título, categoria, link opcional e visibilidade; os detalhes abrem em seguida para anexar PDF, documento, imagem, áudio ou vídeo de até 8 MB. Use um material por arquivo; um link pode acompanhar o anexo. Arquivos continuam protegidos por acesso e criptografia no servidor.
