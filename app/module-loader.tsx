'use client';
import {Component,lazy,Suspense,type ComponentType,type ReactNode} from 'react';

function ModulePlaceholder(){return <section className="module-placeholder" role="status" aria-live="polite" aria-label="Carregando módulo"><span className="eyebrow">FAMILIA IGREJA</span><div className="skeleton skeleton-title"/><p>Preparando este espaço…</p><div className="skeleton-grid" aria-hidden="true"><div className="skeleton"/><div className="skeleton"/></div></section>;}
class ModuleBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<section className="module-placeholder" role="alert"><h2>Não foi possível abrir este módulo</h2><p>Confira sua conexão e tente novamente. A navegação do sistema continua disponível.</p><button className="btn secondary" onClick={()=>{if(window.dispatchEvent(new Event('igreja-before-navigation',{cancelable:true})))window.location.reload();}}>Tentar novamente</button></section>:this.props.children;}
}
// The app shell, navigation and forms remain mounted while a module downloads.
export function deferredModule(load:()=>Promise<{default:ComponentType<any>}>){
 let pending:ReturnType<typeof load>|undefined;
 const start=()=>pending??=load();
 const Panel=lazy(start);
 function DeferredPanel(props:Record<string,any>){return <ModuleBoundary><Suspense fallback={<ModulePlaceholder/>}><Panel {...props}/></Suspense></ModuleBoundary>;}
 return Object.assign(DeferredPanel,{preload:()=>{void start().catch(()=>{pending=undefined;});}});
}
