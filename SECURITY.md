# Proteção de dados — IGREJA FAMILIA

## Armazenamento e acesso

O aplicativo foi feito para Cloudflare Workers/Sites, D1 e R2. O provedor oferece criptografia AES-256 em repouso e TLS em trânsito. Isso protege o armazenamento físico; não substitui a autorização de cada operação. O servidor continua validando igreja, perfil, ministério e titularidade. Devocionais são privados até para Administrador e Pastor. O ambiente demonstrativo é separado e não permite alterações.

Uma segunda camada AES-256-GCM protege os campos enumerados em `app/data-protection.ts`: telefone, foto e notas de integrantes; identificação e notas infantis; justificativas de ausência; decisões de atas; textos dos devocionais e pedidos de oração; alterações de auditoria; campos privados administrativos e configuração fiscal. Arquivos da biblioteca, documentos e XML fiscais recebem criptografia autenticada antes de entrar no R2. Cada gravação usa IV aleatório de 96 bits e etiqueta de autenticação de 128 bits. O contexto do campo ou da chave do arquivo é autenticado para impedir sua troca entre contextos.

Nomes e e-mails usados para identificação e busca, datas de aniversário usadas pelo mural consentido, IDs, vínculos, estados e valores usados nos cálculos permanecem consultáveis pelo banco, cobertos pela criptografia do provedor. Não se afirma que todos os campos SQL estejam cifrados pela aplicação. Valores são decifrados no servidor para usuários autorizados; isso não é criptografia de ponta a ponta. Relatórios baixados por usuários autorizados contêm os dados que eles solicitaram.

## Segredos de produção

Configure exclusivamente no cofre de segredos da hospedagem:

- `DATA_ENCRYPTION_KEYS`: JSON com `active` e `keys`. Cada entrada de `keys` deve conter uma chave aleatória de 32 bytes em Base64. O identificador ativo é gravado nos envelopes para permitir leitura com chaves anteriores.
- `AUTH_PEPPER`: segredo aleatório independente, com pelo menos 256 bits de entropia, usado no HMAC dos hashes de senha.

Nunca publique os valores no GitHub, no navegador, em `.openai/hosting.json`, em logs ou em arquivos distribuídos. Não remova nem substitua chaves antigas enquanto existirem dados protegidos por elas. A rotação de armazenamento adiciona uma nova chave ao conjunto, mantendo as anteriores para leitura. Trocar o pepper sem um procedimento de migração impede o login com os hashes anteriores. A recuperação de chaves não é derivada das senhas dos usuários.

Mantenha cópia de recuperação em um cofre controlado pelo proprietário antes de transferir hospedagem. Migrar somente o código para Vercel não transfere banco, arquivos ou segredos. A perda das chaves pode tornar os dados ilegíveis. Não reverta para uma versão antiga que desconheça os envelopes cifrados.

Nesta revisão foi preparada, fora do repositório, uma cópia `IGREJA-FAMILIA-recuperacao.dpapi`. Ela é protegida pelo DPAPI CurrentUser do Windows e exige o mesmo usuário Windows para recuperação. Não contém chaves em texto aberto e não é uma cópia portátil independente da conta Windows. Preserve esse usuário e mantenha a recuperação em local controlado. O utilitário `scripts/backup-secrets-windows.mjs` recebe dados por stdin oculto, sem segredos nos argumentos.

## Registros anteriores

A migração `0009_security_tasks.sql` registra o andamento. Ao receber chamadas à API, o Worker processa lotes limitados em segundo plano, sem alterar os horários de atualização dos registros. As atualizações comparam o valor antigo antes de escrever, preservando edições concorrentes. Leituras aceitam registros antigos durante a transição; novas gravações protegidas exigem a chave. `GET /api/auth/status` informa somente se a proteção está configurada e se a migração terminou, sem retornar segredos ou dados pessoais. Não considere a migração encerrada antes de o estado ser `completed`.

A migração alcança os campos previstos e os arquivos referenciados pelo aplicativo. Cópias anteriores e objetos órfãos não são retroativamente regravados. Backups antigos permanecem sujeitos à proteção e retenção do provedor. Uma futura rotina de exportação de segurança deve incluir banco, objetos e recuperação das chaves sob controle do proprietário.

## Autenticação e HTTP

Senhas novas usam PBKDF2-HMAC-SHA256 com salt individual, 100.000 iterações e HMAC com pepper externo ao banco. O limite de iterações foi mantido por compatibilidade com o Web Crypto dos Workers; não se afirma atingir o fator de 600.000 iterações recomendado pela OWASP para PBKDF2-SHA256 sem essa limitação. Hashes antigos são atualizados após login correto. A conta pública demonstrativa mantém seu verificador próprio e não dá acesso aos dados da igreja. Senhas nunca são reversivelmente cifradas.

Tokens de sessão e recuperação são aleatórios e somente seus hashes são armazenados. Cookies usam HttpOnly, SameSite=Strict e Secure em HTTPS. Troca ou recuperação de senha revoga sessões anteriores. Códigos de recuperação são de uso único, inclusive sob concorrência; um novo código invalida os anteriores. Há limites por conta e IP no login, por IP na recuperação e por usuário na troca de senha.

As rotas validam origem, tipo e tamanho do corpo durante a leitura, formato JSON e permissões no servidor. Consultas usam parâmetros vinculados e nomes de recursos permitidos. Mensagens internas de exceção não são registradas com conteúdo do formulário. Respostas incluem políticas de conteúdo, transporte e permissões. A CSP ainda admite scripts e estilos inline necessários ao framework; uma futura política com nonce deve ser validada com a renderização e a incorporação do Sites.

## Validação e limites

Execute `node scripts/test-church.mjs`, a verificação TypeScript, `npm audit` e a compilação. Os testes incluem adulteração de envelopes, contexto errado, chave ausente, rotação, arquivos, migração, isolamento, força bruta e concorrência na recuperação. Testes não usam dados reais nem enviam notas fiscais. Ausência de alertas no registro npm não equivale a ausência de vulnerabilidades.

Não foram implementados MFA, antivírus de anexos, monitoramento externo de incidentes ou teste de intrusão independente. O proprietário deve controlar acesso à hospedagem e ao GitHub, usar MFA nessas contas e definir retenção e recuperação. O código público pode ser inspecionado; segurança depende da separação de segredos e dos controles do servidor, não da ocultação do código.

Referências: [OWASP — armazenamento criptográfico](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html), [OWASP — senhas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [D1](https://developers.cloudflare.com/d1/reference/data-security/), [R2](https://developers.cloudflare.com/r2/reference/data-security/).
