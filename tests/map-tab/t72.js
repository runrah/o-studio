// t72.js pc|phone: the Stairs tool. Links between floors are made, moved and removed by hand, routes follow, Undo works and the links are kept. A made-up building, no map of your own
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,420))};
const shot=n=>p.screenshot({path:'shots/St_'+tag+'_'+n+'.png'}),K=100/.7; // map units per metre at 1:700
// two floors of 50 x 30 m under each other, stairs in the west and in the east, and a third pair without a partner that fits
const F=[[-25,-40],[-25,10]],m=(f,x,y)=>({x:(F[f][0]+x)*K,y:(F[f][1]+y)*K}),at=(f,x,y)=>{const q=m(f,x,y);return [q.x,q.y]};
const L=(s,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P}]}),A=(s,f,x,y,w,h)=>({s:'isinom:'+s,t:3,p:[{z:true,n:[m(f,x,y),m(f,x+w,y),m(f,x+w,y+h),m(f,x,y+h)]}]}),all=[];
for(const f of [0,1]){all.push(L('1102',m(f,0,0),m(f,0,30),m(f,50,30),m(f,50,0),m(f,0,0)));for(const x of [4,44])all.push(A(f?'1207':'1206',f,x,20,2,4))}
all.push(A('1206',0,24,4,2,4),A('1207',1,30,24,2,4));
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up stairs');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),all);await p.waitForTimeout(200);
const S=()=>p.evaluate(()=>{const G=__in.G;return {n:G.links.length,mine:G.links.filter(l=>l.mine).length,loose:G.loose.length,cut:G.ends.filter(s=>s.cut).length,bad:G.badLinks,st:__in.stL.length}});
const tap=async q=>{const s=await p.evaluate(q=>{const r=document.querySelector('#stage').getBoundingClientRect(),s=__mt.scr(...q);return [s.x+r.left,s.y+r.top]},q);phone?await p.touchscreen.tap(...s):await p.mouse.click(...s);await p.waitForTimeout(250)};
const bar=t=>p.evaluate(t=>{const b=[...document.querySelectorAll('#mbtn button')].find(b=>b.textContent===t);if(b)b.click();return !!b},t),info=()=>p.evaluate(()=>document.querySelector('#mbar').classList.contains('on')?document.querySelector('#mInfo').textContent:''),shut=()=>p.evaluate(()=>{if(document.querySelector('#sheet').classList.contains('open')&&innerWidth<900)document.querySelector('#dpan').click()});
const idle=()=>p.waitForFunction(()=>__wcdTest.ed().left===0,null,{timeout:30000});
ok('no Stairs button in the Map tab',await p.evaluate(()=>getComputedStyle(document.querySelector('#stb')).display==='none'));
// a course from floor to floor
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const tool=async o=>{await p.evaluate(o=>{const b=document.querySelector('#etools [data-o="'+o+'"]');if(!b.classList.contains('on'))b.click()},o);await p.waitForTimeout(100)};
await tool('s');await tap(at(0,10,12));await tool('f');await tap(at(1,10,12));await p.evaluate(()=>{[...document.querySelectorAll('#list button,#crow button')].find(b=>b.textContent==='+ New course').click();document.querySelector('#n_ok').click()});await p.waitForTimeout(300);await idle();
await p.evaluate(()=>__mt.setMode('r'));await p.waitForTimeout(400);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const rts=()=>p.evaluate(()=>__in.R().filter(r=>r.auto).map(r=>({t:r.st&&Math.round(r.st.time),bad:!r.st||r.st.invalid,x:(r.pts.find((q,i)=>i&&__in.jump(r.pts[i-1],q))||[0])[0]})).sort((a,b)=>a.t-b.t));
const west=x=>x<at(0,10,0)[0]&&x>at(0,0,0)[0],mid=x=>x>at(0,20,0)[0]&&x<at(0,36,0)[0];
let s=await S(),R=await rts();ok('RouteLab links two, the third has no partner',s.n===2&&!s.mine&&s.loose===2,s);ok('fastest by the west stairs',R.length&&west(R[0].x)&&!R[0].bad,R);
ok('Stairs button in Routes',await p.evaluate(()=>getComputedStyle(document.querySelector('#stb')).display!=='none'));
if(phone)await p.evaluate(()=>document.querySelector('#stb').click());else await p.click('#stb');await p.waitForTimeout(300);ok('says what to do',/stairs to link them/.test(await info())&&/2 staircases without a link/.test(await info()),await info());await shot('on');
ok('no Undo of what was done before',!await p.evaluate(()=>[...document.querySelectorAll('#mbtn button')].some(b=>b.textContent==='Undo')));
await tap(at(0,25,6));ok('first one chosen',/Now (tap|click) the same stairs/.test(await info()),await info());await tap(at(1,31,26));await idle();s=await S();ok('linked by hand',s.n===3&&s.mine===1&&!s.loose,s);await shot('linked');
await tap(at(0,5,22));ok('a linked one can be removed',/To move the link/.test(await info()),await info());await shot('sel');ok('Remove link',await bar('Remove link'));await p.waitForTimeout(300);await idle();s=await S();R=await rts();
ok('removed, and not put back by RouteLab',s.n===2&&s.cut===2&&!s.loose,s);ok('routes no longer use it',R.length&&R.every(r=>!west(r.x)&&!r.bad)&&mid(R[0].x),R);
await bar('Undo');await p.waitForTimeout(400);await idle();s=await S();R=await rts();ok('Undo brings it back, routes too',s.n===3&&!s.cut&&west(R[0].x),[s,R]);
await p.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'y',ctrlKey:true,bubbles:true})));await p.waitForTimeout(400);await idle();s=await S();ok('Redo',s.n===2&&s.cut===2,s);
// move: the east stairs lead to the west ones above
await tap(at(0,45,22));await tap(at(1,5,22));await idle();s=await S();R=await rts();ok('moved to other stairs',s.mine===2&&s.n===2&&s.bad===0,s);ok('routes follow the moved link',R.length&&R.every(r=>!r.bad),R);
// places without a symbol
await tap(at(0,15,28));await tap(at(0,20,28));ok('not on the same floor',(await S()).mine===2);await tap(at(1,15,28));await idle();s=await S();ok('two places without a symbol',s.mine===3&&s.n===3,s);
await bar('Done');ok('Done closes the bar',!await info());
// kept
await p.waitForTimeout(700);const kept=await p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('wcdviewer.routes.'));return JSON.parse(localStorage.getItem(k)).st.length});ok('kept with the routes',kept===s.st,[kept,s.st]);
await p.evaluate(()=>document.querySelector('#stb').click());await p.waitForTimeout(200);await bar('Back to automatic links');await p.waitForTimeout(300);await idle();s=await S();ok('back to the automatic links',s.n===2&&!s.st&&!s.cut,s);
await p.keyboard.press('Escape');ok('Esc closes',!await info());
if(!await p.evaluate(()=>!!document.querySelector('#inE')))await p.evaluate(()=>{const b=document.querySelector('#tglA');if(!b.classList.contains('on'))b.click();else [...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Analysis').click()});await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('#inE').click());await p.waitForTimeout(300);ok('the button in Analysis opens it',!!await info()&&(!phone||await p.evaluate(()=>getComputedStyle(document.querySelector('#mbar')).display!=='none')));
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);ok('closed in another tab',!await info());
// saved by a RouteLab whose search was not as good yet: a leg noted as impossible is searched again by itself, once
const old=()=>p.evaluate(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('wcdviewer.found.'))||'wcdviewer.found.'+Object.keys(localStorage).find(k=>k.startsWith('wcdviewer.routes.')).slice(17),f=k.slice(16),c=__wcdTest.ctls(),q=__wcdTest.seqs()[0][1],a=c[q[0]],b=c[q[1]];
  localStorage.setItem(k,'3');localStorage.setItem('wcdviewer.nofind.'+f,JSON.stringify([[q[0]+'>'+q[1],a.x,a.y,b.x,b.y].join()]));const R=__in.R();R.splice(0,R.length);__in.again();return k});
const fk=await old();await p.waitForTimeout(300);await idle();await p.waitForTimeout(300);const up=await p.evaluate(k=>[localStorage.getItem(k),__in.R().filter(r=>r.auto).length,localStorage.getItem(k.replace('found','nofind'))],fk);ok('a leg that an older version gave up is found by itself',up[0]==='5'&&up[1]>0&&!/>/.test(up[2]||''),up);
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})()
