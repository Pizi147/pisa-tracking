import { createRequire } from 'node:module';
import fs from 'node:fs';
const req=createRequire('C:/Users/Admin/AppData/Roaming/npm/node_modules/');
const pp=req('puppeteer-core'); export const puppeteer=pp.default??pp;
const goc='C:/Users/Admin/AppData/Local/ms-playwright/chromium_headless_shell-1248/';
const tim=(d)=>{for(const f of fs.readdirSync(d)){const p=d+'/'+f;if(fs.statSync(p).isDirectory()){const r=tim(p);if(r)return r}else if(/headless.shell\.exe$/i.test(f))return p}};
export const mo=()=>puppeteer.launch({executablePath:tim(goc),headless:'shell',args:['--hide-scrollbars','--allow-file-access-from-files']});
export const cho=(ms)=>new Promise(r=>setTimeout(r,ms));
export async function trang(tr,url,{rong=1440,cao=900,toi=false}={}){
  const p=await tr.newPage(); p.loi=[];
  p.on('pageerror',e=>p.loi.push(String(e)+(process.env.VET?String(e.stack).slice(0,500):''))); p.on('console',m=>{if(m.type()==='error')p.loi.push('console: '+m.text())});
  await p.setViewport({width:rong,height:cao});
  await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:toi?'dark':'light'}]);
  await p.goto(url,{waitUntil:'load',timeout:60000}); await p.evaluate(()=>document.fonts.ready.then(()=>1)); await cho(400);
  return p;
}
