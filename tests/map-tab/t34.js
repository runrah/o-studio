// a control, and a start, that is moved from its feature to another kind: Check shows the warning at once, undo takes it away. Kinds that are
// easily mixed up (small depression and pit, boulder and boulder cluster...) are told apart. Needs a map with courses, a start, and point symbols
const T=require('./t.js');(async()=>{const f=process.argv.slice(2);let bad=0;const lines=[];
await Promise.all([0,1].map(async phone=>{const tag=phone?'phone':'wide',ok=(n,c,x)=>{if(!c)bad++;lines.push((c?'ok   ':'FAIL ')+tag+' '+n+(x===undefined?'':' '+JSON.stringify(x).slice(0,300)))};
  const p=await T.start({phone});await p.open(f);await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(500);
  const P=await p.evaluate(()=>{__wcdTest.dg(Object.keys(__wcdTest.ctls())[0]);return __wcdTest.pts()}),near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<2000;
  for(const [a,b] of [['1.13','1.14'],['1.14','1.13'],['1.12','1.14'],['1.9','1.14'],['1.10','1.13'],['2.4','2.6'],['2.4','2.5'],['1.10','2.4']]){const L=P.filter(q=>q.D===b);if(!L.length)continue;
    const n=await p.evaluate(([L,d])=>L.filter(q=>__wcdTest.fitAt(q.x,q.y,{D:d})).length,[L,a]);ok('described as '+a+', stands on '+b,n>=.8*L.length,n+' of '+L.length);
    const e=await p.evaluate(([L,d])=>L.filter(q=>__wcdTest.fitAt(q.x,q.y,{D:d})).length,[L,b]);ok('described as '+b+', stands on it',!e,e)}
  // rough open land is a clearing, also a large one, and neither word gives a warning
  const G=await p.evaluate(()=>{const L=__wcdTest.rough('A403').slice(0,60);return {n:L.length,big:L.filter(q=>q.dia>100).length,open:L.filter(q=>__wcdTest.dgAt(q.x,q.y).some(d=>d.D==='4.1')&&!__wcdTest.rough('A401').some(r=>Math.hypot(r.x-q.x,r.y-q.y)<3000)).length,clear:L.filter(q=>__wcdTest.dgAt(q.x,q.y).some(d=>d.D==='4.4')).length,warn:L.filter(q=>['4.1','4.4'].some(D=>__wcdTest.fitAt(q.x,q.y,{D}))).length}});
  if(G.n)ok('rough open land: clearing',G.clear===G.n,G),ok('rough open land: no warning for clearing or open land',G.warn===0,G.warn);
  const C=await p.evaluate(()=>Object.values(__wcdTest.ctls()).map(c=>({c:c.code,t:c.type}))),A=P.find(q=>q.D==='1.13'),B=P.find(q=>q.D==='1.14');
  if(A&&B)for(const t of [0,1]){const c=(C.find(q=>q.t===t)||{}).c,w=t?'start':'control';if(!c)continue;const row=()=>p.evaluate(n=>[...document.querySelectorAll('#list .rc')].filter(e=>e.textContent.includes('⚠ '+n+' ')||e.textContent.includes('⚠ '+n+'\u00a0')).length,(t?'Start ':'Control ')+c);
    await p.evaluate(([c,q])=>__wcdTest.put(c,q.x,q.y,{D:'1.13'}),[c,A]);await p.evaluate(()=>__wcdTest.check());await p.waitForTimeout(700);ok(w+' on its feature: nothing in Check',await row()===0);
    await p.evaluate(([c,q])=>__wcdTest.put(c,q.x,q.y),[c,B]);await p.waitForTimeout(700);ok(w+' moved to a pit: in Check at once',await row()===1);
    await p.evaluate(c=>__wcdTest.pick(c),c);await p.waitForTimeout(300);const i=await p.evaluate(()=>[document.querySelector('#eInfo').textContent,document.querySelector('#eInfo').classList.contains('dgw')]);ok(w+' selected: warning',i[1]&&/pit/.test(i[0]),i[0].replace(/ · in .*/,''));
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/fit_'+w+'_'+tag+'.png'});
    await p.evaluate(()=>document.querySelector('#eUn').click());await p.waitForTimeout(700);ok(w+' back with undo: gone',await row()===0);
    // no description: suggested for both, and a start without one is not in Check
    await p.evaluate(c=>{__wcdTest.put(c,__wcdTest.ctls()[c].x,__wcdTest.ctls()[c].y,{});__wcdTest.pick(c)},c);await p.waitForTimeout(400);ok(w+' without a description: suggested',await p.evaluate(()=>!!document.querySelector('.dgb')));
    if(t){ok('start without a description: not in Check',!await p.evaluate(n=>[...document.querySelectorAll('#list .rc')].some(e=>e.textContent.includes(n)),'Start '+c));
      await p.evaluate(([c,q])=>{__wcdTest.put(c,q.x+60,q.y);__wcdTest.pick(c)},[c,A]);await p.waitForTimeout(400);ok('start beside a feature: button to centre',await p.evaluate(()=>[...document.querySelectorAll('#ebtn button')].some(b=>/^Centre on/.test(b.textContent))))}}
  ok('no errors',!p.errs.length,p.errs.slice(0,3));await p.done()}));console.log(lines.sort().join('\n'));process.exit(bad?1:0)})()
