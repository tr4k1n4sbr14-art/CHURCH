'use client';
import {createContext,useContext,useState,useEffect,useRef,Dispatch,SetStateAction} from 'react';
type Row=Record<string,any>;
const prefix='familia-progress-v1:';
const lifetime=7*86400000;
export const draftResources=new Set(['events','schedules','announcements','music_songs','library_materials','choreographies','dance_presentations','service_sectors','operational_checklists','meetings','ministry_resources','groups','courses','lessons']);
export function readProgress(account:string,key:string):any{
 try{const raw=localStorage.getItem(prefix+account+':'+key);if(!raw)return undefined;const entry=JSON.parse(raw);if(entry.version!==1||entry.expires<Date.now()){localStorage.removeItem(prefix+account+':'+key);return undefined;}return entry.value;}catch{return undefined;}
}
export function writeProgress(account:string,key:string,value:any){
 if(!account)return;
 try{if(value===undefined)localStorage.removeItem(prefix+account+':'+key);else localStorage.setItem(prefix+account+':'+key,JSON.stringify({version:1,expires:Date.now()+lifetime,value}));}catch{}
}
export function clearProgress(account:string){try{for(const key of Object.keys(localStorage))if(key.startsWith(prefix+account+':'))localStorage.removeItem(key);}catch{}}
export function accountKey(user:Row){return user?.demo?'':user?.church_id&&user?.id?user.church_id+':'+user.id:'';}
export const ProgressContext=createContext('');
export function useProgressState<T>(key:string,initial:T|(()=>T),enabled=true):[T,Dispatch<SetStateAction<T>>]{
 const account=useContext(ProgressContext),storageKey=account+':'+key,resolve=()=>typeof initial==='function'?(initial as ()=>T)():initial;
 const read=()=>enabled&&account?readProgress(account,key)??resolve():resolve();
 const [entry,setEntry]=useState(()=>({key:storageKey,value:read() as T}));
 const value=entry.key===storageKey?entry.value:read() as T,current=useRef(value);current.current=value;
 useEffect(()=>{if(entry.key!==storageKey)setEntry({key:storageKey,value});if(enabled&&account)writeProgress(account,key,value);},[account,key,enabled,value,storageKey]);
 const set:Dispatch<SetStateAction<T>>=next=>{const v=typeof next==='function'?(next as (v:T)=>T)(current.current):next;current.current=v;if(enabled&&account)writeProgress(account,key,v);setEntry({key:storageKey,value:v});};
 return [value,set];
}
// Only public ministry content and identifiers may be stored on this device.
export function safeDraft(resource:string,value:Row){
 if(!draftResources.has(resource))return undefined;
 const allowed=new Set(['title','name','description','content','type','category','status','priority','start_at','end_at','location','ministry_id','event_id','schedule_id','responsible_id','musical_key','artist','music','theme','url','external_url','sort_order','done','notes','duration','rehearsal_at','kind','instructor','meeting','bible_reference','resource_url','course_id']);
 return Object.fromEntries(Object.entries(value).filter(([k,v])=>allowed.has(k)&&(typeof v==='string'||typeof v==='number'||typeof v==='boolean')));
}
export function useFormDraft<T extends Row>(resource:string,id:string,initial:T){
 const account=useContext(ProgressContext),key='draft:'+resource+':'+id;
 const [value,setValue]=useState<T>(()=>({...initial,...(account&&draftResources.has(resource)?readProgress(account,key):{})}));
 const latest=useRef(value);latest.current=value;
 useEffect(()=>{const save=()=>{if(account)writeProgress(account,key,safeDraft(resource,latest.current));};save();window.addEventListener('pagehide',save);return()=>window.removeEventListener('pagehide',save);},[value,account,key,resource]);
 const update:Dispatch<SetStateAction<T>>=next=>{const v=typeof next==='function'?(next as (v:T)=>T)(latest.current):next;latest.current=v;if(account)writeProgress(account,key,safeDraft(resource,v));setValue(v);};
 return [value,update] as const;
}
export function usePublicDialog(key:string){
 const account=useContext(ProgressContext),allowed=(form:Row|null)=>form&&['groups','courses','lessons'].includes(form.kind);
 const [form,setForm]=useState<Row|null>(()=>{const saved=account?readProgress(account,key):null;return allowed(saved)?saved:null;});
 const previous=useRef(form);
 useEffect(()=>{if(account){writeProgress(account,key,allowed(form)?form:undefined);if(!form&&previous.current)writeProgress(account,'draft:'+previous.current.kind+':'+(previous.current.row?.id||'new'),undefined);}previous.current=form;},[account,key,form]);
 return [form,setForm] as const;
}
