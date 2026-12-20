export function notificationAdvice({ios,standalone,supported,permission}:{ios:boolean;standalone:boolean;supported:boolean;permission:string}){
 if(ios&&!standalone)return {kind:'install',message:'No iPhone ou iPad, adicione o site à Tela de Início pelo menu Compartilhar. Depois abra o app pela logo e toque em Ativar notificações.'};
 if(!supported)return {kind:'unsupported',message:'Este navegador não oferece notificações push aqui. Abra o site diretamente no Safari, Chrome ou Edge atualizado; evite o navegador dentro de outros aplicativos.'};
 if(permission==='denied')return {kind:'blocked',message:'As notificações estão bloqueadas neste navegador. Abra as permissões do site ou os ajustes de notificações do aparelho, permita os avisos e volte para ativar.'};
 return {kind:'ready',message:'Receba avisos importantes neste aparelho. A autorização será pedida pelo navegador.'};
}
