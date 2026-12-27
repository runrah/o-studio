// t36.js pc|phone [map file]: give the open map another name: courses, routes, fieldwork, backgrounds, layouts, height model and versions come along. Without a file it makes a new map
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',file=process.argv[3],p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,400))},rest=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(8000);
// everything kept on the device: [place, key, a sum of what is in it without the names]
const all=()=>p.evaluate(async()=>{const out=[],J=v=>JSON.stringify(v,(k,x)=>['key','name','title','proj','id','file','saved','opened','added','at'].includes(k)?undefined:x instanceof Blob?'blob'+x.size:x instanceof ArrayBuffer?'buf'+x.byteLength:x);
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);let v=localStorage.getItem(k);try{v=J(JSON.parse(v))}catch(e){}if(k==='wcdviewer.symstate')v=v.replace(/^\{"[^"]*"/,'');out.push(['ls',k,v.length+':'+v.slice(0,80)])}
  for(const [d,S] of [['wcdviewer',['maps']],['wcdviewer.mapping',['fw','scan','auto']],['wcdviewer.versions',['vers','blobs']],['wcdviewer.dem',['dems']]]){const db=await new Promise(r=>{const q=indexedDB.open(d);q.onsuccess=()=>r(q.result)});for(const s of S){if(!db.objectStoreNames.contains(s))continue;const [K,V]=await Promise.all(['getAllKeys','getAll'].map(f=>new Promise(r=>{const q=db.transaction(s).objectStore(s)[f]();q.onsuccess=()=>r(q.result)})));K.forEach((k,i)=>out.push([s,k+(V[i].proj?' @'+V[i].proj:'')+(V[i].name&&s!=='scan'?' '+V[i].name:''),J(V[i]).length]))}db.close()}
  return out});
