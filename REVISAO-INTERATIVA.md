# Revisão interativa — FAMILIA IGREJA

Data: 8 de dezembro de 2026.

## Ambiente e alcance

Testes em navegador com API e banco SQLite locais em memória, contas fictícias e arquivos de teste. Nenhum dado de produção foi alterado. Foram registradas mais de 400 verificações de telas, com navegação, mensagens de erro e largura do conteúdo. Abrir uma tela não equivale a testar todos os seus botões.

Desktop: 1440 × 1000. Celular: viewport de 390 × 844; não foi um aparelho Android/iOS físico.

| Cargo | Navegação desktop e celular | Permissões observadas |
| --- | --- | --- |
| Administrador | Categorias gerais e administrativas | Gestão global disponível |
| Pastor | Categorias gerais e administrativas | Gestão global; histórico corrigido e retestado |
| Líder | Categorias autorizadas | Ministério Louvor; sem Tesouraria ou gestão de perfis |
| Vice-líder | Categorias autorizadas | Conta com gestão autorizada; limitada ao Louvor |
| Integrante | Categorias autorizadas | Sem Integrantes, administração ou atribuição de cargos |
| Membro | Comunidade e agenda | Sem Integrantes, ministérios operacionais ou administração |

Seções especializadas: os cinco ministérios foram percorridos no desktop como Administrador e no celular como Pastor. Louvor e Mídia foram percorridos no desktop como Integrante, e Louvor foi retestado no celular como Integrante. Isso não representa todas as combinações possíveis de cargo, ministério e ação.

## Operações exercitadas pela interface

- Criar escala, selecionar dois participantes e funções, publicar; publicar um rascunho existente.
- Confirmar participação como Integrante; solicitar ausência no celular; aprovar como Líder.
- Editar função pelo cadastro do integrante com escopo de liderança; adicionar um segundo ministério como Administrador e preservar o anterior.
- Criar música, coreografia, apresentação, setor e equipe de diaconato e checklists.
- Criar turma, professor, aula, criança e responsável autorizado; registrar entrada e saída infantil.
- Copiar chave Pix fictícia e conferir o QR Code exibido. Sem pagamento bancário.
- Criar promessa solidária como Membro e confirmar entrega como Pastor.
- Inscrever-se no curso de batismo; publicar aula; marcar leitura e verificar progresso.
- Abrir capítulo bíblico; salvar anotação privada e verificar que outra conta não a recebe; retirar autorização de aniversário e conferir mural.
- Iniciar e encerrar destaque de transmissão, publicar gravação, salvar para depois, filtrar salvos e baixar agenda ICS.
- Registrar conta de caixa, despesa e baixa fictícias; conferir saldo de 1000 para 900 e obrigação de 100 para zero. Nenhuma transação bancária.
- Consultar e exportar histórico como Pastor.
- Criar e publicar material e anexar arquivo TXT fictício: anexo e mensagem de sucesso visíveis. Após interrupção inicial da ferramenta, reteste do download concluído: qa-material (1).txt.

## Problemas corrigidos e retestes

| Problema | Correção | Evidência |
| --- | --- | --- |
| Eventos, reuniões e perfis alargavam a página no celular | Conter cabeçalhos ocultos na área rolável da tabela | Três telas retestadas sem overflow da página |
| Pastor não recebia o histórico | Consulta autorizada para leitura global, restrita à mesma igreja | Histórico preenchido e CSV baixado |
| Editar dados da gravação retirava-a dos cultos anteriores | Preservar estado da transmissão ao salvar metadados | Gravação permaneceu publicada após edição |
| Checklist oferecia responsáveis de outro ministério | Aplicar o filtro ministerial ao seletor | Cadastro com responsável do ministério concluído; regressões de API passaram |
| Códigos internos em vez de ministério e função | Resolver referências nas tabelas especializadas | Equipe e funções exibiram nomes no reteste |
| Voluntário via equipe sem nomes | Retornar somente id e nome da equipe dos seus ministérios | Nomes visíveis; testes garantem ausência de contatos e pessoas de outro ministério |
| Campos obrigatórios administrativos pouco claros | Marcação visual e rótulos acessíveis | Typecheck aprovado |

## Verificações automatizadas

Suite principal: 1541 verificações aprovadas, incluindo autorização, isolamento, operações e regressões. TypeScript aprovado. Os testes automatizados complementam a revisão interativa; não substituem testes físicos nem homologação externa.

## Pendências explícitas

- Usuário informou que ainda configurará os dados oficiais. WhatsApp Business, recebimento Pix bancário e emissão fiscal SEFAZ não foram homologados com a igreja.
- Instalação e notificações em Android/iOS físicos não foram verificadas nesta rodada.
- Não houve teste manual de cada combinação de ação, cargo e módulo, nem de todos os formatos/tamanhos de anexos, recuperação de senha, dispositivos, navegadores ou falhas de rede.
- A revisão não comprova ausência de todos os defeitos. Novas falhas devem ser reproduzidas e corrigidas com reteste.
