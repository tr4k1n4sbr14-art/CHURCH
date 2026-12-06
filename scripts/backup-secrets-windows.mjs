// Receives secrets only over hidden stdin, never arguments or plaintext files.
// DPAPI CurrentUser binds recovery to the Windows account creating this backup.
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
if(process.platform!=='win32'||!process.stdin.isTTY)throw Error('Use um terminal Windows com entrada oculta.');
const destination=resolve(process.argv[2]||'');if(!destination.endsWith('.dpapi'))throw Error('Informe o arquivo de recuperação .dpapi.');
process.stdin.setRawMode(true);process.stdin.setEncoding('utf8');process.stdin.resume();
console.log('Ready for recovery JSON on stdin (input is hidden).');
let input='';
process.stdin.on('data',chunk=>{
 if(chunk.includes('\u0003'))process.exit(130);
 input+=chunk;if(!/[\r\n]/.test(input))return;
 process.stdin.pause();process.stdin.setRawMode(false);
 try{
  const value=JSON.parse(input.trim());if(!value.DATA_ENCRYPTION_KEYS||!value.AUTH_PEPPER)throw Error('Conteúdo inválido.');
  const command="Add-Type -AssemblyName System.Security; $data=[Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd()); $result=[Security.Cryptography.ProtectedData]::Protect($data,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Array]::Clear($data,0,$data.Length); [Console]::Out.Write([Convert]::ToBase64String($result))";
  const result=spawnSync(process.env.SystemRoot+'\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{input:JSON.stringify(value),encoding:'utf8',windowsHide:true});
  if(result.status!==0||!result.stdout.trim())throw Error('Não foi possível proteger a recuperação.');
  writeFileSync(destination,Buffer.from(result.stdout.trim(),'base64'),{flag:'wx'});input='';
  console.log(JSON.stringify({backup:destination,protection:'Windows DPAPI CurrentUser'}));process.exit(0);
 }catch{console.error('Falha ao criar a recuperação protegida. Nenhum segredo foi exibido.');process.exit(1);}
});
