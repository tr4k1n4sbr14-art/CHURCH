import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
await build({entryPoints:['app/dashboard-intro.tsx'],outfile:'.sites-runtime/redesign-test.mjs',bundle:true,platform:'node',format:'esm',packages:'external'});
const {DashboardIntro}=await import('../.sites-runtime/redesign-test.mjs'),noop=()=>{};
const render=manage=>renderToStaticMarkup(createElement(DashboardIntro,{user:{name:'Pessoa fictícia',role:manage?'Administrador':'Membro'},manage,go:noop,create:noop}));
const admin=render(true),member=render(false);
assert.ok(admin.includes('Nova escala'));assert.ok(!member.includes('Nova escala'));assert.ok(member.includes('Bíblia de hoje'));assert.ok(admin.includes('Minha agenda'));assert.ok(member.includes('Minha agenda'));assert.equal((admin.match(/<h1/g)||[]).length,1);
const malicious=renderToStaticMarkup(createElement(DashboardIntro,{user:{name:'<script>alert(1)</script>'},manage:false,go:noop,create:noop}));assert.ok(!malicious.includes('<script>'));assert.ok(malicious.includes('&lt;script&gt;'));
const css=readFileSync('app/redesign.css','utf8'),token=name=>css.match(new RegExp('--'+name+':(#[a-fA-F0-9]{6})'))?.[1];
function luminance(hex){const values=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return values.reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
assert.ok(contrast(token('ink'),'#ffffff')>=4.5);assert.ok(contrast(token('muted'),'#ffffff')>=4.5);assert.ok(contrast('#ffffff',token('green'))>=4.5);assert.ok(contrast(token('ink'),token('bg'))>=4.5);
console.log('PASSOU: apresentação por acesso, ações do membro, escape de texto e contraste AA dos tokens de texto e botão principal.');
