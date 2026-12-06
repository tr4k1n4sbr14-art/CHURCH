import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
const tables={availability:{member_id:'members',kind:'',start_at:'',end_at:''},preferences:{member_id:'members',max_month:1},feedback:{schedule_id:'schedules',member_id:'members',rating:1,message:''},run_items:{schedule_id:'schedules',title:'',duration:1,sort_order:1,notes:''},groups:{ministry_id:'ministries',name:'',type:'',description:'',meeting:'',location:''},group_members:{group_id:'experienceGroups',member_id:'members',status:''},prayers:{author_id:'profiles',title:'',content:'',visibility:'',status:''},registrations:{event_id:'events',member_id:'members',status:''}};
const unique={preferences:['member_id'],feedback:['schedule_id','member_id'],group_members:['group_id','member_id'],registrations:['event_id','member_id']};
let schema='\n// Community and volunteer workflows, scoped to the authenticated church.\n';
for(const [kind,fields] of Object.entries(tables)){
 const variable='experience'+kind.split('_').map(x=>x[0].toUpperCase()+x.slice(1)).join('');
 schema+=`export const ${variable} = sqliteTable('experience_${kind}', { id: id(), church_id: church(), `;
 schema+=Object.entries(fields).map(([key,type])=>`${key}: ${type===1?'integer':'text'}('${key}')${typeof type==='string'&&type?`.references(() => ${type}.id)`:''}${key==='ministry_id'?'':'.notNull()'}`).join(', ');
 schema+=`, ...times() }, t => [index('experience_${kind}_church').on(t.church_id)${unique[kind]?`, uniqueIndex('experience_${kind}_unique').on(t.church_id, ${unique[kind].map(k=>'t.'+k).join(', ')}).where(sql.raw("deleted_at IS NULL"))`:''}]);\n`;
}
appendFileSync('db/schema.ts',schema);
const route='app/api/[...path]/route.ts';let s=readFileSync(route,'utf8');
s="import {experienceApi} from '../../experience-api';\n"+s;
const mark="        if (action === 'boot' && request.method === 'GET')";
s=s.replace(mark,"        const experience = await experienceApi({path,request,body,p,all,one,stmt,db,fail,json,ownRow,readAccess,scope,manages,audit});\n        if (experience) return experience;\n"+mark);
s=s.replace("        if (/UNIQUE constraint/.test(error.message))","        if (/VOLUNTEER_CONFLICT/.test(error.message)) return json({error:'Conflito de horário: este integrante está indisponível ou já está escalado no período.'},409);\n        if (/UNIQUE constraint/.test(error.message))");
writeFileSync(route,s);
let test=readFileSync('scripts/test-church.mjs','utf8').replace("entryPoints:['app/api/[...path]/route.ts']","entryPoints:[new URL('../app/api/[...path]/route.ts',import.meta.url).pathname.replace(/^\\/(\\w:)/,'$1')]");writeFileSync('scripts/test-church.mjs',test);
