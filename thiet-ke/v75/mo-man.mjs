/* node mo-man.mjs <tệp html>: mở mọi màn ở 1280 và 1440, báo lỗi console và tràn ngang */
import {mo,trang,cho} from './lib-kiem.mjs'; import path from 'path'; const f='file:///'+path.resolve(process.argv[2]).replace(/\\/g,'/'), tr=await mo();
const p0=await trang(tr,f), ds=await p0.evaluate(()=>Y.flatMap(y=>y.man.map(m=>y.so+'/'+m.id))); await p0.close(); let sai=0;
const lam=async(w,phan)=>{const p=await trang(tr,f,{rong:w}); for(const h of phan){await p.evaluate(h=>{const [a,b]=h.split('/');mo(a,b)},h); await cho(60); const t=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if(t>0){sai++;console.log(w,h,'tràn',t)}} if(p.loi.length){sai++;console.log(w,p.loi.slice(0,5))} await p.close();};
const n=Math.ceil(ds.length/3); await Promise.all([1280,1440].flatMap(w=>[0,1,2].map(i=>lam(w,ds.slice(i*n,i*n+n))))); console.log(ds.length,'màn, sai',sai); await tr.close();
