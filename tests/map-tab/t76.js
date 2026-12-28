// t76.js pc|phone: closed-off places on an indoor map in the Map tab: rooms without a door, one-way passages into a dead end, stairs without a link; found while drawing,
// gone after Undo, marked OK. A made-up building, no map of your own
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,420))};
const shot=n=>p.screenshot({path:'shots/Sh_'+tag+'_'+n+'.png'}),K=100/.7; // map units per metre at 1:700
// two floors of 40 x 20 m under each other: a corridor 3 m wide along the bottom, three rooms above it with doors at x = 5, 20 and 35, a door out at the left end
const F=[[-20,-30],[-20,5]],m=(f,x,y)=>({x:(F[f][0]+x)*K,y:(F[f][1]+y)*K}),L=(s,f,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P.map(q=>m(f,...q))}]}),A=(s,f,x,y,w,h)=>({s:'isinom:'+s,t:3,p:[{z:true,n:[m(f,x,y),m(f,x+w,y),m(f,x+w,y+h),m(f,x,y+h)]}]});
const shell=(f,out)=>[out?L('1102',f,[0,2],[0,20],[40,20],[40,0],[0,0],[0,.8]):L('1102',f,[0,0],[0,20],[40,20],[40,0],[0,0]),L('1103',f,[10,3],[10,20]),L('1103',f,[30,3],[30,20])],
  sill=(f,D)=>{const o=[];let a=0;for(const d of D){o.push(L('1103',f,[a,3],[d-.6,3]));a=d+.6}o.push(L('1103',f,[a,3],[40,3]));return o};
const one=shell(0,true).concat(sill(0,[5,20,35])),up=[A('1206',0,14,14,4,4)],down=[A('1207',1,14,14,4,4)],two=shell(1).concat(sill(1,[5,20,35]));
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up closed places');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
const look=async()=>{await p.waitForTimeout(60);await p.waitForFunction(()=>__in.closed,null,{timeout:20000});return p.evaluate(()=>{const e=document.querySelector('#icp');return {L:__in.closed.L.map(q=>[q.k,Math.round(q.m),q.st,q.ok]),pill:e.classList.contains('on')?e.textContent:'',dots:document.querySelectorAll('.icd').length,ms:__in.closed.ms}})};
const put=async O=>{await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),O);await p.evaluate(()=>{__mt.sel=[]});return look()};
let S=await put(one);ok('a whole floor is fine',!S.L.length&&!S.pill&&!S.dots,S);await p.evaluate(()=>document.querySelector('#zf').click());
S=await put(shell(0).concat(sill(0,[5,20,35])));ok('no door out of the building is no error: the ground outside does not count',!S.L.length,S);
S=await put(shell(0,true).concat(sill(0,[5,20])));ok('a room without a door',S.L.length===1&&S.L[0][0]==='in'&&S.L[0][1]>140&&S.L[0][1]<175&&/1 closed-off place$/.test(S.pill)&&S.dots===1,S);await p.waitForTimeout(300);await shot('room');
S=await put(shell(0,true).concat(sill(0,[5,20,35]),[A('1101',0,30,3,10,17)]));ok('a room drawn as closed is no error',!S.L.length,S);
S=await put(shell(0,true).concat(sill(0,[5,20,35]),[L('1775',0,[35.8,2.8],[36,3.4]),L('1103',0,[34,3],[36,3])]));ok('a wall over the door',S.L.length===1&&S.L[0][0]==='in',S);
// one-way passages: along the corridor to the room at its end
const ways=r=>L('1771.2',0,...(r?[[29,1.5],[25,1.5]]:[[25,1.5],[29,1.5]]));
S=await put(one.concat([ways()]));ok('one way into a dead end',S.L.length===1&&S.L[0][0]==='out'&&S.L[0][1]>140,S);await p.waitForTimeout(300);await shot('trap');
S=await put(one.concat([ways(true)]));ok('one way out of a place that nothing leads to',S.L.length===1&&S.L[0][0]==='exit',S);
S=await put(shell(0,true).slice(0,2).concat(L('1103',0,[30,3],[30,9]),L('1103',0,[30,11],[30,20]),sill(0,[5,20,35]),[ways()]));ok('one way round in a loop is fine',!S.L.length,S);
S=await put(shell(0,true).slice(0,1).concat(L('1103',0,[10,3],[10,9]),L('1103',0,[10,11],[10,20]),L('1103',0,[30,3],[30,9]),L('1103',0,[30,11],[30,20]),sill(0,[5,20,35]),[L('1103',0,[12,3],[12,4],[28,4],[28,3]),L('1771.2',0,[16,1.5],[24,1.5])]));
ok('arrows past a door do not shut the small room behind it',!S.L.length,S);
S=await put(one.concat([ways(true),{s:'isinom:1771.1',t:1,...m(0,20,1.5),a:0}]));ok('two passages that meet',S.L.length>=1,S);
// floors
S=await put(one.concat(two));ok('a floor without stairs',S.L.length===1&&S.L[0][0]==='in'&&!S.L[0][2],S);
S=await put(one.concat(two,up,down));ok('stairs link it',!S.L.length,S);
const far=[A('1207',1,31,8,2,2)];S=await put(one.concat(two,up,far));ok('stairs without a partner are named',S.L.length===1&&S.L[0][2],S);
await p.evaluate(([a,b])=>{__in.stL=[{a,b}];__mt.sel=[]},[[m(0,16,16),1],[m(1,32,9),0]].map(([q,u])=>[Math.round(q.x),Math.round(q.y),u]));S=await look();ok('linked by hand with the Stairs tool',!S.L.length,S);
await p.evaluate(()=>{__in.stL=[]});
// a tape along the stairs, and on to a wall: each half leads on to its own half above
const tape=f=>[L('1775',f,[16,13],[16,20]),L('1775',f,[16,13],[10,13])];
S=await put(one.concat(two,up,down,tape(0),tape(1).slice(0,1)));ok('stairs divided by a tape',!S.L.length,S);
// the routes know both halves
{const go=(a,b)=>p.evaluate(async([a,b])=>(await __in.routes(a,b)).map(r=>{const q=__in.look(r.pts);return [q.stairs.filter(s=>s.up).length,q.stairs.filter(s=>!s.up).length,q.bars.length]}),[a,b]),links=()=>p.evaluate(()=>{const L=__in.G.links;return [L.length,L.filter(l=>l.half).length]});
  const nook=m(0,12,17),room=m(0,25,10),over=m(1,25,10),both=one.concat(two,up,down,tape(0),tape(1).slice(0,1)),is=(R,u,d)=>R.length>0&&R.every(r=>!r[2])&&R[0][0]===u&&R[0][1]===d;
  let q=await links();ok('one staircase, a link for each half',q[0]===2&&q[1]===1,q);let R=[await go(nook,over),await go(room,over),await go(nook,room),await go(room,nook)];
  ok('routes over each half, and over both to get around the tape',is(R[0],1,0)&&is(R[1],1,0)&&is(R[2],1,1)&&is(R[3],1,1),R);
  // arrows into the left half: up only
  S=await put(both.concat([14.5,16,18].map(y=>L('1771.2',0,[13,y],[15.8,y]))));R=[await go(nook,over),await go(over,nook)];ok('one-way arrows on one half count for that half only',is(R[0],1,0)&&!R[1].length&&is(await go(over,room),0,1)&&S.L.length===1&&S.L[0][0]==='exit',[R,S.L]);
  await put(both);const E=await p.evaluate(()=>{const l=__in.G.links[0];return [l.a,l.b].map(s=>[Math.round(s.ox??s.x),Math.round(s.oy??s.y),s.up?1:0])});
  await p.evaluate(([a,b])=>{__in.stL=[{a,b}]},E);q=await links();ok('both halves follow a link made by hand',q[0]===2&&q[1]===1,q);await p.evaluate(E=>{__in.stL=E.map(off=>({off}))},E);q=await links();ok('and are removed with it',!q[0],q);await p.evaluate(()=>{__in.stL=[]});
  await put(one.concat(two,up,down));q=await links();ok('whole stairs keep one link',q[0]===1&&!q[1],q)}
