import {appendFileSync} from 'node:fs';
const definitions={
 accounts:{name:'t',type:'t',opening_cents:'n',opening_date:'t'},
 campaigns:{name:'t',target_cents:'n',description:'t',end_date:'t'},
 purchases:{title:'t',quantity:'n',justification:'t',estimated_cents:'n',ministry_id:'ministries',needed_date:'t',maintenance_id:'t',created_by:'profiles',status:'t',approved_cents:'n',decision_reason:'t',selected_quote_id:'t',received_by:'t',received_date:'t'},
 quotes:{purchase_id:'adminPurchases',supplier:'t',amount_cents:'n',notes:'t'},
 approval_rules:{max_cents:'n',approver_id:'profiles'},
 payables:{title:'t',supplier:'t',amount_cents:'n',due_date:'t',category:'t',ministry_id:'t',campaign_id:'t',purchase_id:'t',maintenance_id:'t',recurrence_id:'t'},
 transactions:{kind:'t',posted_date:'t',amount_cents:'n',account_id:'adminAccounts',to_account_id:'t',category:'t',ministry_id:'t',campaign_id:'t',party:'t',method:'t',description:'t',payable_id:'t',reverses_id:'t',request_id:'t',checked:'n',created_by:'profiles'},
 budgets:{month:'t',category:'t',ministry_id:'t',amount_cents:'n'},
 assets:{name:'t',tag:'t',category:'t',brand:'t',model:'t',serial:'t',acquired_date:'t',value_cents:'n',warranty_until:'t',location:'t',ministry_id:'t',responsible_id:'t',condition:'t',notes:'t',purchase_id:'t',retired_date:'t',retired_reason:'t',retired_by:'t'},
 loans:{asset_id:'adminAssets',borrower_id:'profiles',purpose:'t',expected_date:'t',returned_date:'t',returned_by:'t',created_by:'profiles'},
 movements:{asset_id:'adminAssets',kind:'t',details:'t',created_by:'profiles'},
 maintenance:{title:'t',description:'t',location:'t',asset_id:'t',priority:'t',responsible_id:'t',due_date:'t',repeat_months:'n',created_by:'profiles',status:'t',resolution:'t',cost_cents:'n',completed_date:'t',completed_by:'t'},
 documents:{name:'t',month:'t',category:'t',target_type:'t',target_id:'t',file_key:'t',mime:'t',size:'n',checksum:'t',expires_date:'t',created_by:'profiles'},
 closings:{month:'t',status:'t',closed_at:'t',closed_by:'t',notes:'t',snapshot:'t',reopened_reason:'t'},
 statements:{account_id:'adminAccounts',posted_date:'t',direction:'t',amount_cents:'n',description:'t',external_id:'t',transaction_id:'t'},
 fiscal_settings:{settings:'t'},
 fiscal_drafts:{model:'t',title:'t',issued_date:'t',recipient_name:'t',recipient_document:'t',amount_cents:'n',description:'t',status:'t',environment:'t',protocol:'t',access_key:'t',response_message:'t',xml_key:'t',response_key:'t',created_by:'profiles'}
};
const name=k=>'admin'+k.split('_').map(x=>x[0].toUpperCase()+x.slice(1)).join('');
const uniques={transactions:[['request_id',"request_id!='' AND deleted_at IS NULL"],['reverses_id',"reverses_id!='' AND deleted_at IS NULL"]],assets:[['tag','deleted_at IS NULL']],loans:[['asset_id',"returned_date='' AND deleted_at IS NULL"]],closings:[['month','deleted_at IS NULL']],fiscal_settings:[['church_id','deleted_at IS NULL']]};
let out='\n// Church administration: all records are tenant scoped and retained for audit.\n';
for(const [key,fields]of Object.entries(definitions)){out+=`export const ${name(key)} = sqliteTable('admin_${key}', {id:id(),church_id:church(),`+Object.entries(fields).map(([field,type])=>`${field}:${type==='n'?'integer':'text'}('${field}').notNull()${['t','n'].includes(type)?`.default(${type==='n'?0:"''"})`:`.references(()=>${type}.id)`}`).join(',')+`,...times()},t=>[index('admin_${key}_church').on(t.church_id)`;for(const [field,where]of uniques[key]||[])out+=`,uniqueIndex('admin_${key}_${field}_unique').on(t.church_id,t.${field}).where(sql.raw(${JSON.stringify(where)}))`;out+=']);\n';}
appendFileSync('db/schema.ts',out);
