import {build} from 'esbuild';
import assert from 'node:assert/strict';
await build({entryPoints:['app/navigation-access.ts','app/admin-navigation.tsx','app/ministry-navigation.tsx'],outdir:'.sites-runtime/navigation-ux',bundle:true,format:'esm',platform:'node',packages:'external'});
const {visibleNavigation,searchNavigation}=await import('../.sites-runtime/navigation-ux/navigation-access.js');
const {administrativeSections}=await import('../.sites-runtime/navigation-ux/admin-navigation.js');
const {ministrySections}=await import('../.sites-runtime/navigation-ux/ministry-navigation.js');
for(const role of ['Membro','Integrante','Líder','Vice-líder'])for(const page of ['profiles','audit','settings'])assert.equal(visibleNavigation(page,role),false);
for(const role of ['Administrador','Pastor']){assert.equal(visibleNavigation('profiles',role),true);assert.equal(administrativeSections({role}).length,8);}
for(const role of ['Membro','Integrante'])assert.deepEqual(administrativeSections({role}),[]);
assert.ok(administrativeSections({role:'Líder'}).some(([key])=>key==='purchases'));
assert.ok(!administrativeSections({role:'Líder'}).some(([key])=>['treasury','fiscal','settings'].includes(key)));
assert.ok(!ministrySections('Infantil','Líder',false).some(([key])=>key==='children_enrollments'));
assert.ok(ministrySections('Infantil','Líder',true).some(([key])=>key==='children_enrollments'));
assert.ok(!ministrySections('Louvor','Integrante',false).some(([key])=>key==='history'));
const items=[{id:'calendar',page:'calendar',label:'Calendário',group:'Organização'},{id:'materials',page:'ministry_workspace',section:'library_materials',label:'Materiais',group:'Mídia'},{id:'giving',page:'giving',label:'Contribuir',group:'Comunidade'},{id:'bible',page:'bible',label:'Bíblia diária',group:'Comunidade'}];
for(const [query,id]of [['agenda','calendar'],['midia materiais','materials'],['pix','giving'],['dizimos','giving'],['devocional','bible'],['BÍBLIA','bible']])assert.deepEqual(searchNavigation(items,query).map(x=>x.id),[id]);
assert.deepEqual(searchNavigation(items,'inexistente'),[]);
console.log('PASSOU: atalhos com as permissões do menu, acesso pastoral, restrição infantil e busca sem acentos por agenda, Pix e devocional.');
