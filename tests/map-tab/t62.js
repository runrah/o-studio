// t62.js pc|phone: where a control settles: on ends, bends, crossings and junctions of lines, and on one point of a spur or re-entrant, never just anywhere
// along them. On a made-up map; it needs no map of your own.
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,400))};
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isom"]');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#nw').classList.contains('on'));await p.waitForTimeout(500);
// 1:10 000 or so: 100 units are 1 mm. A ditch with an end, a bend and a path across it; a path on top of a ride; a hill of three contours with a spur
await p.evaluate(()=>{const M=__mt.MD,f=k=>(M.by[k]||M.by[k+'.0']).key,L=[],add=(s,P)=>L.push({id:L.length+1,s:f(s),t:2,p:[{z:false,n:P.map(([x,y])=>({x,y}))}]});
  add('306',[[0,0],[2000,0],[2000,1500]]);add('505',[[800,-900],[800,900]]);add('508',[[-3000,-3000],[-3000,-1000]]);add('505',[[-3005,-3000],[-2995,-2400],[-3005,-1800],[-3000,-1000]]);
  for(const d of [0,300,600]){const w=2500-d;L.push({id:L.length+1,s:f('101'),t:2,p:[{z:true,n:[[-w,3000+d],[-600,2900+d],[-120,2200+d],[0,2100+d],[120,2200+d],[600,2900+d],[w,3000+d],[w,8000-d],[-w,8000-d]].map(([x,y])=>({x,y}))}]})}
  __mt.setFW(L)});
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(600);await p.evaluate(()=>__mt.view({x:-400,y:__mt.flip()-600,w:3200}));await p.waitForTimeout(400);
const D={D:'3.5'},at=(x,y,d)=>p.evaluate(([x,y,d])=>__wcdTest.ct(x,y,d),[x,y,d]),near=(o,x,y,m=1)=>Math.hypot(o.x-x,o.y-y)*o.k<m;const k=(await at(0,0,null)).k,m=v=>v/k;
for(const [n,d] of [['without a description',null],['described as a ditch',D]]){
  for(const [w,x,y] of [['end',0,0],['bend',2000,0],['crossing',800,0]]){const o=await at(x+m(2),y+m(1.5),d);ok(n+': settles on the '+w,near(o,x,y),o)}
  const o=await at(1400,m(1.5),d);ok(n+': stays where it is put between them',near(o,1400,m(1.5),.01),o);ok(n+': says that it is on the ditch, with nothing to centre on',/^on the/.test(o.say)&&!o.alt.length,[o.say,o.alt])}
{const o=await at(1400,m(12),D);ok('beside the ditch: says so, no place to centre on',o.s==='side'&&!o.alt.length&&/no crossing, end/.test(o.say),[o.s,o.say])}
{const o=await at(800,-m(7),D);ok('beside the ditch near the crossing: that is offered',o.s==='off'&&o.alt.length===1,[o.s,o.say,o.alt])}
{const o=await at(-3000+m(1),-2100,null);ok('a path on a ride is no row of junctions',near(o,-3000+m(1),-2100,.01),o)}
// the spur
const S=[];for(const [dx,dy] of [[0,2],[2,1],[-2,1],[0,-2.5],[1.5,-1.5]])S.push(await at(m(dx),2100+m(dy),null));ok('a bend of a contour: always the same point',S.every(o=>near(o,0,2100,.6)),S.map(o=>[o.x,o.y]));
const U=[];for(const [dx,dy] of [[0,2],[2,1],[0,4]])U.push(await at(m(dx),2100+m(dy),{D:'1.2'}));ok('with its description too',U.every(o=>near(o,0,2100,.6)&&o.s==='ok'),U.map(o=>[o.x,o.y,o.s]));
// by hand: a new control put down beside the crossing, and one between
const tool=()=>p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.id==='eC'||/^Control$/.test(b.textContent.trim()));b.click()}),put=async(x,y,dx,dy)=>{const before=await p.evaluate(()=>Object.keys(__wcdTest.ctls()));const s=await p.evaluate(([x,y])=>{const a=__mt.scr(x,y),r=document.querySelector('#stage').getBoundingClientRect();return [a.x+r.x,a.y+r.y]},[x,y]);await (phone?p.touchscreen.tap(s[0]+dx,s[1]+dy):p.mouse.click(s[0]+dx,s[1]+dy));await p.waitForTimeout(400);return p.evaluate(B=>{const c=Object.values(__wcdTest.ctls()).find(c=>!B.includes(c.code));return c&&{x:c.x,y:c.y}},before)};
if(phone)await p.evaluate(()=>{if(document.querySelector('#sheet').classList.contains('open'))document.querySelector('#dpan').click()});
await tool();const a=await put(800,0,5,-4);ok('put down beside the crossing: it stands on it',a&&Math.hypot(a.x-800,a.y)*k<.5,a);
await p.evaluate(()=>{const b=document.querySelector('#eC');if(b&&!b.classList.contains('on'))b.click()});const b=await put(1400,0,0,-6);ok('put down beside the ditch between them: it stays',b&&Math.abs(b.y)*k>.3,b);
ok('no errors',!p.errs.length,p.errs.slice(0,3));await p.done();process.exit(bad?1:0)})()
