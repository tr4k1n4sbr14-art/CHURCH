import {build} from 'esbuild';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import postcss from 'postcss';
import assert from 'node:assert/strict';
await build({entryPoints:['app/theme-controls.tsx','app/church-app.tsx','app/catalog.ts'],outdir:'.sites-runtime/appearance-tests',bundle:true,format:'esm',platform:'node',packages:'external'});
const {AppTheme}=await import('../.sites-runtime/appearance-tests/theme-controls.js');
const markup=renderToStaticMarkup(createElement(AppTheme,null,createElement('p',null,'QA')));
const script=markup.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1];assert.ok(script);
for(const [stored,systemDark,expected]of [['dark',false,'dark'],['light',true,'light'],[null,true,'dark'],[null,false,'light']]){
 const attributes={},style={};runInNewContext(script,{document:{documentElement:{setAttribute:(key,value)=>attributes[key]=value,style}},window:{matchMedia:()=>({matches:systemDark})},localStorage:{getItem:key=>{assert.equal(key,'familia-appearance');return stored;}}});
 assert.equal(attributes['data-theme'],expected);assert.equal(style.colorScheme,expected);
}
// In light mode every migrated color resolves to exactly its previous value.
let migrated=0;
const lightBaseline=JSON.parse(readFileSync('scripts/fixtures/appearance-light-colors.json','utf8'));
for(const file of readdirSync('app').filter(f=>f.endsWith('.css')&&f!=='appearance.css')){
 const current=readFileSync('app/'+file,'utf8');postcss.parse(current);
 if(!current.includes('var(--theme-')||!lightBaseline[file])continue;
 const restored=current.replace(/var\(--theme-[a-z-]+,(#[a-fA-F0-9]+)\)/g,(_,color)=>{migrated++;return color;}).replaceAll('\r\n','\n');
 assert.equal(createHash('sha256').update(restored).digest('hex'),lightBaseline[file],file+' must retain all original light colors');
}
const css=readFileSync('app/appearance.css','utf8'),root=postcss.parse(css),tokens={};
root.walkRules(rule=>{if(rule.parent.type==='root'&&rule.selector===':root[data-theme=dark]')rule.walkDecls(d=>tokens[d.prop]=d.value);});
function luminance(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const surface of ['--bg','--surface','--surface-soft'])for(const color of ['--ink','--muted','--theme-link'])assert.ok(contrast(tokens[color],tokens[surface])>=4.5,color+' on '+surface);
for(const name of ['warm','gold','success'])assert.ok(contrast(tokens['--theme-'+name+'-text'],tokens['--theme-'+name])>=4.5);
assert.ok(contrast('#ffffff','#087c9f')>=4.5);
const {FormModal}=await import('../.sites-runtime/appearance-tests/church-app.js'),{catalog}=await import('../.sites-runtime/appearance-tests/catalog.js');
const user={id:'qa',role:'Administrador',demo:false},data={user,ministries:[{id:'louvor',name:'Louvor'}],members:[{id:'qa-person',name:'Pessoa QA',status:'Ativo'}],ministry_members:[{member_id:'qa-person',ministry_id:'louvor'}],ministry_roles:[],events:[],schedule_assignments:[],schedules:[]};
const props={user,data,busy:false,close:()=>{},onSave:async()=>{},onPassword:async()=>{},onReload:async()=>data};
let form=renderToStaticMarkup(createElement(FormModal,{...props,modal:{resource:'schedules',defaults:{ministry_id:'louvor',start_at:'2030-01-01T22:00:00Z'}}}));
assert.match(form,/<details class="schedule-options">/);assert.ok(form.indexOf('Participantes da escala')<form.indexOf('Horários, local e orientações'));
for(const field of catalog.schedules.fields)assert.ok(form.includes(field.label),field.key+' must remain available');
assert.ok(form.includes('Salvar rascunho'));assert.ok(form.includes('Publicar escala'));assert.ok(form.includes('Pessoa QA'));
form=renderToStaticMarkup(createElement(FormModal,{...props,modal:{resource:'schedules',row:{id:'qa-schedule',title:'Encontro QA',ministry_id:'louvor',status:'Publicada',start_at:'2030-01-01T22:00:00Z',location:'Local QA'}}}));
assert.match(form,/<details class="schedule-options" open="">/);assert.ok(form.includes('Local QA'));
console.log('PASSOU: tema salvo e preferência do aparelho na inicialização, contraste AA escuro, '+migrated+' cores claras preservadas e formulário completo com opções expansíveis.');
