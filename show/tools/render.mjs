// Headless renderer. node render.mjs times 1,2.5 outdir | frames a b step outdir | sheet name n outdir   [env W,H,AA,WORK]
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const ROOT=path.resolve(import.meta.dirname,'..'),WORK=process.env.WORK,MT={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.ttf':'font/ttf','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/save'){const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{const p=u.searchParams.get('p');fs.writeFileSync(p+'.tmp',Buffer.concat(c));fs.renameSync(p+'.tmp',p);r.end('ok')});return}
 const f=u.pathname.startsWith('/node_modules')||u.pathname.startsWith('/m/')?path.join(WORK,u.pathname):path.join(ROOT,u.pathname);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
const [mode,...a]=process.argv.slice(2),W=process.env.W||1080,H=process.env.H||1920,AA=process.env.AA||4;
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await br.newPage();
pg.on('console',m=>{if(/ReadPixels/.test(m.text()))return;if(m.type()==='error'||m.type()==='warning'||process.env.V)console.log('[page]',m.text().slice(0,1500))});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,800)));
await pg.goto(`http://localhost:${srv.address().port}/engine/index.html?w=${W}&h=${H}&aa=${AA}`);await pg.waitForFunction('window.ready',null,{timeout:70000});
const t0=Date.now();let n=0;const out=a.at(-1);fs.mkdirSync(out,{recursive:true});
if(mode==='times')for(const t of a[0].split(',')){await pg.evaluate(async([t,p])=>{renderAt(t);await save(p,.92)},[+t,path.resolve(out,`t${(+t).toFixed(2).padStart(6,'0')}.jpg`)]);n++}
if(mode==='sheet')for(let i=0;i<+a[1];i++){await pg.evaluate(async([k,i,p])=>{renderSheet(k,i);await save(p,.94)},[a[0],i,path.resolve(out,`${a[0]}_${String(i).padStart(3,'0')}.jpg`)]);n++}
if(mode==='frames'){const[A,B,ST]=a.map(Number);for(let f=A;f<B;f+=ST){const p=path.resolve(out,`f${String(f).padStart(5,'0')}.jpg`);if(fs.existsSync(p))continue;await pg.evaluate(async([t,p])=>{renderAt(t);await save(p,.95)},[f/30,p]);n++}}
if(mode==='shots')console.log(JSON.stringify(await pg.evaluate('shots')));
console.log(mode,n,'frames',((Date.now()-t0)/1000).toFixed(1)+'s');await br.close();srv.close();
