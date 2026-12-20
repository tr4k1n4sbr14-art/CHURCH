import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
await build({entryPoints:['app/pwa-controls.tsx','app/notification-support.ts'],outdir:'.sites-runtime/notification-settings-test',bundle:true,format:'esm',platform:'node',packages:'external'});
const {PwaControls}=await import('../.sites-runtime/notification-settings-test/pwa-controls.js');
const {notificationAdvice}=await import('../.sites-runtime/notification-settings-test/notification-support.js');
for(const role of ['Membro','Integrante','Vice-líder','Líder','Pastor','Administrador']){
 const html=renderToStaticMarkup(createElement(PwaControls,{user:{id:'qa',role},account:true}));
 assert.ok(html.includes('Notificações neste aparelho'));assert.ok(html.includes('Ativar notificações'));assert.ok(html.includes('id="notifications-settings"'));
 const button=html.match(/<button[^>]*>Ativar notificações<\/button>/)?.[0];assert.ok(button);assert.ok(!button.includes('disabled'));
}
assert.equal(renderToStaticMarkup(createElement(PwaControls,{user:{id:'qa',demo:true},account:true})), '');
assert.ok(!renderToStaticMarkup(createElement(PwaControls,{})).includes('Ativar notificações'));
for(const supported of [true,false])assert.equal(notificationAdvice({ios:true,standalone:false,supported,permission:'default'}).kind,'install');
assert.equal(notificationAdvice({ios:true,standalone:true,supported:true,permission:'default'}).kind,'ready');
assert.equal(notificationAdvice({ios:false,standalone:false,supported:true,permission:'default'}).kind,'ready');
assert.equal(notificationAdvice({ios:false,standalone:true,supported:true,permission:'granted'}).kind,'ready');
assert.equal(notificationAdvice({ios:false,standalone:false,supported:false,permission:'default'}).kind,'unsupported');
assert.equal(notificationAdvice({ios:false,standalone:false,supported:true,permission:'denied'}).kind,'blocked');
console.log('PASSOU: botão visível e acionável na conta dos seis cargos, Android/navegador compatível, navegador interno sem push, iPhone fora/dentro do app e permissão bloqueada. Entrega física não foi testada.');
