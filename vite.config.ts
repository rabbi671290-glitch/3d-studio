import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  plugins:[VitePWA({
    registerType:'autoUpdate',
    includeAssets:[],
    manifest:{name:'3D Studio',short_name:'3D Studio',description:'Offline-first 3D modeling and rendering studio',theme_color:'#10141d',background_color:'#10141d',display:'standalone',start_url:'/',icons:[]},
    workbox:{globPatterns:['**/*.{js,css,html,svg,woff2}'], navigateFallback:'index.html'}
  })]
});