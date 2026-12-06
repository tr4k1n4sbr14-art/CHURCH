# IGREJA FAMILIA

Consulte [CHURCH-OS.md](CHURCH-OS.md) para primeiro acesso, perfis, testes e desenvolvimento local.

Consulte [SECURITY.md](SECURITY.md) para criptografia, segredos obrigatórios da hospedagem, migração dos registros e limites da proteção. Execute `node scripts/check-sensitive-files.mjs` antes de publicar o código.

Para Vercel, siga [VERCEL.md](VERCEL.md): framework Vite, comando `npm run build:vercel`, saída `dist-vercel`. A API, o banco e os arquivos são preservados na hospedagem atual; configure a conexão protegida antes de usar o login por outro domínio. O administrador oficial define sua própria senha com um código de ativação de uso único. Não use o login de demonstração para administrar dados reais.

Validação de 6 de dezembro de 2026: 1.019 verificações automatizadas da API passaram, além da verificação TypeScript e das compilações da interface Vercel e do Worker. A suíte inclui gestão ministerial, comunidade, Bíblia e devocionais, formação, Administrativo, proteção criptográfica, ativação do proprietário e gateway. A auditoria npm retornou zero vulnerabilidades conhecidas nas dependências instaladas. O login, a gravação e a leitura após recarregar foram conferidos no navegador usando dados e chaves exclusivamente locais, inclusive pela interface Vercel conectada ao backend em outra porta. Execute `node scripts/test-church.mjs` para reproduzir em banco e armazenamento isolados.

Os exemplos da demonstração renovam as datas ao entrar depois que o evento passou. A conta compartilhável continua somente para consulta e separada dos dados reais. Compras e manutenção salvam a alteração, a auditoria e os avisos internos em uma única transação. O progresso de uma aula não pode ser transferido para outra.

Consulte [ADMINISTRATIVO.md](ADMINISTRATIVO.md) para permissões e os limites da integração fiscal. A emissão real exige cadastro do emitente e transporte com certificado ainda não configurados; NFS-e, assinatura de XML e DANFE não estão implementados. Notificações funcionam dentro do sistema, sem entrega externa por WhatsApp, SMS, e-mail ou push móvel.
