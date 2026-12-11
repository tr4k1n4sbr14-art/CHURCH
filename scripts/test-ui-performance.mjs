import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
await build({entryPoints:['app/schedule-index.ts'],outfile:'.sites-runtime/schedule-index-test.mjs',bundle:true,platform:'node',format:'esm'});
const {scheduleIndex}=await import('../.sites-runtime/schedule-index-test.mjs');
const data={user:{member_id:'own'},members:[{id:'own',name:'Pessoa fictícia'}],ministries:[{id:'m',name:'Louvor'}],schedule_assignments:[
 {id:'a',schedule_id:'s',member_id:'own',status:'Confirmado'},
 {id:'b',schedule_id:'s',member_id:'other',status:'Aguardando confirmação'},
 {id:'c',schedule_id:'s',member_id:'third',status:'Não poderá comparecer'},
 {id:'d',schedule_id:'s',member_id:'fourth',status:'Presente'},
 {id:'deleted',schedule_id:'s',member_id:'own',status:'Confirmado',deleted_at:'2030-01-01'}
],library_materials:[{schedule_id:'s'}],schedule_songs:[{schedule_id:'s'}],dance_presentations:[{schedule_id:'s',deleted_at:'2030-01-01'}],operational_checklists:[{schedule_id:'s',done:1}]};
const index=scheduleIndex(data);
assert.deepEqual(index.stats.get('s'),{total:4,confirmed:2,pending:1,unavailable:1});
assert.equal(index.teams.get('s').length,4);assert.equal(index.materials.get('s'),2);assert.equal(index.checklists.get('s').length,1);assert.ok(index.own.has('s'));assert.equal(index.members.get('own').name,'Pessoa fictícia');
assert.equal(scheduleIndex({...data,schedule_summary:[{schedule_id:'s',total:6,confirmed:3}]}).stats.get('s').total,6);
// Repeated card reads must not scan the input arrays again.
let visits=0;const assignments=Array.from({length:40000},(_,i)=>({get schedule_id(){visits++;return 's'+Math.floor(i/20);},member_id:'person'+i,status:'Aguardando confirmação'}));
const started=performance.now(),large=scheduleIndex({user:{member_id:'person0'},schedule_assignments:assignments});const elapsed=performance.now()-started,reads=visits;
for(let i=0;i<2000;i++){assert.equal(large.stats.get('s'+i).total,20);assert.equal(large.teams.get('s'+i).length,20);}
assert.equal(visits,reads);assert.ok(visits<=40000*4);
console.log(`PASSOU: índices, totais, histórico removido, equipe própria e leitura de 2.000 escalas / 40.000 participações (${elapsed.toFixed(1)} ms para indexar nesta máquina; não é medição de celular).`);
