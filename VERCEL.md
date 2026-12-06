# Publicação oficial na Vercel

## Correção do erro NEXT_NO_ROUTES_MANIFEST

O build original é Vinext/Cloudflare, não o build nativo Next.js. A Vercel não deve procurar `.next/routes-manifest.json` neste projeto. O `vercel.json` passa a selecionar Vite e um build separado da interface, reutilizando todos os componentes do sistema.

Importe a raiz do repositório CHURCH, sem escolher uma subpasta. As configurações presentes no código são:

| Campo | Valor |
| --- | --- |
| Framework | Vite |
| Comando de construção | `npm run build:vercel` |
| Diretório de saída | `dist-vercel` |
| Instalação | `npm ci` |
| Node.js | 24.x |

`npm run build` continua preparando o Worker da hospedagem atual. `npm run build:vercel` prepara a interface Vercel. Não troque o diretório de saída da Vercel por `.next` ou `dist`.

## Banco e arquivos preservados

A Vercel hospeda a interface e encaminha `/api/*` para o servidor oficial existente, usando uma regra de proxy da própria plataforma. D1, R2, criptografia e credenciais fiscais permanecem na hospedagem atual. Nenhum banco da igreja é copiado para o GitHub, e nenhum segredo de criptografia é colocado no JavaScript do navegador.

O mesmo `CHURCH_GATEWAY_SECRET` deve existir como segredo no backend e como variável protegida na Vercel, nos ambientes desejados. O roteador Vercel injeta esse valor no cabeçalho da chamada ao backend. Não use prefixo `VITE_` ou `NEXT_PUBLIC_`. A chave nunca deve entrar no arquivo `vercel.json` nem no código. Sem a conexão, requisições de escrita vindas de outro domínio são rejeitadas; a presença de uma página de login não comprova que a conexão foi concluída.

O backend aceita a origem diferente somente quando a chamada tem a chave correta e metadados de navegação da mesma origem. Chamadas entre sites continuam bloqueadas. Os cabeçalhos de identificação de visitante só são usados para os limites de tentativas quando a chave do gateway é válida. Respostas da API e sessões não são armazenadas no cache da Vercel. Cookies de sessão passam pelo proxy como cookies do endereço acessado.

Não há uma Function Vercel lendo e convertendo todos os arquivos: o encaminhamento é feito pelo roteador. A biblioteca e os documentos continuam usando as validações e os limites do backend. A verificação final em uma implantação real deve incluir login, gravação, leitura após recarregar, upload e download.

## Administrador oficial

Produção deve usar `DEMO_ENABLED=false`. Isso retira o botão de demonstração e encerra a leitura dos dados fictícios por sessões demonstrativas antigas. Não transforma um visitante em administrador e não desativa as permissões.

A ativação do proprietário usa `OWNER_ACTIVATION_EMAIL`, `OWNER_ACTIVATION_HASH` (SHA-256 de um código aleatório de 256 bits) e `OWNER_ACTIVATION_EXPIRES_AT`. Esses valores são configurados somente na hospedagem pelo proprietário. O código original é entregue diretamente ao proprietário, fora do repositório. Ele abre `/#ativar`, informa nome, e-mail autorizado, código e uma senha pessoal. A ativação cria ou recupera apenas o perfil desse e-mail na igreja oficial, revoga as sessões anteriores desse perfil e registra auditoria. O uso do código é consumido na mesma transação, com prazo de validade e proteção contra reutilização.

Não há senha padrão de administrador no código. O código de ativação não é a senha de login. Depois da ativação, entre com seu e-mail e a senha definida por você.

## Verificação

Execute `node scripts/test-church.mjs`, `node node_modules/typescript/bin/tsc --noEmit --incremental false`, `npm run build:vercel` e a compilação do Worker antes de publicar. Os testes usam somente dados e chaves fictícios. O acesso administrativo real depende da ativação pelo proprietário; a publicação na conta Vercel depende de autenticação e configuração da variável protegida.

Referências: [configuração Vercel](https://vercel.com/docs/project-configuration/vercel-json), [proxy para origens externas e segredo de origem](https://vercel.com/docs/routing/rewrites#restricting-your-origin-to-vercel-traffic).
