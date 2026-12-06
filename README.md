# IGREJA FAMILIA

Consulte [CHURCH-OS.md](CHURCH-OS.md) para primeiro acesso, perfis, testes e desenvolvimento local.

Consulte [SECURITY.md](SECURITY.md) para criptografia, segredos obrigatórios da hospedagem, migração dos registros e limites da proteção. Execute `node scripts/check-sensitive-files.mjs` antes de publicar o código.

Validação de 6 de dezembro de 2026: 946 verificações automatizadas da API passaram, além da verificação TypeScript e da compilação de produção. A suíte inclui gestão ministerial, comunidade, Bíblia e devocionais, formação, Administrativo e proteção criptográfica. A auditoria npm retornou zero vulnerabilidades conhecidas nas dependências instaladas. O login, a gravação e a leitura após recarregar foram conferidos no navegador usando dados e chaves exclusivamente locais. Execute `node scripts/test-church.mjs` para reproduzir em banco e armazenamento isolados.

Os exemplos da demonstração renovam as datas ao entrar depois que o evento passou. A conta compartilhável continua somente para consulta e separada dos dados reais. Compras e manutenção salvam a alteração, a auditoria e os avisos internos em uma única transação. O progresso de uma aula não pode ser transferido para outra.

Consulte [ADMINISTRATIVO.md](ADMINISTRATIVO.md) para permissões e os limites da integração fiscal. A emissão real exige cadastro do emitente e transporte com certificado ainda não configurados; NFS-e, assinatura de XML e DANFE não estão implementados. Notificações funcionam dentro do sistema, sem entrega externa por WhatsApp, SMS, e-mail ou push móvel.
