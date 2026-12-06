import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const files=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{encoding:'utf8'}).split('\0').filter(Boolean);
const denied=/(?:^|\/)(?:\.env(?!\.example$)[^/]*|\.dev\.vars[^/]*|[^/]+\.(?:pfx|p12|pem|key|keystore|sqlite3?|db|bak))$/i;
const signatures=[/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,/\bgh[pousr]_[A-Za-z0-9]{36,}\b/,/\bgithub_pat_[A-Za-z0-9_]{60,}\b/,/\bAKIA[A-Z0-9]{16}\b/,/\bsk-proj-[A-Za-z0-9_-]{70,}\b/];
const failures=[];
for(const file of new Set(files)){
 if(denied.test(file)){failures.push(file+': formato reservado para segredo ou dados locais');continue;}
 let bytes;try{bytes=readFileSync(file);}catch{continue;}
 if(bytes.includes(0))continue;
 if(signatures.some(pattern=>pattern.test(bytes.toString('utf8'))))failures.push(file+': possível credencial; revise antes de publicar');
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log('Nenhum arquivo sensível ou padrão de credencial conhecido encontrado nos arquivos publicáveis.');
