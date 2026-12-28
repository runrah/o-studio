// t73.js pc|phone: indoor overview. Heat maps of the whole course (all, fastest, most repeated), the check for running over the same ground, leg view with only its own leg, routes and stairs, and the leg to the control pressed in the list. A made-up building, no map of your own
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,420))};
const shot=n=>p.screenshot({path:'shots/He_'+tag+'_'+n+'.png'}),K=100/.7; // map units per metre at 1:700
// two floors of 50 x 30 m under each other, stairs in the west and in the east
const F=[[-25,-40],[-25,10]],m=(f,x,y)=>({x:(F[f][0]+x)*K,y:(F[f][1]+y)*K}),at=(f,x,y)=>{const q=m(f,x,y);return [q.x,q.y]};
const L=(s,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P}]}),A=(s,f,x,y,w,h)=>({s:'isinom:'+s,t:3,p:[{z:true,n:[m(f,x,y),m(f,x+w,y),m(f,x+w,y+h),m(f,x,y+h)]}]}),all=[];
for(const f of [0,1]){all.push(L('1102',m(f,0,0),m(f,0,30),m(f,50,30),m(f,50,0),m(f,0,0)));for(const x of [4,44])all.push(A(f?'1207':'1206',f,x,20,2,4))}
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up heat');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),all);await p.waitForTimeout(200);
const tap=async q=>{const s=await p.evaluate(q=>{const r=document.querySelector('#stage').getBoundingClientRect(),s=__mt.scr(...q);return [s.x+r.left,s.y+r.top]},q);phone?await p.touchscreen.tap(...s):await p.mouse.click(...s);await p.waitForTimeout(250)};
const shut=()=>p.evaluate(()=>{if(document.querySelector('#sheet').classList.contains('open')&&innerWidth<900)document.querySelector('#dpan').click()});
const idle=()=>p.waitForFunction(()=>__wcdTest.ed().left===0,null,{timeout:30000});
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const tool=async o=>{await p.evaluate(o=>{const b=document.querySelector('#etools [data-o="'+o+'"]');if(!b.classList.contains('on'))b.click()},o);await p.waitForTimeout(100)};
await tool('s');await tap(at(0,10,12));await tool('f');await tap(at(1,10,12));await p.evaluate(()=>{[...document.querySelectorAll('#list button,#crow button')].find(b=>b.textContent==='+ New course').click();document.querySelector('#n_ok').click()});await p.waitForTimeout(300);await shut();await tool('c');await tap(at(0,36,8));await tap(at(1,36,8));await idle();
await p.evaluate(()=>__mt.setMode('r'));await p.waitForTimeout(500);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const click=s=>p.evaluate(s=>document.querySelector(s).click(),s),H=()=>p.evaluate(()=>__in.heat),lines=()=>p.evaluate(()=>[...document.querySelectorAll('#ov line')].filter(l=>l.getAttribute('stroke-dasharray')).length),shown=s=>p.evaluate(s=>getComputedStyle(document.querySelector(s)).display!=='none',s);
const R=await p.evaluate(()=>__in.R().filter(r=>r.auto).map(r=>({k:r.key,x:r.pts.some((q,i)=>i&&__in.jump(r.pts[i-1],q))})));ok('three legs with routes, one over the stairs',new Set(R.map(r=>r.k)).size===3&&new Set(R.filter(r=>r.x).map(r=>r.k)).size>=1,R);
// heat map
ok('Heat map button in Routes',await shown('#htb'));await click('#htb');await p.waitForTimeout(300);let h=await H();
ok('heat map on, no route lines or straight lines',!!h&&await p.evaluate(()=>!!document.querySelector('#ov image.heat')),h);ok('explained',await shown('#heatL')&&/not measured/.test(await p.evaluate(()=>document.querySelector('#heatL').textContent)));
const sum=h.flow.reduce((a,b)=>a+b,0);ok('the runner changes floor once per crossing leg',Math.abs(sum-1)<.01,h.flow);await shot('heat');
// leg view: only the leg, its ways and the stairs in use
await click('#legc');await p.waitForTimeout(600);ok('no heat map in leg view',!await H()&&!await shown('#heatL'));
const go=async i=>{await p.evaluate(i=>__wcdTest.enter(0,i),i);await p.waitForTimeout(600)},leg=()=>p.evaluate(()=>document.body.innerText.match(/Leg (\d+)\/\d+/)?.[1]);
const inside=()=>p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect(),k=__wcdTest.seqs()[0][1],i=+document.body.innerText.match(/Leg (\d+)\//)[1]-1,R=__in.R().filter(r=>r.key===k[i]+'>'+k[i+1]);return R.length>0&&R.every(r=>r.pts.every(q=>{const a=__mt.scr(...q);return a.x>=0&&a.y>=0&&a.x<=s.width&&a.y<=s.height}))});
for(const i of [0,1,2]){await go(i);ok('leg '+(i+1)+': all of its routes are in the picture',await inside())}
await go(0);ok('leg on one floor shows no stairs',!await lines(),await lines());await shot('leg1');await go(1);ok('leg over the stairs shows them',await lines()>0,await lines());await shot('leg2');
const rest=()=>p.evaluate(()=>document.querySelectorAll('#stage svg polygon').length),n1=await rest();await click('#eOnly');await p.waitForTimeout(200);const n2=await rest();ok('the rest of the course is hidden, and shown when asked for',n2>n1,[n1,n2]);await click('#eOnly');
// the control in the list opens the leg that ends there
await p.evaluate(()=>{const b=document.querySelector('#sheet');if(innerWidth<900&&!b.classList.contains('open'))document.querySelector('#dpan').click();const t=[...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Course');if(t)t.click()});await p.waitForTimeout(400);
for(const [i,w] of [[0,'1'],[1,'1'],[2,'2'],[3,'3']]){await p.evaluate(i=>__in.coGo(0,i),i);await p.waitForTimeout(150);ok('control '+i+' opens leg '+w,await leg()===w,await leg())}
await shut();
await click('#legc');await p.waitForTimeout(500);ok('heat map is back with the whole course',!!await H());await click('#htb');await p.waitForTimeout(200);ok('off again',!await H()&&!await shown('#heatL'));
await click('#htb');await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);ok('not in Courses',!await H()&&!await shown('#heatL')&&!await shown('#htb'));
// the same ground again: a control past the last one, and back
const rep=()=>p.evaluate(()=>__in.rep(0));let q=await rep();ok('hardly any ground twice on this course',q.f.m<.15*q.f.all&&q.r.m>=q.f.m,[q.f.m,q.f.all,q.r.m]);
await p.evaluate(()=>__mt.setMode('c'));await shut();await p.evaluate(q=>__wcdTest.zoom(...q,6000),at(1,42,10));await p.waitForTimeout(500);await tool('c');await tap(at(1,48,6));await idle();await p.waitForTimeout(300);const seq=await p.evaluate(()=>__wcdTest.seqs()[0][1]);
q=await rep();ok('there and back is found',q.f.m>6&&q.f.back>5&&q.f.legs[3]>5,[seq,q.f]);ok('most repeated is at least that',q.r.m+8*q.r.stairs>=q.f.m+8*q.f.stairs&&q.r.t>=q.f.t-.1,q.r);
await p.evaluate(()=>{if(innerWidth<900&&!document.querySelector('#sheet').classList.contains('open'))document.querySelector('#dpan').click();[...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Check').click()});await p.waitForTimeout(400);
const card=await p.evaluate(()=>document.querySelector('.hck')?.innerText||'');ok('Check tells about it',/already run/.test(card)&&/opposite way/.test(card),card);await shot('check');
await p.evaluate(()=>document.querySelector('.hck [data-v=rep]').click());await p.waitForTimeout(500);h=await H();ok('Show most repeated opens the map',!!h&&h.v==='rep'&&h.most>=1.9,h);await shot('rep');
await shut();const press=async s=>{const b=await p.locator(s).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;if(phone)await p.touchscreen.tap(x,y);else{await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(60);await p.mouse.up()}},has=[],tops=[]; // a real mouse: the map must not take the press
for(const v of ['fast','all','fast','rep']){await press('#heatL [data-v='+v+']');await p.waitForTimeout(150);tops.push([(await H()).top,(await H()).most]);has.push([(await H()).v,await p.evaluate(()=>document.querySelector('#heatL .on').textContent)])}ok('the three heat maps can be chosen',has.map(x=>x.join()).join()==='fast,Fastest,all,All,fast,Fastest,rep,Most repeated',has);ok('the three share one scale',new Set(tops.map(q=>q[0])).size===1&&Math.abs(Math.max(...tops.map(q=>q[1]))-tops[0][0])<1e-6,tops);await shot('views');
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})()