S=await put(one.concat(tape(0)));ok('without the stairs the same place is closed',S.L.length===1&&S.L[0][1]<45,S);
// on the screen: the list, OK, delete, Undo
S=await put(shell(0,true).concat(sill(0,[5,20])));if(phone)await p.touchscreen.tap(...await p.evaluate(()=>{const r=document.querySelector('#icp').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}));else await p.click('#icp');await p.waitForTimeout(400);await shot('list');
const li=()=>p.evaluate(()=>[...document.querySelectorAll('[data-shut]')].map(r=>r.innerText.replace(/\s+/g,' ')));let l=await li();ok('the button opens the list',l.length===1&&/No way in · \d+ m².*door missing/.test(l[0]),l);
await p.click('[data-shut]');await p.waitForTimeout(900);ok('a line in the list shows the place',await p.evaluate(()=>{const c=document.querySelector('.icd').getBoundingClientRect();return c.x>0&&c.x<innerWidth&&c.y>0&&c.y<innerHeight&&/No way in/.test(document.querySelector('#toast').textContent)}));await shot('place');
await p.evaluate(()=>document.querySelector('[data-shut] button').click());S=await look();ok('OK: no warning, still in the list',S.L.length===1&&S.L[0][3]&&!S.pill&&!S.dots&&(await li()).length===1,S);
S=await put(shell(0,true).concat(sill(0,[5,20]),[L('1107',0,[1,10],[2,10])]));ok('OK is remembered',S.L.length===1&&S.L[0][3]&&!S.pill,S);await p.evaluate(()=>document.querySelector('[data-shut] button').click());S=await look();ok('OK taken back',!!S.pill&&S.dots===1,S);
await p.evaluate(()=>__mt.del(['f3']));S=await look();ok('looks again after a change',!S.L.length&&!S.pill,S);await p.evaluate(()=>__mt.undo());S=await look();ok('and after Undo',S.L.length===1&&!!S.pill,S);
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);ok('only in the Map tab',await p.evaluate(()=>!document.querySelector('#icp').classList.contains('on')&&!document.querySelector('.icd')));
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
