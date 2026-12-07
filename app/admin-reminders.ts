import {adminRights} from './admin-model';
import {brazilDate} from './bible-plan';
export async function administrativeReminders(p:Record<string,any>,all:any,stmt:any,db:any){
 if(p.demo)return;
 const rights=adminRights(p),today=brazilDate(),until=new Date(Date.parse(today+'T12:00:00Z')+7*86400000).toISOString().slice(0,10),at=new Date().toISOString();
 const tasks=await all("SELECT id,title,due_date FROM admin_maintenance WHERE church_id=? AND deleted_at IS NULL AND status!='Concluído' AND repeat_months>0 AND due_date!='' AND due_date<=? AND (?=1 OR created_by=? OR responsible_id=?) ORDER BY due_date LIMIT 25",p.church_id,until,rights.maintenance?1:0,p.id,p.id);
 if(tasks.length)await db().batch(tasks.map((t:any)=>stmt('INSERT OR IGNORE INTO notifications (id,church_id,profile_id,title,content,created_at,updated_at,important) VALUES (?,?,?,?,?,?,?,1)','admin-preventive:'+p.id+':'+t.id+':'+t.due_date,p.church_id,p.id,'Manutenção preventiva próxima',t.title+' · previsão '+t.due_date+'. Acompanhe em Administrativo → Manutenção.',at,at)));
}
