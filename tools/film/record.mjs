// Films the app itself for the About page: a caption strip, the app in a frame, and a drawn cursor that really clicks. One picture per
// frame, 15 a second, in fr/. After `npm run build` and `npm run generator`, in an empty folder:
//   python3 <repo>/tools/film/world.py && node <repo>/tools/film/record.mjs
//   ffmpeg -framerate 15 -i fr/%05d.jpg -c:v libx264 -preset slow -crf 27 -tune animation -pix_fmt yuv420p -movflags +faststart <repo>/site/about/film.mp4
//   ffmpeg -ss 47.2 -i <repo>/site/about/film.mp4 -frames:v 1 -q:v 9 <repo>/site/about/film.jpg
// Places on the map are given in window coordinates: look at the pictures again when the layout of the app has changed. Only ever film this
// invented place, never a real map or course. If the length changes, change it on the About page too.
import {chromium} from 'playwright-core';import fs from 'node:fs';import {createServer} from 'node:http';import {extname,join} from 'node:path';import {fileURLToPath} from 'node:url'
const REPO=fileURLToPath(new URL('../../',import.meta.url)),TYPES={'.html':'text/html','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json'}
const serve=root=>new Promise(r=>{const s=createServer((q,a)=>{const p=join(root,decodeURI(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(p)){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':TYPES[extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(a)}).listen(0,()=>r(s))})
const FPS=15,T=54
fs.rmSync('fr',{recursive:true,force:true});fs.mkdirSync('fr')
const s=await serve(REPO+'dist/site'),b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']}),c=await b.newContext({viewport:{width:1040,height:650+T},deviceScaleFactor:16/13,colorScheme:'light'}),p=await c.newPage()
p.setDefaultTimeout(8000);p.on('pageerror',e=>console.log('ERR',e.message));await p.route(/overpass/,r=>r.abort())
const base='http://127.0.0.1:'+s.address().port+'/',svg=fs.readFileSync(REPO+'icon.svg','utf8')
await p.route('**/host',r=>r.fulfill({contentType:'text/html',body:`<!DOCTYPE html><style>*{box-sizing:border-box}body{margin:0;background:#0f3d33;font:600 25px/1 system-ui;color:#fff;overflow:hidden}#cap{height:${T}px;display:flex;align-items:center;gap:13px;padding:0 16px}#cap svg{width:34px;height:34px;border-radius:8px;outline:1.5px solid #5fae8d}#cap small{margin-left:auto;font-size:17px;font-weight:500;color:#bfe0d0}iframe{border:0;width:1040px;height:650px;display:block;background:#fff}#cur,#rip,#card{pointer-events:none}#cur{position:absolute;left:0;top:0;z-index:9;width:30px;filter:drop-shadow(0 1px 2px #0008)}#rip{position:absolute;z-index:8;width:44px;height:44px;margin:-22px;border-radius:50%;background:#ff6a13;opacity:0}#card{position:absolute;inset:0;z-index:20;background:#0f3d33;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;text-align:center;font-size:30px}#card svg{width:150px;height:150px;border-radius:32px}#card b{font-size:62px;letter-spacing:-.01em}#card i{font-style:normal;font-weight:500;color:#bfe0d0;font-size:25px}</style><div id="cap">${svg}<span></span><small></small></div><iframe src="/"></iframe><div id="rip"></div><svg id="cur" viewBox="0 0 24 24"><path d="M4 1.500V19.500L8.800 15.200 11.900 22.300 15.100 20.900 12 14H18.500Z" fill="#111" stroke="#fff" stroke-width="1.500"/></svg><div id="card">${svg}<b></b><span></span><i></i></div>`}))
await c.addInitScript(()=>localStorage.setItem('wcdviewer.intro','1')) // the start page without its opening
await p.goto(base+'host');const f=p.frames().find(f=>f!==p.mainFrame());await f.waitForSelector('#nwNew')
let n=0,cx=700,cy=500,rip=9;const wait=m=>p.waitForTimeout(m)
const frame=async()=>{await p.evaluate(([x,y,r])=>{cur.style.transform=`translate(${x-5}px,${y-2}px)`;rip.style.opacity=r<6?.55*(1-r/6):0;rip.style.transform=`scale(${.35+r*.13})`},[cx,cy,rip++]);await p.screenshot({path:'fr/'+String(n++).padStart(5,'0')+'.jpg',type:'jpeg',quality:93})}
const hold=async t=>{for(let i=0;i<t*FPS;i++)await frame()}
const move=async(x,y,t)=>{const a=cx,b=cy,d=Math.hypot(x-a,y-b),k=Math.max(4,Math.round((t??(.22+d/1500))*FPS));for(let i=1;i<=k;i++){const u=i/k,e=u*u*(3-2*u);cx=a+(x-a)*e;cy=b+(y-b)*e;await p.mouse.move(cx,cy);await frame()}}
const press=async o=>{await p.evaluate(([x,y])=>{rip.style.left=x+'px';rip.style.top=y+'px'},[cx,cy]);rip=0;await p.mouse.down(o);await p.mouse.up(o)}
const map=async(x,y,h=.35,o)=>{await move(x,y+T);await press(o);await hold(h)}                          // a place in the app's window
const el=async(q,h=.35)=>{const l=f.locator(q).first();await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();await move(r.x+r.width/2,r.y+r.height/2);await press();await hold(h)}
const cap=(t,m='')=>p.evaluate(([t,m])=>{document.querySelector('#cap span').textContent=t;document.querySelector('#cap small').textContent=m},[t,m])
const card=(a,b,c)=>p.evaluate(([a,b,c])=>{const k=document.querySelector('#card');k.style.display=a?'':'none';if(a){k.querySelector('b').textContent=a;k.querySelector('span').textContent=b;k.querySelector('i').textContent=c}},[a,b,c])
const mark=t=>console.log(t,(n/FPS).toFixed(1)+' s')
await card('O-Studio','Maps, courses and route choices in your browser','The place in this film is invented');await hold(2.6);await card()
await cap('1. Make a draft map from laser data')
await hold(.5);await el('#nwNew',.5);await el('#nw_g',.4)
{const q=f.locator('#gnSide button:has-text("Choose files")'),r=await q.boundingBox();await move(r.x+r.width/2,r.y+r.height/2);const [ch]=await Promise.all([p.waitForEvent('filechooser'),press()]);await ch.setFiles(['Foxglove Hill.laz','roads and paths.json'])}
await f.waitForFunction(()=>window.__gen.s.look&&!window.__gen.s.busy,null,{timeout:6e4});await hold(1.5)
await f.selectOption('#gnSide select >> nth=1','5');await f.fill('#gnN','Foxglove Hill');await hold(.3);await el('#gnGo',.2);await cap('1. Make a draft map from laser data','sped up');const t0=Date.now()
while(await f.evaluate(()=>window.__gen.s.busy)){await frame();await wait(3000)} // about two minutes of work become a few seconds
console.log('made in',(Date.now()-t0)/1e3);await cap('1. Make a draft map from laser data');await hold(.6);await el('#gnSide button:has-text("Open the map")',0)
await f.waitForFunction(()=>window.__mt.MD&&!document.querySelector('#msg').classList.contains('on'),null,{timeout:3e4});await wait(1200);await hold(.6);await el('#shx',.3);await el('#zf',1.3);mark('map')
await cap('2. Correct and draw the map');await el('#mDraw',.4)
await map(870,298,.2);await map(903,325,.2);await map(908,365,.2);await map(921,403,.3);await el('button:visible:text-is("Finish")',.8);await wait(100)
await el('#mSym',.6);await f.fill('#list input[type=text],#list input[type=search]','boulder').catch(e=>console.log('no search'));await hold(.7);
mark('sym')
await el('#list .msy[title*="oulder"]',.4);await el('#shx',.3);
await map(470,292,.2);await map(508,300,.2);await map(645,400,.7);await p.keyboard.press('Escape');mark('courses');
await cap('3. Place controls and make courses');await el('#tbC',.5);await el('#menub [data-m="Edit"]',.3);await el('#mdrop >> text=New course…',.6);await el('#n_ok',.4)
await map(362,316);await map(563,229);await map(820,139);await map(773,342);await map(574,350);await el('#eF',.3);await map(628,500,1);
mark('routes')
await cap('4. Compare route choices, leg by leg');await el('#tbR',.5);await el('#legc',.8);
for(let i=0;i<3;i++)await el('#lNext',.35);await hold(.4)

await el('#pshow',2.2);await el('#shx',.4)
await f.evaluate(()=>{const r=document.querySelector('#gRange');r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}))});await hold(.3)
await el('#gPlay',0);await hold(5)
mark('end')
await card('O-Studio','routelab-orienteering.org','Free and open source');await hold(2.6);console.log('frames',n,(n/FPS).toFixed(1)+' s')
await b.close();s.close()
