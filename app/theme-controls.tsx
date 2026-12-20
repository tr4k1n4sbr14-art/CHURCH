'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {ThemeProvider,useTheme} from 'next-themes';
import {Moon,Sun} from 'lucide-react';

export function AppTheme({children}:{children:ReactNode}){
 return <ThemeProvider attribute="data-theme" storageKey="familia-appearance" defaultTheme="system" enableSystem enableColorScheme><ThemeBrowserColor/>{children}</ThemeProvider>;
}
function ThemeBrowserColor(){
 const {resolvedTheme}=useTheme();
 useEffect(()=>{
  if(!resolvedTheme)return;
  let meta=document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if(!meta){meta=document.createElement('meta');meta.name='theme-color';document.head.appendChild(meta);}
  meta.content=resolvedTheme==='dark'?'#0c1721':'#f3f7f9';
 },[resolvedTheme]);
 return null;
}
export function ThemeToggle({floating=false}:{floating?:boolean}){
 const {resolvedTheme,setTheme}=useTheme(),[ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 const dark=ready&&resolvedTheme==='dark',label=dark?'Ativar modo claro':'Ativar modo escuro';
 return <button type="button" className={'theme-toggle'+(floating?' theme-toggle-floating':'')} disabled={!ready} aria-label={ready?label:'Preparando aparência'} aria-pressed={dark} title={ready?label:'Preparando aparência'} onClick={()=>setTheme(dark?'light':'dark')}><span className="theme-toggle-track" aria-hidden="true"><span className="theme-toggle-knob"><span className="theme-toggle-sun"><Sun size={13}/></span><span className="theme-toggle-moon"><Moon size={13}/></span></span></span><span className="theme-toggle-label">{dark?'Modo escuro':'Modo claro'}</span></button>;
}
