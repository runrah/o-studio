// t45.js map [phone]: counterflow counts the slower route choices too, also from the start. Needs a map with courses. The routes are made here:
// A straight to control 1, and one that runs past it and comes back against the runners who leave control 1.
const T=require('./t.js'),fs=require('fs'),os=require('os'),path=require('path');(async()=>{const phone=process.argv[3]==='phone',tag=phone?'_p':'',p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,400))};
await p.open(process.argv[2]);await p.evaluate(()=>localStorage.setItem('wcdviewer.live','0'));const wait=(n=250)=>p.waitForTimeout(n),mod=()=>p.evaluate(()=>__wcdTest.mod());
const {C,Q,file}=await p.evaluate(()=>({C:__wcdTest.ctls(),Q:__wcdTest.seqs(),file:__wcdTest.state().file}));
const load=async(R,ok)=>{const f=path.join(os.tmpdir(),'t45.json');fs.writeFileSync(f,JSON.stringify({app:'wcd-viewer',v:1,file,routes:R,heights:{},ok:ok||[]}));await p.setInputFiles('#jfile',f);await wait(900);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'))};
const run=async()=>{await p.locator('#m_run').click();await wait()},set=async(id,v)=>{await p.fill(id,String(v));await p.locator(id).dispatchEvent('change');await wait()};
const open=async()=>{if(!await p.locator('#m_run').isVisible()){const t=p.locator('#tabs button',{hasText:'Analysis'});if(!await t.count())await p.click('#tglA').catch(()=>{});await p.waitForTimeout(1500);if(!await p.locator('#m_run').isVisible())await t.first().click();await wait(500)}};
let hit=null;
for(const [n,q] of Q){const [s,a,b]=q;if(!b||!C[s]||C[s].type!==1||C[b].type===4)continue;const S=C[s],A=C[a],B=C[b],L=Math.hypot(B.x-A.x,B.y-A.y),D=Math.hypot(S.x-A.x,S.y-A.y);
  for(const d of [900,1300]){if(L<d*1.2||D<d)continue;const ux=(B.x-A.x)/L,uy=(B.y-A.y)/L,P=[A.x+ux*d,A.y+uy*d];
    await load([{pts:[[S.x,S.y],[A.x,A.y]],from:s,to:a,auto:true},{pts:[[S.x,S.y],P,[A.x,A.y]],from:s,to:a,auto:true}]);await open();await run();
    await set('#m_slk',0);const k1=s+'>'+a,k2=a+'>'+b,of=async()=>(await mod()).filter(m=>m.legs.includes(k1)&&m.legs.includes(k2)&&m.ctl);const z=await of();await set('#m_slk',200);const w=(await of()).filter(m=>m.slow.some(v=>v>6));if(!z.length&&w.length){hit={of,m:w[0],a,n};break}}if(hit)break}
ok('only the fastest route: nothing; with the slower one: counterflow at control 1',!!hit,hit&&hit.m);if(!hit){await p.done();process.exit(1)}
const slow=Math.max(...hit.m.slow);ok('it is a less likely place',hit.m.rare);
await set('#m_slk',Math.ceil(slow)+1);ok('counts when the limit is just above it',(await hit.of()).length>0,slow);await set('#m_slk',Math.floor(slow)-1);ok('and not when it is just below',(await hit.of()).length===0);
await set('#m_slk',Math.ceil(slow)+1);await p.locator('#list').evaluate(e=>e.scrollTop=1e5);await p.screenshot({path:'shots/F_card'+tag+'.png'});
const rows=p.locator('tr[data-m]',{hasText:'% slower'});ok('the list says which choice and how much slower',await rows.count()>0,await rows.first().innerText().catch(()=>''));
const white=()=>p.locator('.mrare').count();await p.evaluate(()=>document.querySelector('#zf').click());await wait();ok('white marker on the map',await white()>0);await p.click('#m_sure');await wait();ok('"Only the likely ones" takes it away',await white()===0);await p.click('#m_sure');await wait();
await rows.first().click();await wait(500);await p.screenshot({path:'shots/F_open'+tag+'.png'});await rows.first().click();await wait();
const n0=(await mod()).filter(m=>m.ok).length;await rows.first().locator('[data-ok]').click();await wait();ok('OK marks it',(await mod()).filter(m=>m.ok).length>n0);const st=await p.evaluate(()=>__wcdTest.state());ok('saved as a less likely one',st.ok.some(o=>o.r===1),st.ok.length);
await load(st.routes,st.ok);await open();ok('the mark survives saving and loading',(await hit.of()).every(m=>m.ok)||(await mod()).some(m=>m.ok));
// the route is chosen by hand ("Use in total"): then it is likely, and the mark for the less likely one does not hide it
await load(st.routes.map((r,i)=>({...r,use:r.pts.length>2})),st.ok);await open();const m=await hit.of();ok('chosen for the total: likely, and shown again',m.length>0&&m.some(q=>!q.rare&&!q.ok),m[0]);
await load(st.routes,[]);await p.evaluate(()=>__mt.setMode('c'));await wait(500);await p.evaluate(()=>{const s=document.querySelector('#pshow');if(s&&s.offsetParent)s.click()});await wait(200);if(!await p.locator('#tabs button',{hasText:'Check'}).isVisible())await p.evaluate(()=>document.querySelector('#shx').click());await p.locator('#tabs button',{hasText:'Check'}).click();await wait(2500);const tx=await p.locator('#list').innerText();ok('Check has it under a slower route choice',/slower route choice/.test(tx)&&/less likely/i.test(tx));await p.locator('.hd',{hasText:'slower route choice'}).scrollIntoViewIfNeeded().catch(()=>{});await p.screenshot({path:'shots/F_check'+tag+'.png'});
ok('no errors',!p.errs.length,p.errs);console.log(bad?bad+' FAILED':'all ok');await p.done()})()
