# Melhorias de produto — FAMILIA IGREJA

Aplicação das recomendações da análise de 7 de dezembro de 2026. Recursos e dados anteriores são preservados por migrações adicionais.

## Acesso e vínculo
- Cadastro administrativo começa em Membro; Administrador/Pastor exigem confirmação explícita na interface. Modelos de permissões: Tesouraria, Contabilidade, Compras, Aprovações, Patrimônio e Manutenção. O servidor continua responsável por autorizar todas as operações.
- Minha conta permite solicitar conferência do vínculo sem expor a lista de pessoas. Administradores conferem identidade, escolhem o integrante e aprovam ou devolvem com justificativa. Retorno por notificação interna e auditoria.
- Não se vincula automaticamente por e-mail. Autocadastros duplicados e vazios são arquivados ao aprovar a consolidação. Se já tiverem participações, o sistema exige reconciliação administrativa antes da troca; não descarta nem mistura históricos silenciosamente.

## Uso diário
- Meu dia prioriza convites, escalas a preparar, vagas, impedimentos e decisões permitidas pelo cargo. A leitura permanece acessível em cartão compacto e pode ser expandida por pessoa.
- Agenda em lista com Hoje, Próximos, Mês e filtro pessoal; a grade mensal continua disponível. Navegação móvel: Início, Agenda, Escalas para quem serve, Comunidade e Perfil. Gestão acessível pelo perfil e áreas agrupadas na lateral.
- Quadro de escalas substitui o rótulo Pipeline. Contraste, tamanho de textos auxiliares, foco, atalho ao conteúdo, áreas de toque e redução de movimento foram melhorados.

## Cultos e ministérios
- Funções necessárias com quantidades e vagas por escala. Modelos salvos de evento reutilizam locais, horários relativos, funções e roteiro; não copiam pessoas nem confirmações. Novos cultos começam com escalas em rascunho.
- Preparação do culto reúne equipes, vagas, respostas e checklist. Equipes autorizadas consultam ordem compartilhada e repertório publicado com o tom da execução. Mudanças do repertório avisam a Mídia vinculada ao mesmo culto. Membros veem os dados públicos do encontro.
- Substituição é confirmada pela liderança, mantém o impedimento anterior, verifica conflito/indisponibilidade e envia novo convite somente aos envolvidos. O substituto ainda precisa confirmar.
- Mídia e Diaconato têm verificações rápidas de preparação. Dança distingue referência, vídeo final, formação e passagem. Recepção Infantil destaca presentes agora por culto e utiliza o fluxo restrito de conferência e retirada já existente. Diaconato pode converter ocorrência em chamado acompanhado pelo solicitante.

## Administração
- Totais de pendências abrem os registros correspondentes. Prazos e responsáveis são mostrados quando cadastrados.
- Detalhes relacionam solicitação, aprovação, conta a pagar, pagamento, comprovante e bem. Fichas de patrimônio abrem empréstimos e chamados. O recebimento de compra e criação de bem já existentes foram preservados.
- Fechamentos mantêm responsável e observações; resumo público de prestação de contas permanece separado dos documentos de trabalho.
- Configurações mostram o estado real das notificações e da emissão fiscal. Rascunhos não equivalem a autorização oficial.

## Verificação e limites do piloto
Testes automáticos usam dados fictícios em banco isolado, incluindo contas de membro, integrante, liderança e administração; validação de permissões, transações, arquivos, conflitos, substituição e compartilhamento. Renderização estática verifica as novas telas; compilação TypeScript e builds de Vercel e hospedagem oficial são obrigatórios.

Ainda é necessário executar o piloto presencial em Android e iPhone, com teclado aberto, fonte ampliada e conexão instável. Os testes automáticos não substituem essa validação visual em aparelhos reais. Métricas do primeiro mês ainda não foram medidas.

E-mail, WhatsApp e notificações externas requerem provedor. Emissão fiscal real exige cadastro do emitente, credenciamento, certificado e transporte oficial; esta atualização não simula essas conexões nem autorizações.

A fotografia da igreja foi copiada sem alteração de pixels; o escurecimento é apenas uma camada CSS para legibilidade.
