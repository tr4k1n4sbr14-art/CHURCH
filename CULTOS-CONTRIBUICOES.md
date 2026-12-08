# Cultos, contribuições e ações solidárias

## Cultos

O evento público de tipo **Culto** já cadastrado no calendário é a fonte única. Em **Cultos → Equipe de Mídia**, selecione esse evento, preencha os links, a capa, a mensagem e o pregador. **Destacar ao vivo** mantém um único destaque ativo; **Encerrar transmissão** remove o destaque. **Confirmar gravação e publicar** usa o link da gravação ou, se vazio, o mesmo link da transmissão. Encerrar sozinho não publica gravação.

O módulo Cultos consulta o destaque ao abrir, ao recuperar o foco e a cada minuto enquanto estiver visível. Cultos, Contribuir e Ações solidárias ficam como módulos independentes no grupo COMUNIDADE da barra lateral, sem faixa de atalhos no dashboard. Instalação e notificações são configuradas em Minha conta. O app abre a transmissão na plataforma indicada, sem incorporar rastreamento ou vídeo de terceiros. A agenda é exportada em ICS e o endereço abre o mapa. Cada conta mantém seus próprios cultos salvos.

## Contribuir

Administrador e Pastor cadastram tipo e chave Pix, nome bancário do recebedor, cidade e mensagem. Somente dados publicados ficam disponíveis aos demais perfis, sem necessidade de vínculo ministerial. Chave e nome bancário recebem criptografia no armazenamento.

O QR Code é estático, sem valor predefinido, gerado localmente a partir do BR Code. Referência: [Manual de Padrões para Iniciação do Pix, Banco Central](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf). Não há consulta ao DICT, validação de titularidade, integração bancária ou confirmação automática de recebimento. A pessoa deve conferir os dados no banco. O aplicativo apenas confirma a cópia da chave.

## Ações solidárias

Administrador e Pastor criam campanhas e necessidades por item/unidade/meta. Cada pessoa promete uma quantidade; a operação impede promessas acima do restante disponível. Quantidade prometida não conta como entrega. Somente Administrador e Pastor confirmam a entrega; a pessoa pode cancelar sua promessa ainda pendente. Os nomes dos doadores não aparecem para outros membros. Campanhas podem ser encerradas e reabertas sem apagar o histórico.

## Cargos e ministérios

Administrador e Pastor podem vincular qualquer usuário da mesma igreja, inclusive o próprio perfil. Se faltar cadastro pessoal, a vinculação cria esse cadastro sem copiar dados de outras pessoas por e-mail. O vínculo como voluntário converte Membro em Integrante. Perfis Administrador e Pastor são preservados. Somente Administrador/Pastor podem conceder Líder ou Vice-líder e definir seu ministério.

Em Integrantes, edite a pessoa para selecionar Ministério, Cargo no ministério e Função na equipe. Os vínculos existentes aparecem como seleções dentro do modal; outros ministérios são preservados. As alterações pessoais e ministeriais são salvas em uma única transação. Para associar uma conta existente, em Adicionar integrante escolha Selecionar usuário já cadastrado. Não há formulário de vinculação solto na página.

Líder (e Vice-líder com gestão autorizada) pode atribuir função de voluntário e adicionar usuários apenas ao ministério vinculado ao próprio perfil. Não pode conceder perfil de liderança nem alterar o vínculo de uma liderança. A seleção mostra apenas nomes e identificadores, sem expor e-mails, dados pessoais ou permissões.

Membro e Integrante não têm a área Integrantes, diretório de atribuição ou permissão para alterar cargos/vínculos. Integrantes da Mídia podem operar os links dos cultos, sem receber permissões administrativas por isso.

## Aniversários

O autocadastro exige nascimento válido. A publicação do aniversário é opcional e desmarcada inicialmente; o mural mostra somente dia e mês. Cada pessoa pode alterar nascimento e compartilhamento em **Minha conta → Meu aniversário**, sempre no próprio cadastro. A configuração global de privacidade da igreja continua sendo respeitada.

## Validação

Testes automatizados cobrem permissões, limite de ministério, nascimento inválido, consentimento, privacidade dos dados Pix não publicados, criptografia em repouso, estados da transmissão, salvos por conta e a separação entre promessa e entrega. Testes em banco real, leitura do QR Code em aplicativos bancários e navegação em celulares físicos ainda exigem validação com os dados oficiais da igreja.
