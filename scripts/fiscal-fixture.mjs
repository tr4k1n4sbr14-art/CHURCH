import forge from 'node-forge';
export function fiscalFixture({expired=false,cnpj='11222333000181'}={}){
 const keys=forge.pki.rsa.generateKeyPair({bits:2048,workers:0}),cert=forge.pki.createCertificate();cert.publicKey=keys.publicKey;cert.serialNumber='01';cert.validity.notBefore=new Date(Date.now()-86400000);cert.validity.notAfter=new Date(Date.now()+(expired?-1000:86400000));if(expired)cert.validity.notBefore=new Date(Date.now()-172800000);
 const attrs=[{name:'commonName',value:'CERTIFICADO SINTETICO DE TESTE:'+cnpj},{name:'countryName',value:'BR'}];cert.setSubject(attrs);cert.setIssuer(attrs);cert.setExtensions([{name:'basicConstraints',cA:false},{name:'keyUsage',digitalSignature:true,keyEncipherment:true},{name:'extKeyUsage',clientAuth:true}]);cert.sign(keys.privateKey,forge.md.sha256.create());
 const password='A1-sintetico-somente-testes!',asn1=forge.pkcs12.toPkcs12Asn1(keys.privateKey,[cert],password,{algorithm:'aes256'}),pfx_base64=forge.util.encode64(forge.asn1.toDer(asn1).getBytes());
 return {pfx_base64,password,expected_cnpj:cnpj};
}
export function unsignedFixture(){return '<?xml version="1.0" encoding="UTF-8"?><NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe Id="NFe51261211222333000181550010000000011000000010" versao="4.00"><ide><cUF>51</cUF><mod>55</mod><tpAmb>2</tpAmb><dhEmi>2026-12-07T10:00:00-03:00</dhEmi></ide><emit><CNPJ>11222333000181</CNPJ></emit><total><ICMSTot><vNF>100.00</vNF></ICMSTot></total></infNFe></NFe>';}
