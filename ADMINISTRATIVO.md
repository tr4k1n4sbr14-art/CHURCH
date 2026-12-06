# Administrativo — Igreja Familia

Administrador e Pastor têm acesso completo ao Administrativo, conforme solicitado pelo proprietário. Os demais perfis recebem permissões individuais em Usuários e permissões: Tesouraria, Contabilidade, Compras, Aprovações, Patrimônio, Manutenção e Fiscal. Líderes acompanham solicitações do próprio ministério; integrantes e membros podem abrir chamados e acompanhar os próprios registros.

## Operações

- Tesouraria: caixa, bancos, entradas, contas a pagar com recorrência mensal, pagamentos parciais, estornos, transferências internas, conferência manual e conciliação por extrato CSV, campanhas e orçamento. Valores são armazenados em centavos. Despesas previstas não diminuem o saldo até o pagamento.
- Compras: solicitação, propostas, aprovação por faixa de valor, ajustes, recusa e recebimento. O recebimento cria a conta a pagar e pode cadastrar o bem durável no patrimônio.
- Contabilidade: documentos vinculados aos registros e à pasta mensal, pendências, fechamento, reabertura com justificativa, prestação de contas e exportação ZIP com CSV e documentos autorizados.
- Patrimônio: cadastro, documentos e fotos, localização, responsável, empréstimos, devoluções, inventário, movimentações e baixa preservando o histórico.
- Manutenção: chamados próprios, prioridade, responsável, prazo, pedido de compra para reparo, conclusão com custo, conta a pagar e histórico do bem. Preventivas recorrentes geram a próxima ocorrência após a conclusão.

O fechamento mensal registra responsável, pendências e fotografia financeira. Novos registros que afetariam períodos fechados são bloqueados. A reabertura exige justificativa. Correções de lançamentos são feitas por estorno, sem apagar o original. As operações preservam auditoria.

O extrato CSV aceita data, valor, descrição e referência. Valores negativos são débitos. Cada importação aceita até 80 linhas e valida tudo antes de gravar. Uma transferência exige a conferência das duas contas para ser considerada conciliada.

## Fiscal — Água Boa, Mato Grosso

O cadastro inicial usa Água Boa–MT, código IBGE 5100201, com CNPJ ainda não informado. Configure razão social, CNPJ, inscrições, endereço, regime tributário validado pelo contador, modelo, ambiente, série, numeração e referência segura do certificado. O formulário não aceita arquivos PFX, senhas ou CSC em texto aberto. Identificar um certificado no formulário não o conecta ao transporte oficial.

A emissão inicia **desabilitada**, em homologação. O adaptador NF-e/NFC-e só transmite **XML já assinado** quando existir o transporte autenticado `FISCAL_MTLS` provisionado e o cadastro estiver completo. Nenhum certificado real foi fornecido nesta atualização. O emitente precisa do certificado ICP-Brasil e do credenciamento aplicável. A autorização só é reconhecida pelo protocolo e pela chave correspondentes na resposta oficial. O XML autorizado é vinculado à pasta contábil. Falhas de transmissão impedem reenvio automático e exigem conferência no serviço oficial.

O módulo não gera a assinatura do XML nem o DANFE. A NFS-e depende da definição e configuração do emissor nacional ou municipal e não é transmitida pelo adaptador NF-e. Demonstração e testes não criam notas reais. Os retornos fiscais dos testes usam exclusivamente um transporte fictício em memória.

Fontes oficiais: [NF-e](https://www.nfe.fazenda.gov.br/portal/WebServices.aspx), [SEFAZ-MT](https://www.sefaz.mt.gov.br/portal/nfce/), [NFS-e](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual), [IBGE de Água Boa](https://www.ibge.gov.br/cidades-e-estados/mt/agua-boa.html).
