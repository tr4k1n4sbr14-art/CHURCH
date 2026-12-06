import {DEMO_CHURCH} from './demo';
import {brazilDate, } from './bible-plan';
export async function ensureAdminDemo(db:D1Database){
 const at=new Date().toISOString(),today=brazilDate(),future=new Date(Date.parse(today+'T12:00:00Z')+7*86400000).toISOString().slice(0,10),ops:D1PreparedStatement[]=[];
 const add=(kind:string,data:Record<string,any>)=>{const r={church_id:DEMO_CHURCH,...data,created_at:at,updated_at:at};ops.push(db.prepare(`INSERT OR IGNORE INTO admin_${kind} (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(()=>'?').join(',')})`).bind(...Object.values(r)));};
 add('accounts',{id:'demo-admin-account',name:'Conta de demonstração',type:'Conta corrente',opening_cents:1000000,opening_date:today.slice(0,4)+'-01-01'});
 add('campaigns',{id:'demo-admin-campaign',name:'Campanha fictícia de exemplo',target_cents:500000,description:'Dados inteiramente fictícios para avaliação do módulo.'});
 add('transactions',{id:'demo-admin-income',kind:'Entrada',posted_date:today,amount_cents:250000,account_id:'demo-admin-account',category:'Doação de exemplo',campaign_id:'demo-admin-campaign',description:'Entrada fictícia de demonstração',request_id:'demo-admin-income-request',created_by:'demo-visitor',checked:1});
 add('transactions',{id:'demo-admin-expense',kind:'Saída',posted_date:today,amount_cents:75000,account_id:'demo-admin-account',category:'Despesa de exemplo',description:'Pagamento fictício de demonstração',request_id:'demo-admin-expense-request',created_by:'demo-visitor'});
 add('payables',{id:'demo-admin-payable',title:'Conta de exemplo a vencer',supplier:'Fornecedor fictício',amount_cents:15000,due_date:future,category:'Despesa de exemplo'});
 add('budgets',{id:'demo-admin-budget',month:today.slice(0,7),category:'Despesa de exemplo',amount_cents:100000});
 add('purchases',{id:'demo-admin-purchase',title:'Equipamento de demonstração',quantity:1,justification:'Solicitação inteiramente fictícia para avaliação.',estimated_cents:80000,ministry_id:'demo-min-0',needed_date:future,created_by:'demo-visitor',status:'Em análise'});
 add('quotes',{id:'demo-admin-quote',purchase_id:'demo-admin-purchase',supplier:'Fornecedor de demonstração',amount_cents:78000,notes:'Proposta fictícia, sem contratação ou pagamento.'});
 add('assets',{id:'demo-admin-asset',name:'Projetor de exemplo',tag:'EXEMPLO-001',category:'Audiovisual',acquired_date:today,value_cents:80000,location:'Templo fictício',ministry_id:'demo-min-1',condition:'Em uso'});
 add('maintenance',{id:'demo-admin-maintenance',title:'Chamado de exemplo',description:'Simulação de problema para conhecer o acompanhamento.',location:'Templo fictício',asset_id:'demo-admin-asset',priority:'Alta',due_date:future,created_by:'demo-visitor',status:'Em avaliação'});
 await db.batch(ops);
}
