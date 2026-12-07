# Integração fiscal — FAMILIA IGREJA

## Caminho do administrador
Administrativo > Configurações fiscais contém o cadastro do emitente e o certificado digital A1 (.pfx/.p12, até 512 KB). O envio exige a senha do arquivo e a senha atual da conta de Administrador/Pastor.

O sistema lê o titular, CNPJ, emissor, validade e impressão digital; confere a chave privada, tamanho RSA, validade e correspondência com o CNPJ cadastrado. O certificado é protegido em R2 pelo mesmo envelope de criptografia de arquivos do aplicativo. O cadastro público nunca recebe os dados do A1. O arquivo e a senha não têm endpoint de download, não entram em exportações e não são retornados ao navegador. As alterações ficam em auditoria sem senha ou chave privada.

Com o conector ativo, o cadastro consulta automaticamente o status do serviço SEFAZ-MT no ambiente selecionado. O retorno 107 informa o estado do serviço; não confirma credenciamento do emitente nem autorização de uma nota. A confiança da cadeia apresentada e as autorizações do emitente são verificadas pelo serviço oficial. A leitura local de um arquivo não é uma certificação de confiança ICP-Brasil.

## Emissão implementada
1. Complete os dados do emitente com a contabilidade, escolha NF-e ou NFC-e e mantenha inicialmente Homologação.
2. Cadastre o A1 da igreja. A3 em cartão/token não é suportado por este conector.
3. Prepare um XML NF-e/NFC-e completo, com itens e dados tributários conferidos. O rascunho simples de descrição/valor não contém todos os dados necessários para gerar uma nota.
4. Nos detalhes do rascunho, selecione o XML ainda não assinado para assinatura pelo A1 cadastrado; ou anexe um XML já assinado. Assinar não transmite.
5. A transmissão exige a confirmação ENVIAR, valida CNPJ, modelo, ambiente, data e valor e usa o Web Service oficial. Somente o retorno oficial compatível com a chave e protocolo marca Autorizada. O XML processado é arquivado como documento protegido. Não repita um envio de situação incerta sem conferência.

NFS-e de serviços exige integração nacional/municipal específica. O A1 não escolhe CFOP, NCM, CST/CSOSN, alíquotas, credenciamento ou o tipo de documento. A geração completa do XML fiscal a partir de itens e a emissão NFS-e não foram implementadas nesta entrega.

## Transporte
A hospedagem do aplicativo usa Workers, cujos certificados mTLS são vínculos de implantação; um arquivo carregado em um formulário não altera esses vínculos automaticamente. Por isso, a conexão dinâmica A1 utiliza a função Node.js api/fiscal-connector.js no mesmo projeto Vercel. Ela valida autenticação HMAC, prazo, nonce e tamanho, abre o A1 apenas em memória, assina XML e faz HTTPS com certificado cliente. Não há gravação local de PEM/PFX/senha. Os destinos de rede são limitados aos hosts e serviços SEFAZ-MT previstos no código; redirecionamentos não são seguidos. A validação TLS do servidor permanece habilitada.

Servidor do app: FISCAL_CONNECTOR_URL e FISCAL_CONNECTOR_SECRET. Vercel: FISCAL_CONNECTOR_SECRET. A chave HMAC deve ter no mínimo 64 caracteres e ser igual nos dois servidores, sempre em configuração secreta. CHURCH_GATEWAY_SECRET protege o proxy do aplicativo e é uma chave separada. Nenhuma dessas chaves usa prefixo público ou faz parte do Git.

Se uma cadeia de servidor oficial exigir uma AC adicional, FISCAL_SEFAZ_CA_PEM aceita uma cadeia conferida pela operação em configuração segura da Vercel. Não desative a validação TLS.

## Endereços oficiais consultados
- Portal NF-e: https://www.nfe.fazenda.gov.br/portal/WebServices.aspx
- Lista nacional de homologação: https://hom.nfe.fazenda.gov.br/PORTAL/WebServices.aspx/principal.aspx?AspxAutoDetectCookieSupport=1
- SEFAZ-MT NFC-e: https://www.sefaz.mt.gov.br/portal/nfce/?pg=cGdJbmZvcm1hY2Fv
- Requisitos mTLS de Workers: https://developers.cloudflare.com/workers/runtime-apis/bindings/mtls/

## Testes e ativação
Os testes usam A1 sintético e respostas isoladas. Não houve transmissão real de nota, uso de certificado da igreja ou comprovação de credenciamento. Depois do cadastro real, confira o resultado da consulta à SEFAZ e execute a homologação com a contabilidade antes de produzir documentos válidos.