const has=(L,t)=>L.filter(q=>q[1].toLowerCase().includes(t.toLowerCase())),shape=L=>L.map(q=>q[0]+(q[0]==='ls'?q[1].split('.')[1]+q[2]:q[2])).sort().join('\n');
const menu=async()=>{if(phone&&!await p.isVisible('#menub [data-m=File]'))await p.click('#menu');await p.click('#menub [data-m=File]');await p.click('#mdrop button:has-text("Rename…")');await p.waitForSelector('#rn_n')};
const ren=async(t,wait=true)=>{await menu();await p.fill('#rn_n',t);await p.click('#rn_ok');if(wait)await p.waitForFunction(()=>!document.querySelector('#modal').classList.contains('on'),null,{timeout:20000});await rest(300)};
if(file)await p.open(file);else{await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.fill('#nw_a','55.0, 12.0');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'))}
await rest(1500);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'));
const name0=await p.evaluate(()=>__mt.name()),t0=name0.replace(/\.\w+$/,''),ext=name0.slice(t0.length);if(!file)ok('starts as New map',name0==='New map.omap',name0);
// work on it: a drawn line, a hidden symbol, a background, a course with a route, a height model, layouts and a version
await p.evaluate(async()=>{__mt.setMode('m');await new Promise(r=>setTimeout(r,300));const k=__mt.MD.syms.find(s=>s.t===2&&!s.hid).key;__mt.setFW([{id:1,s:k,t:2,p:[{z:false,n:[{x:0,y:0},{x:900,y:0},{x:900,y:900}]}]}]);await __mt.flush();
  const name=__mt.name(),b=await new Promise(r=>{const q=indexedDB.open('wcdviewer');q.onsuccess=()=>{q.result.transaction('maps').objectStore('maps').getAll().onsuccess=e=>r(e.target.result.find(x=>x.name===name))}}),key=b.key,proj=name.replace(/\.wcd$/,'').toLowerCase(),put=(d,s,v,k)=>new Promise((r,j)=>{const q=indexedDB.open(d);q.onsuccess=()=>{const t=q.result.transaction(s,'readwrite');k?t.objectStore(s).put(v,k):t.objectStore(s).put(v);t.oncomplete=()=>{q.result.close();r()};t.onerror=j}});
  const db=await new Promise(r=>{const q=indexedDB.open('wcdviewer.dem',1);q.onupgradeneeded=()=>q.result.createObjectStore('dems');q.onsuccess=()=>r(q.result)});db.close();
  await put('wcdviewer.dem','dems',{meta:{src:'test'},z:new Int16Array(10).buffer},key);await put('wcdviewer.mapping','auto',{},key);
  await put('wcdviewer.mapping','scan',{id:'bg1',proj,name:'Plan',geo:null,op:1,on:false,m:[0,0,1,0,0,1],blob:new Blob(['x'])});
  await put('wcdviewer','maps',{...b,key:name.replace(/(\.\w+)$/,' (1)$1')+'|77',name:name.replace(/(\.\w+)$/,' (1)$1'),opened:1,added:1}); // an older file of the same map
  await put('wcdviewer','maps',{...b,key:'Other map.omap|5',name:'Other map.omap',opened:2,added:2}); // and one that has nothing to do with it
  localStorage.setItem('wcdviewer.hard.'+key,'1.2');localStorage.setItem('wcdviewer.checkok.'+key,'["a"]');localStorage.setItem('wcdviewer.folder.'+proj,'/none');localStorage.setItem('wcdviewer.symstate',JSON.stringify({[proj]:{h:[k],p:[]}}));localStorage.setItem('wcdviewer.noask.'+proj,'1');
  if(!localStorage.getItem('wcdviewer.routes.'+key))localStorage.setItem('wcdviewer.routes.'+key,JSON.stringify({app:'wcd-viewer',v:1,file:name,routes:[],heights:{'Course 1':12},ok:[],classes:{}}))});
await p.reload();await rest(500);const row=t=>p.click('#recent .rr:has(b:text-is("'+t+'"))');await row(t0);await rest(2500);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'));
await p.evaluate(()=>__mt.setMode('m'));await rest(500);
const A=await all(),F0=await p.evaluate(()=>JSON.stringify(__mt.FW.objs));ok('something to move in every place',['maps','fw','auto','vers','scan','dems','ls'].every(s=>has(A,t0).some(q=>q[0]===s)),has(A,t0).map(q=>q[0]+' '+q[1]));
// the window
await menu();ok('the present name is there, marked',await p.evaluate(()=>{const f=document.querySelector('#rn_n');return f===document.activeElement&&f.selectionEnd===f.value.length&&f.selectionStart===0?f.value:''})===t0);await p.screenshot({path:'shots/R_'+(phone?'phone':'pc')+'.png'});
await p.fill('#rn_n','  ');await p.click('#rn_ok');ok('an empty name is refused',/Type a name/.test(await p.textContent('#rn_e')));
if(ext==='.omap'){await p.fill('#rn_n','other MAP');await p.click('#rn_ok');await rest(500);ok('a name in use is refused',/Another map/.test(await p.textContent('#rn_e')))}
await p.click('#rn_x');ok('nothing changed so far',shape(await all())===shape(A)&&has(await all(),t0).length===has(A,t0).length);
// a failure half way: everything stays under the old name
await p.evaluate(()=>{const f=Storage.prototype.setItem;let n=0;Storage.prototype.setItem=function(k,v){if(/Night race/.test(k)&&++n===2){throw new Error('full')}return f.call(this,k,v)};window.__fix=()=>{Storage.prototype.setItem=f}});
await ren('Night race',false);await rest(700);{const B=await all();ok('full storage: message, and all as before',/full/.test(await p.textContent('#rn_e'))&&await p.evaluate(()=>__mt.name())===name0&&!has(B,'Night race').length&&shape(B)===shape(A)&&has(B,t0).length===has(A,t0).length,has(B,'Night race'))}
await p.evaluate(()=>__fix());await p.click('#rn_x');p.errs.splice(0); // the failure is written to the console
await ren('Night race: 2026');const nn='Night race 2026';const B=await all();
ok('the new name is shown',await p.textContent('#title')===nn&&await p.evaluate(()=>__mt.name())===nn+ext,await p.evaluate(()=>__mt.name()));
ok('nothing is left under the old name',!has(B,t0).length,has(B,t0));ok('and all of it is under the new one',has(B,nn).length===has(A,t0).length&&shape(B)===shape(A),has(B,nn).map(q=>q[0]+' '+q[1]));
ok('the hidden symbol follows',!!(await p.evaluate(()=>JSON.parse(localStorage.getItem('wcdviewer.symstate'))))[nn.toLowerCase()+(ext==='.wcd'?'':ext)]);
// work goes on under the new name and is there after a reload
await p.evaluate(async()=>{const o=__mt.FW.objs[0];__mt.setFW([...__mt.FW.objs,{...o,id:2}]);await __mt.flush()});const F1=await p.evaluate(()=>JSON.stringify(__mt.FW.objs));
await p.reload();await rest(500);const R=await p.evaluate(()=>[...document.querySelectorAll('#recent .rr b')].map(b=>b.textContent));ok('the list on the front page',R.includes(nn)&&!R.includes(t0),R);
await row(nn);await rest(2500);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'));ok('the drawing is there again',await p.evaluate(()=>JSON.stringify(__mt.FW.objs))===F1&&F1.length>F0.length);ok('nothing under the old name',!has(await all(),t0).length,has(await all(),t0));
// versions
if(phone)await p.click('#menu');await p.click('#menub [data-m=File]');await p.click('#mdrop button:has-text("Versions and sharing…")');await p.waitForSelector('.vrow');ok('versions under the new name',(await p.textContent('#mbox h3')).startsWith(nn));
await p.click('.vrow [data-a=more]');await rest(300);await p.click('#mbox [data-a=open]');await rest(3000);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'));const vn=await p.evaluate(()=>__mt.name());ok('an old version opens with the new name',vn.startsWith(nn+' v'),vn);
// from inside a version, by the name at the top, other capitals only, and back to the first name
if(phone)await p.click('#menu');await p.click('#title');ok('a click on the name opens the window',await p.inputValue('#rn_n')===nn);await p.fill('#rn_n','NIGHT race 2026');await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.querySelector('#modal').classList.contains('on'));await rest(400);
const vc=await p.evaluate(()=>__mt.name()),C=await all();ok('only capitals changed',vc.startsWith('NIGHT race 2026 v')&&C.filter(q=>q[1].includes('Night race')).length===0,C.filter(q=>q[1].includes('Night race')));
await ren(t0);const D=await all();ok('back to the first name',!has(D,nn).length&&D.length===C.length,[C.length,D.length,has(D,nn)]);
ok('errors',!p.errs.length,p.errs.slice(0,4));await p.done();process.exit(bad?1:0)})()
