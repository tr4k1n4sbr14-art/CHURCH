'use client';
import {useEffect} from 'react';

// One focus owner for the top custom dialog, including nested edit/confirm layers.
export function DialogFocusManager(){
 useEffect(()=>{
  let active:HTMLElement|null=null,frame=0;
  const previous=new WeakMap<HTMLElement,HTMLElement|null>();
  const visible=(element:HTMLElement)=>element.getClientRects().length>0;
  const controls=(dialog:HTMLElement)=>Array.from(dialog.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(visible);
  const focus=(element:HTMLElement)=>element.focus({preventScroll:true});
  const scan=()=>{
   if(document.querySelector('dialog[open]'))return;
   const candidates=Array.from(document.querySelectorAll<HTMLElement>('[role=dialog][aria-modal=true],[role=alertdialog][aria-modal=true]')).filter(visible).map((element,order)=>({element,order,layer:Number(getComputedStyle(element.closest('.overlay')||element).zIndex)||0}));
   candidates.sort((a,b)=>a.layer-b.layer||a.order-b.order);
   const next=candidates.at(-1)?.element||null;if(next===active)return;
   const restore=active?previous.get(active):null;
   if(next&&!previous.has(next))previous.set(next,document.activeElement instanceof HTMLElement?document.activeElement:null);
   active=next;
   if(restore?.isConnected&&(!next||next.contains(restore))){focus(restore);return;}
   if(next&&!next.contains(document.activeElement)){
    const first=next.querySelector<HTMLElement>('[autofocus],input:not([disabled]):not([type=hidden]),textarea:not([disabled]),select:not([disabled])')||controls(next)[0];
    if(first&&visible(first))focus(first);else{next.tabIndex=-1;focus(next);}
   }else if(!next&&restore&&!restore.isConnected){const main=document.getElementById('main-content');if(main)focus(main);}
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan);};
  const keyboard=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||!active||document.querySelector('dialog[open]'))return;
   if(event.key==='Escape'){
    const close=active.querySelector<HTMLButtonElement>('button[aria-label^="Fechar"]')||Array.from(active.querySelectorAll('button')).find(button=>button.textContent?.trim()==='Cancelar');
    if(close&&!close.disabled){event.preventDefault();event.stopPropagation();close.click();}return;
   }
   if(event.key!=='Tab')return;const items=controls(active),first=items[0],last=items.at(-1);
   if(!first){event.preventDefault();active.tabIndex=-1;focus(active);return;}
   if(!active.contains(document.activeElement)||event.shiftKey&&document.activeElement===first){event.preventDefault();focus(event.shiftKey?last!:first);}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();focus(first);}
  };
  const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','aria-hidden']});
  document.addEventListener('keydown',keyboard);window.addEventListener('resize',schedule);schedule();
  return()=>{observer.disconnect();cancelAnimationFrame(frame);document.removeEventListener('keydown',keyboard);window.removeEventListener('resize',schedule);};
 },[]);
 return null;
}
