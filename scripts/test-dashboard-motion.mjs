import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
await build({entryPoints:['app/dashboard-worship.tsx'],outfile:'.sites-runtime/dashboard-worship-test.mjs',bundle:true,format:'esm',platform:'node',packages:'external'});
const {todayWorship,WorshipToday}=await import('../.sites-runtime/dashboard-worship-test.mjs');
const events=[{id:'domingo',type:'Culto',title:'DOMINGO DE ADORAÇÃO',start_at:'2026-12-27T23:00:00Z'},{id:'quarta',type:'Culto',title:'QUARTA PROFÉTICA',start_at:'2026-12-23T23:30:00Z',location:'Endereço da igreja'},{id:'interno',type:'Culto',ministry_id:'louvor',start_at:'2026-12-23T22:00:00Z'},{id:'removido',type:'Culto',deleted_at:'2026-12-01',start_at:'2026-12-23T22:00:00Z'},{id:'ensaio',type:'Ensaio',start_at:'2026-12-23T22:00:00Z'},{id:'invalido',type:'Culto',start_at:'invalid'}];
const ids=iso=>todayWorship(events,new Date(iso)).map(event=>event.id);
assert.deepEqual(ids('2026-12-23T16:00:00Z'),['quarta']);
assert.deepEqual(ids('2026-12-24T02:00:00Z'),['quarta']);
assert.deepEqual(ids('2026-12-24T04:01:00Z'),[]);
assert.deepEqual(ids('2026-12-23T02:00:00Z'),[]);
assert.deepEqual(ids('2026-12-27T15:00:00Z'),['domingo']);
const props={events,go:()=>{},now:new Date('2026-12-23T16:00:00Z')},markup=renderToStaticMarkup(createElement(WorshipToday,props));
assert.ok(markup.includes('Hoje é dia de culto'));assert.ok(markup.includes('QUARTA PROFÉTICA'));assert.ok(markup.includes('19:30'));assert.ok(markup.includes('Endereço da igreja'));assert.ok(markup.includes('Ver cultos'));assert.ok(!markup.includes('DOMINGO DE ADORAÇÃO'));assert.ok(!markup.includes('Ao vivo'));
assert.equal(renderToStaticMarkup(createElement(WorshipToday,{...props,events:[]})),'');
const sameDay=[...events,{id:'cedo',type:'Culto',title:'Encontro da manhã',start_at:'2026-12-23T12:00:00Z'}],before=JSON.stringify(sameDay);
assert.deepEqual(todayWorship(sameDay,props.now).map(event=>event.id),['cedo','quarta']);assert.equal(JSON.stringify(sameDay),before);
// Unit-test the real button's accessible state and click handlers after hydration.
await build({entryPoints:['app/theme-controls.tsx'],outfile:'.sites-runtime/theme-motion-test.mjs',bundle:true,format:'esm',platform:'node',packages:'external',plugins:[{name:'theme-fixture',setup(b){b.onResolve({filter:/^(react|next-themes)$/},args=>args.importer.endsWith('theme-controls.tsx')?{path:args.path,namespace:'fixture'}:undefined);b.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:args.path==='react'?'export const useState=()=>[true,()=>{}];export const useEffect=()=>{};':'export const ThemeProvider=({children})=>children;export const useTheme=()=>globalThis.__themeFixture;'}));}}]});
const {ThemeToggle}=await import('../.sites-runtime/theme-motion-test.mjs');
for(const [current,target,label]of [['light','dark','Ativar modo escuro'],['dark','light','Ativar modo claro']]){
 let chosen;globalThis.__themeFixture={resolvedTheme:current,setTheme:value=>{chosen=value;}};
 const button=ThemeToggle({});assert.equal(button.props['aria-label'],label);assert.equal(button.props['aria-pressed'],current==='dark');assert.equal(button.props.disabled,false);button.props.onClick();assert.equal(chosen,target);
 const html=renderToStaticMarkup(button);assert.ok(html.includes('theme-toggle-sun'));assert.ok(html.includes('theme-toggle-moon'));
}
delete globalThis.__themeFixture;
assert.ok(!readFileSync('app/theme-controls.tsx','utf8').includes('disableTransitionOnChange'));
console.log('PASSOU: destaque real de quarta e domingo, virada do dia em Água Boa, exclusão de eventos internos/removidos, múltiplos cultos e troca clara/escura acessível nos dois sentidos.');
