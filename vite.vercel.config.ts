import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';

export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'');
 const backend=env.CHURCH_DEV_BACKEND||'http://127.0.0.1:5173';
 return {
  root:resolve(process.cwd(),'vercel'),publicDir:resolve(process.cwd(),'public'),
  plugins:[react()],
  resolve:{alias:{'@':process.cwd()}},
  build:{outDir:resolve(process.cwd(),'dist-vercel'),emptyOutDir:true,sourcemap:false},
  server:{proxy:{'/api':{target:backend,changeOrigin:true,headers:env.CHURCH_DEV_GATEWAY_SECRET?{'x-church-gateway':env.CHURCH_DEV_GATEWAY_SECRET}:{}}}},
 };
});
