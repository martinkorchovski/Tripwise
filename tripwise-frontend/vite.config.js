import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
export default defineConfig({
  cacheDir:process.env.TW_WEB_PORT&&process.env.TW_WEB_PORT!=='5173'
    ? 'node_modules/.vite-'+Number(process.env.TW_WEB_PORT) : undefined,
  plugins:[react()],
  server:{host:'localhost',port:Number(process.env.TW_WEB_PORT||5173),strictPort:true,proxy:{
    '/api':{target:'http://127.0.0.1:'+Number(process.env.TW_API_PORT||8080),rewrite:path=>path.slice(4)}
  }}
})
