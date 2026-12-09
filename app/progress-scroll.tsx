'use client';
import {useContext,useEffect} from 'react';
import {ProgressContext,readProgress,writeProgress} from './app-progress';
export function ProgressScroll({route}:{route:string}){
 const account=useContext(ProgressContext);
 useEffect(()=>{
  if(!account)return;const key='scroll:'+route,saved=readProgress(account,key);let restoring=!!saved,frame=0;
  const nodes=()=>Array.from(document.querySelectorAll<HTMLElement>('.main-content,.table-scroll,.pipeline-board,.detail-body,.form-body'));
  const save=()=>{if(restoring)return;writeProgress(account,key,{x:window.scrollX,y:window.scrollY,nodes:nodes().map(el=>({x:el.scrollLeft,y:el.scrollTop})),open:Array.from(document.querySelectorAll<HTMLDetailsElement>('main details')).map(el=>el.open)});};
  const restore=()=>{if(!restoring)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{window.scrollTo(saved.x||0,saved.y||0);document.querySelectorAll<HTMLDetailsElement>('main details').forEach((el,i)=>{if(typeof saved.open?.[i]==='boolean')el.open=saved.open[i];});nodes().forEach((el,i)=>{const p=saved.nodes?.[i];if(p){el.scrollLeft=p.x;el.scrollTop=p.y;}});});};
  const stop=()=>{restoring=false;};const observer=new MutationObserver(restore);if(saved){restore();observer.observe(document.body,{childList:true,subtree:true});}
  const timeout=setTimeout(()=>{restoring=false;observer.disconnect();},10000);
  window.addEventListener('scroll',save,true);window.addEventListener('pagehide',save);window.addEventListener('pointerdown',stop,{once:true});window.addEventListener('wheel',stop,{once:true});window.addEventListener('keydown',stop,{once:true});
  return()=>{observer.disconnect();clearTimeout(timeout);cancelAnimationFrame(frame);window.removeEventListener('scroll',save,true);window.removeEventListener('pagehide',save);window.removeEventListener('pointerdown',stop);window.removeEventListener('wheel',stop);window.removeEventListener('keydown',stop);};
 },[account,route]);return null;
}
