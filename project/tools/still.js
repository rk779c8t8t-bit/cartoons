// node tools/still.js out.png t1 t2 ...  -> contact strip of stills (scaled 1/3)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const [,,out,...ts]=process.argv;const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
pg.on('console',m=>console.log('console:',m.text()));pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('file://'+path.resolve(__dirname,'../src/index.html'));await pg.evaluate(()=>window.ready);
const fs=require('fs');const tmp=[];for(const t of ts){await pg.evaluate(t=>render(t),+t);const p=out.replace('.png',`_${t}.png`);await pg.screenshot({path:p});tmp.push(p);}
await b.close();console.log(tmp.join('\n'));})();
