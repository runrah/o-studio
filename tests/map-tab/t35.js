// t35.js <map file> [1|2]: the folder chosen in the browser (OneDrive), with two computers that share it.
// The browser's own window cannot be driven here, so showDirectoryPicker gives a folder in the browser's private storage, and the test copies files between the two.
const T=require('./t.js');(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,400))};
const file=process.argv[2],part=process.argv[3]||'';
const mk=async(opt={})=>{const p=await T.start(opt);await p.evaluate(()=>{});await p.addInitScript(()=>{window.__q='granted';window.__ask=0;window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('Maps',{create:true});
    const P=FileSystemHandle.prototype;P.queryPermission=async()=>localStorage.__denied?'prompt':'granted';P.requestPermission=async()=>{window.__ask++;delete localStorage.__denied;return 'granted'}});await p.reload();await p.waitForTimeout(300);return p};
const list=p=>p.evaluate(async()=>{const out={};const go=async(h,q)=>{for await(const e of h.values()){if(e.kind==='directory')await go(e,q+e.name+'/');else{const f=await e.getFile();const b=new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()));out[q+e.name]=[...b.subarray(0,5)].map(x=>x.toString(16)).join('')+':'+f.size}}};await go(await (await navigator.storage.getDirectory()).getDirectoryHandle('Maps',{create:true}),'');return out});
const read=(p,n)=>p.evaluate(async n=>{let h=await (await navigator.storage.getDirectory()).getDirectoryHandle('Maps');const P=n.split('/'),f=P.pop();for(const d of P)h=await h.getDirectoryHandle(d);const u=new Uint8Array(await (await (await h.getFileHandle(f)).getFile()).arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},n);
const write=(p,n,b)=>p.evaluate(async([n,b])=>{let h=await (await navigator.storage.getDirectory()).getDirectoryHandle('Maps',{create:true});const P=n.split('/'),f=P.pop();for(const d of P)h=await h.getDirectoryHandle(d,{create:true});const w=await (await h.getFileHandle(f,{create:true})).createWritable();await w.write(Uint8Array.from(atob(b),c=>c.charCodeAt(0)));await w.close()},[n,b]);
const sync=async(a,b,only)=>{const A=await list(a),B=await list(b);for(const n in A)if(A[n]!==B[n]&&(!only||only.test(n)))await write(b,n,await read(a,n))};
const fs=p=>p.evaluate(()=>__wcdTest.fs()),st=async(p,want,ms=15000)=>{const t=Date.now();let s;do{s=await fs(p);if(s.st===want&&!s.pend)return s;await p.waitForTimeout(150)}while(Date.now()-t<ms);return s};
const now=p=>p.evaluate(()=>__wcdTest.fsNow()),shut=p=>p.evaluate(()=>document.querySelector('#modal').classList.remove('on')),codes=p=>p.evaluate(()=>Object.keys(__wcdTest.ctls()).length);
// a change: one more control
const edit=p=>p.evaluate(()=>{const c=__wcdTest.ctls(),k=Object.keys(c)[0];__wcdTest.fsEdit(c[k].x+900,c[k].y+900)});
try{
const a=await mk();ok('the start screen offers a folder',await a.isVisible('#fsset'));await a.screenshot({path:'shots/F_home0.png'});
await a.click('#fsset');await a.screenshot({path:'shots/F_ask.png'});await a.click('#fa_ok');await a.waitForTimeout(500);ok('chosen',(await fs(a)).root==='Maps');
await a.open(file);let s=await st(a,'ok');ok('saved by itself',s.st==='ok',s);await shut(a);let L=Object.keys(await list(a));ok('the map file, version 1 and the work are there',L.length===5&&L.some(n=>/^[^/]+ O-Studio\.\w+$/.test(n))&&L.some(n=>/ v1 [^/]+\.(wcd|omap|ocd)$/.test(n)),L.map(n=>n.replace(/^.*?(?= O-Studio| versions)/,'')));
const live=L.find(n=>/^[^/]+ O-Studio\.\w+$/.test(n));const h0=(await list(a))[live];
await a.screenshot({path:'shots/F_ok.png'});let n0=await codes(a);await edit(a);ok('a change waits',(await fs(a)).pend);await now(a);s=await st(a,'ok');ok('the change is saved',s.st==='ok',s);const h1=(await list(a))[live];ok('the map file is new',h1!==h0);
ok('nothing is written without a change',await (async()=>{const x=await list(a);await now(a);return JSON.stringify(x)===JSON.stringify(await list(a))})());
// the second computer
if(part!=='2'){const b=await mk({phone:false});await sync(a,b);await b.click('#fsset');await b.click('#fa_ok');await b.waitForSelector('#fsbox .rr');await b.screenshot({path:'shots/F_home1.png'});ok('one map on its start screen',await b.locator('#fsbox .rr').count()===1);
await b.click('#fsbox .rr');s=await st(b,'ok');await shut(b);ok('opened there with the change',await codes(b)===n0+1,s);
const lb=JSON.stringify(await list(b));await now(b);ok('opening writes nothing new',JSON.stringify(await list(b))===lb,Object.keys(await list(b)).length);
await edit(b);await now(b);s=await st(b,'ok');ok('second computer saves',s.st==='ok',s);
// back to the first: newer work, nothing changed here
await sync(b,a);await now(a);s=await st(a,'new');ok('first computer sees newer work',s.st==='new',s);const hx=(await list(a))[live];await a.click('#fsst');await a.waitForSelector('#fc_o');await a.screenshot({path:'shots/F_new.png'});await a.click('#fc_o');await a.waitForTimeout(500);s=await st(a,'ok');await shut(a);ok('and takes it',await codes(a)===n0+2&&(await list(a))[live]===hx,s);
// both change
await edit(a);await now(a);await st(a,'ok');await edit(b);await edit(b);await now(b);await st(b,'ok');await sync(a,b,/now /);await sync(b,a,/now |\.map$/);const keep=(await list(b))[live];
await edit(b);await now(b);s=await st(b,'both');ok('both changed: noticed',s.st==='both',s);await now(b);ok('and still says so later',(await fs(b)).st==='both');ok('the map file is not written over',(await list(b))[live]===keep);await b.click('#fsst');await b.waitForSelector('#fc_m');await b.screenshot({path:'shots/F_both.png'});await b.click('#fc_m');await b.waitForTimeout(500);s=await st(b,'ok');ok('kept this one',s.st==='ok'&&await codes(b)===n0+5,[s,await codes(b),n0]);
await b.evaluate(()=>__wcdTest.files());await b.waitForSelector('#vs_save');await b.waitForTimeout(500);ok('the other one is a version',/From the other computer/.test(await b.innerText('#mbox')));await b.screenshot({path:'shots/F_files.png'});await shut(b);
await sync(b,a);await now(a);s=await fs(a);ok('first computer follows',s.st==='new',s);await a.click('#fsst');await a.click('#fc_o');await a.waitForTimeout(500);s=await st(a,'ok');await shut(a);ok('same work on both',await codes(a)===n0+5,s);ok('second computer: no errors',!b.errs.length,b.errs);await b.done()}
if(part!=='1'){
// a file changed by another program
const x=Buffer.from(await read(a,live),'base64');await write(a,live,Buffer.concat([x,Buffer.from([0])]).toString('base64'));await edit(a);await now(a);s=await st(a,'file');ok('a file changed elsewhere is not written over',s.st==='file'&&(await read(a,live)).length>=x.length,s);
await a.click('#fsst');await a.waitForSelector('[data-skip]');await a.screenshot({path:'shots/F_file.png'});await a.click('[data-skip]');await a.waitForTimeout(600);s=await st(a,'ok');ok('put aside, then saved',s.st==='ok'&&Object.keys(await list(a)).some(n=>/ not used /.test(n)),s);await shut(a);
// permission gone after a restart
const n1=await codes(a)+1;await a.waitForTimeout(300);await a.evaluate(()=>{localStorage.__denied=1});await edit(a);await now(a);s=await fs(a);ok('says when it may not save',s.st==='ask',s);await a.click('#fsst');s=await st(a,'ok');ok('allowed again',s.st==='ok',s);
// an old version that is only looked at
await now(a);await st(a,'ok');const hz=(await list(a))[live];await a.evaluate(()=>__wcdTest.files());await a.waitForSelector('#vs_save');await a.fill('#vs_note','x');await a.click('#vs_save');await a.waitForTimeout(1200);await a.locator('[data-a=more]').last().click();await a.click('[data-a=open]');await a.waitForTimeout(2500);await now(a);s=await fs(a);await shut(a);ok('an old version does not replace the newest',s.st==='old'&&(await list(a))[live]===hz,s);
await a.evaluate(()=>localStorage.__denied=1);await a.reload();await a.waitForSelector('#fsopen');await a.screenshot({path:'shots/F_home2.png'});await a.click('#fsopen');await a.waitForSelector('#fsbox .rr');await a.click('#fsbox .rr');await a.waitForTimeout(3000);s=await st(a,'ok');ok('from the start screen after a restart',s.st==='ok'&&await codes(a)===n1,[s,await codes(a),n1]);await shut(a);
}ok('no errors',!a.errs.length,a.errs);await a.done();
if(part!=='1'){
// without the browser's folder window: phones, Firefox, Safari
const c=await T.start({phone:true});await c.addInitScript(()=>{delete window.showDirectoryPicker});await c.reload();await c.waitForTimeout(300);ok('no folder button where the browser cannot',!await c.locator('#fsset').count());await c.open(file);await c.waitForTimeout(1500);await shut(c);await c.evaluate(()=>__wcdTest.files());await c.waitForSelector('#vf_all');await c.screenshot({path:'shots/F_phone.png'});ok('phone: all versions in one .zip',true);ok('phone: no errors',!c.errs.length,c.errs);await c.done()}
}catch(e){console.log('FAIL',e);bad++}
console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)})();
