// descriptions from the map: the button on a control, the description window, a whole course at once, undo, and nothing overwritten.
// Needs a map with courses and some controls without a description
const T=require('./t.js');(async()=>{const f=process.argv.slice(2);let bad=0;const lines=[];
await Promise.all([0,1].map(async phone=>{const tag=phone?'phone':'wide',ok=(n,c,x)=>{if(!c)bad++;lines.push((c?'ok   ':'FAIL ')+tag+' '+n+(x===undefined?'':' '+JSON.stringify(x).slice(0,300)))};
  const p=await T.start({phone}),shot=n=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+n+'_'+tag+'.png'}):0;await p.open(f);await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(500);
  const ds=()=>p.evaluate(()=>Object.fromEntries(Object.values(__wcdTest.ctls()).filter(c=>c.type===0).map(c=>[c.code,JSON.stringify(c.d||null)]))),un=async()=>{await p.evaluate(()=>document.querySelector('#eUn').click());await p.waitForTimeout(150)};
  const t0=Date.now(),S=await p.evaluate(()=>Object.values(__wcdTest.ctls()).filter(c=>c.type===0).map(c=>({c:c.code,has:!!(c.d&&c.d.D),L:__wcdTest.dg(c.code)})));ok('all controls looked up',S.length>0,{ms:Date.now()-t0,n:S.length,found:S.filter(s=>s.L.length).length,sure:S.filter(s=>s.L[0]&&s.L[0].sure).length});
  ok('every suggestion has a feature and words',S.every(s=>s.L.every(o=>o.d.D&&o.s)));
  const pick=S.find(s=>!s.has&&s.L[0]&&s.L[0].sure);if(!pick){lines.push('no control without description');await p.done();return}
  const before=await ds();
  await p.evaluate(c=>__wcdTest.pick(c),pick.c);await p.waitForTimeout(500);await shot('dg1');
  ok('the control has a button with the description',await p.evaluate(()=>document.querySelector('.dgb')&&document.querySelector('.dgb').textContent.replace(/\s+/g,' ').trim())==='Use: '+pick.L[0].s,pick.L[0].s);
  await p.click('.dgb');await p.waitForTimeout(200);ok('one tap uses it',(await ds())[pick.c]===JSON.stringify(pick.L[0].d));ok('the button is gone',!await p.$('.dgb'));await un();ok('undo takes it back',JSON.stringify(await ds())===JSON.stringify(before));
  await p.evaluate(c=>__wcdTest.pick(c),pick.c);await p.waitForTimeout(200);await p.evaluate(()=>[...document.querySelectorAll('#ebtn button')].find(b=>b.textContent==='Description').click());await p.waitForTimeout(300);await shot('dg2');
  ok('the window lists them',await p.locator('.dgp button').count()>0);await p.click('.dgp button');await p.waitForTimeout(150);await shot('dg3');
  await p.click('#d_m');await p.waitForTimeout(100);ok('they can be shown again, the used one marked',await p.locator('.dgp button.on').count()===1);await p.click('#d_ok');await p.waitForTimeout(150);ok('saved from the window',(await ds())[pick.c]===JSON.stringify(pick.L[0].d));
  // a control that is moved away from what it is described as
  const spot=await p.evaluate(c=>{for(const m of [40,60,80,120])for(let a=0;a<6;a++){const w=__wcdTest.fit(c,m*Math.cos(a),m*Math.sin(a));if(w)return {m,a,t:w.t}}return null},pick.c);ok('a place where it does not fit',!!spot,spot);
  if(spot){ok('no warning where it is',!await p.evaluate(c=>__wcdTest.fit(c),pick.c));await p.evaluate(([c,m,a])=>__wcdTest.move(c,m*Math.cos(a),m*Math.sin(a)),[pick.c,spot.m,spot.a]);await p.evaluate(c=>__wcdTest.pick(c),pick.c);await p.waitForTimeout(2500);await shot('dg5');
    ok('the bar warns',await p.evaluate(()=>document.querySelector('#eInfo').classList.contains('dgw')&&document.querySelector('#eInfo').textContent.includes('⚠')));
    await p.evaluate(()=>__wcdTest.check());await p.waitForTimeout(1500);await shot('dg6');const row=()=>p.evaluate(c=>[...document.querySelectorAll('#list .rc')].filter(e=>e.textContent.includes('⚠ Control '+c)).length,pick.c);ok('Check lists it',await row()===1);
    await p.evaluate(c=>[...document.querySelectorAll('#list .rc')].find(e=>e.textContent.includes('⚠ Control '+c)).querySelector('[data-a=ok]').click(),pick.c);await p.waitForTimeout(200);ok('OK puts it away',await row()===0);
    await un();await p.waitForTimeout(1500);await p.evaluate(c=>__wcdTest.pick(c),pick.c);await p.waitForTimeout(300);ok('moved back: no warning',await p.evaluate(()=>!document.querySelector('#eInfo').classList.contains('dgw')))}
  // one course: the control above keeps what it has
  const own=await p.evaluate(c=>{const s=__wcdTest.seqs().findIndex(q=>q[1].includes(c));__wcdTest.course(s);return s},pick.c);await p.waitForTimeout(300);
  const mid=await ds();await p.evaluate(()=>{const b=document.querySelector('#list [data-a=dg]');b.click()});await p.waitForSelector('#dg_ok');await shot('dg4');
  const n=await p.locator('.dgl [data-t]').count(),on=await p.locator('.dgl [data-t]:checked').count(),box=await p.evaluate(()=>{const d=document.querySelector('.dgl');return d.scrollWidth-d.clientWidth});ok('list for a course',n>0,{n,on,course:own});ok('nothing sticks out',box<=0,box);
  const sel=p.locator('.dgl select').first();if(await sel.locator('option').count()>1){await sel.selectOption('1');ok('another choice ticks its row',await p.locator('.dgl [data-t]').first().isChecked())}
  const use=await p.locator('.dgl [data-t]:checked').count();await p.click('#dg_ok');await p.waitForTimeout(200);const after=await ds(),ch=Object.keys(after).filter(c=>after[c]!==mid[c]);
  ok('used as many as ticked, none overwritten',ch.length===use&&ch.every(c=>!/"D"/.test(mid[c])),ch.length);await un();ok('one undo for all',JSON.stringify(await ds())===JSON.stringify(mid));
  await p.evaluate(()=>__wcdTest.course(-1));await p.waitForTimeout(200);await p.evaluate(()=>document.querySelector('#list [data-a=dg]').click());await p.waitForSelector('#dg_ok');ok('list for all controls',await p.locator('.dgl [data-t]').count()>=n);await p.click('#dg_x');
  ok('no errors',!p.errs.length,p.errs.slice(0,3));await p.done()}));console.log(lines.sort().join('\n'));process.exit(bad?1:0)})()
