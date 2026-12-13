'use client';
import {useEffect,useId,useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {Search,X,Compass} from 'lucide-react';
import {searchNavigation,type NavigationTarget} from './navigation-access';

export function QuickNavigation({items,navigate,preload}:{items:NavigationTarget[];navigate:(target:NavigationTarget)=>void;preload:(page:string)=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const id=useId(),results=useMemo(()=>searchNavigation(items,query),[items,query]);
 useEffect(()=>{
  const keyboard=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.isComposing||event.altKey||event.key.toLowerCase()!=='k'||!(event.metaKey||event.ctrlKey))return;
   if(document.querySelector('[role=dialog],[role=alertdialog],dialog[open]'))return;
   event.preventDefault();setQuery('');setOpen(true);
  };
  window.addEventListener('keydown',keyboard);return()=>window.removeEventListener('keydown',keyboard);
 },[]);
 const close=()=>setOpen(false);
 const select=(target:NavigationTarget)=>{close();navigate(target);};
 return <><button className="quick-navigation-trigger" aria-label="Buscar módulo" aria-haspopup="dialog" onClick={()=>{setQuery('');setOpen(true);}}><Search size={17} aria-hidden="true"/><span>Buscar módulo</span><kbd>Ctrl K</kbd></button>{open&&createPortal(<div className="overlay quick-navigation-overlay app-layout" onClick={close}><section className="quick-navigation-modal" role="dialog" aria-modal="true" aria-labelledby={id} onClick={event=>event.stopPropagation()}><header><span className="quick-navigation-emblem"><Compass size={22} aria-hidden="true"/></span><div><h2 id={id}>Encontre seu espaço</h2><p>Acesse os módulos disponíveis para você.</p></div><button className="icon-btn" aria-label="Fechar busca de módulos" onClick={close}><X size={20}/></button></header><div className="quick-navigation-input"><Search size={19} aria-hidden="true"/><input aria-label="Pesquisar módulos" placeholder="Cultos, escalas, ministérios…" autoComplete="off" spellCheck={false} value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();document.getElementById(id+'-results')?.querySelector<HTMLButtonElement>('button')?.focus();}else if(event.key==='Enter'&&results.length){event.preventDefault();select(results[0]);}}}/></div><p className="quick-navigation-count" role="status">{results.length} {results.length===1?'destino disponível':'destinos disponíveis'}</p><div id={id+'-results'} className="quick-navigation-results">{results.length?<ul>{results.map((item,index)=><li key={item.id}><button onClick={()=>select(item)} onFocus={()=>preload(item.page)} onPointerEnter={()=>preload(item.page)} onKeyDown={event=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const buttons=event.currentTarget.closest('ul')?.querySelectorAll<HTMLButtonElement>('button');if(!buttons)return;const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next]?.focus();}}><span><b>{item.label}</b><small>{item.group}</small></span><span className="quick-navigation-open">Abrir</span></button></li>)}</ul>:<div className="quick-navigation-empty"><Search size={28} aria-hidden="true"/><h3>Nenhum módulo encontrado</h3><p>Tente outro nome, como “agenda” ou “Bíblia”.</p><button className="btn secondary small" onClick={()=>setQuery('')}>Limpar busca</button></div>}</div><footer>Digite para filtrar. Use ↑ ↓ para navegar e Enter para abrir.</footer></section></div>,document.body)}</>;
}
