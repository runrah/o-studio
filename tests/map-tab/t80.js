// t80.js pc|phone: dynamic map flips on indoor maps. Two made-up buildings, one on each side of the map, with passages between them. Points (1720) with the same number belong
// together, a leg may go through the other building, links by hand, the notes in the Map tab, and the two sides in print. No map of your own
const T=require('./t.js'),fs=require('fs'),{execFileSync}=require('child_process');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,420))};
const shot=n=>p.screenshot({path:'shots/Fl_'+tag+'_'+n+'.png'}),K=100/.7; // map units per metre at 1:700. The drawing is moved to the middle of the sheet
const X=x=>(x-55)*K,Yy=y=>(y-20)*K;
// building A (left) is cut in three by walls without doors: from one part to the next one has to run through B. The passages (4 m wide) end open, as they are cut on a real map
const L=(s,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P.map(([x,y])=>({x:X(x),y:Yy(y)}))}]}),D=(x,y,n=1)=>({s:'isinom:1720'+(n>1?'.'+n:''),t:1,x:X(x),y:Yy(y)});
const A=[L('1102',[0,0],[0,40],[40,40],[40,37]),L('1102',[40,33],[40,22]),L('1102',[40,18],[40,7]),L('1102',[40,3],[40,0],[0,0]),L('1103',[0,13],[40,13]),L('1103',[0,27],[40,27])],B=[L('1102',[80,3],[80,0],[110,0],[110,40],[80,40],[80,37]),L('1102',[80,33],[80,22]),L('1102',[80,18],[80,7]),L('1103',[80,27],[106,27])];
for(const y of [3,7,18,22,33,37]){A.push(L('1102',[40,y],[48,y]));B.push(L('1102',[72,y],[80,y]))}
const Y=[5,20,35],pts=[...Y.map((y,i)=>D(46,y,i+1)),D(74,5),D(74-.45,20.45),D(74+.45,19.55),D(74,35,3)],all=[...A,...B]; // on the right the pair is two single points
const at=(x,y)=>[X(x),Yy(y)];
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up passages');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
const put=async X=>{await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),X);await p.evaluate(()=>{__mt.sel=[]});await p.waitForTimeout(60);await p.waitForFunction(()=>__in.closed,null,{timeout:20000})};
const S=()=>p.evaluate(()=>{const G=__in.G;return {n:G.links.length,flip:G.links.filter(l=>l.flip).length,mine:G.links.filter(l=>l.mine).length,loose:G.loose.length,ns:G.links.map(l=>l.a.n),sides:G.sides?G.sides.n:0}});
const go=(a,b)=>p.evaluate(async([a,b])=>{const R=await __in.routes({x:a[0],y:a[1]},{x:b[0],y:b[1]});return R.map(r=>{const s=__in.look(r.pts);return {t:+s.time.toFixed(1),m:Math.round(s.dist),flips:s.flips.length,st:s.stairs.length,bad:s.bars.length,x:Math.max(...r.pts.map(q=>q[0]))}})},[a,b]);
await put([...all,...pts]);await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(400);await shot('map');
let s=await S();ok('three passages, by the number of points',s.n===3&&s.flip===3&&!s.loose&&s.ns.sort().join()==='1,2,3',s);
const shut=()=>p.evaluate(()=>{const c=__in.closed;return c&&{n:c.L.filter(q=>!q.ok).length,flips:c.flips,un:c.un}});s=await shut();ok('Map tab: passages count as a way in',s&&s.n===0&&s.flips===3&&s.un===0,s);
let R=await go(at(10,6),at(10,20));ok('same building, through the other one: two flips',R.length&&R.every(r=>!r.bad&&!r.st)&&R[0].flips===2&&R[0].x>X(80),R);ok('the flips are not metres',R[0].m<110,R[0]);
R=await go(at(10,6),at(100,20));ok('from one building to the other',R.length&&R[0].flips===1&&!R[0].bad,R);
R=await go(at(10,20),at(10,6));ok('and back',R.length&&R[0].flips===2,R);
{const A2=[...A.slice(0,4),...A.slice(6),L('1103',[0,9],[40,9]),L('1103',[0,30],[40,30])],B2=[...B.filter(o=>o.s!=='isinom:1103'),L('1103',[80,13],[95,13]),L('1103',[95,13],[95,40])]; // the lowest passage leads to a room of its own
 await put([...A2,...B2,...pts]);R=await go(at(10,4),at(10,35));ok('no way through walls',!R.length,R);R=await go(at(10,20),at(10,35));ok('but where the rooms hang together',R.length&&R[0].flips===2,R)}
// four flips on one leg
{const A3=[L('1102',[0,0],[0,60],[40,60],[40,0],[0,0]),...[10,20].map(y=>L('1103',[0,y],[40,y]))],B3=[L('1102',[80,0],[80,60],[120,60],[120,0],[80,0]),L('1103',[80,15],[120,15])]; // closed rooms, points inside
 await put([...A3,...B3,D(35,5,1),D(85,5,1),D(35,13,2),D(85,12,2),D(35,18,3),D(85,18,3),D(35,30,4),D(85,30,4)]);s=await S();R=await go(at(5,5),at(5,40));ok('four flips on one leg',s.flip===4&&R.length&&R[0].flips===4&&!R[0].bad,[s,R])}
// drawn with the mouse or a finger: the symbol from the list, one point on each side; then saved and opened again
await put(all);await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
{const pick=await p.evaluate(()=>{if(!document.querySelector('.msy'))document.querySelector('#dpan')&&document.querySelector('#dpan').click();const b=[...document.querySelectorAll('[title],[aria-label]')].filter(e=>/1720\.2/.test((e.title||'')+(e.getAttribute('aria-label')||'')));if(b[0])b[0].click();return b.length});await p.waitForTimeout(300);
 const press=async q=>{const s=await p.evaluate(q=>{if(innerWidth<900&&document.querySelector('#sheet').classList.contains('open'))document.querySelector('#dpan').click();const r=document.querySelector('#stage').getBoundingClientRect(),s=__mt.scr(...q);return [s.x+r.left,s.y+r.top]},q);phone?await p.touchscreen.tap(...s):await p.mouse.click(...s);await p.waitForTimeout(500)};
 await press(at(46,20));await press(at(74,20));await p.waitForTimeout(900);s=await S();ok('drawn on the screen',pick>0&&s.flip===1&&!s.loose,[pick,s]);await shot('drawn')}
await put([...all,...pts]);
{const O=await p.evaluate(()=>{const o=__mt.out();return typeof o==='string'?o:new TextDecoder().decode(o)});await p.evaluate(()=>__mt.flush());await p.open({name:'again.omap',mimeType:'application/xml',buffer:Buffer.from(O)});s=await S();ok('saved and opened again',s.flip===3&&!s.loose,s);await p.evaluate(()=>__mt.setMode('m'));await p.waitForTimeout(300)}
// something missing
await put([...all,...pts.slice(0,6)]);s=await S();const u=await shut();ok('a point without a partner is named',s.flip===2&&s.loose===1&&u.un===1&&u.n>=1,[s,u]);await shot('missing');
await put([...all,...pts,D(105,5)]);s=await S();ok('three places with the same number: not guessed',s.flip===2&&s.loose===3,s);
await put([...all,...pts.slice(0,2),...pts.slice(3,6),L('1299',[46,35],[74,35])]);s=await S();R=await go(at(10,35),at(10,20));ok('a line on the map does the same without points',s.flip===3&&R.length&&R[0].flips===2,[s,R]);
// by hand, in Routes
await put(all);s=await S();ok('nothing linked without points',s.n===0,s);
await p.evaluate(()=>__mt.setMode('r'));await p.waitForTimeout(400);const close=()=>p.evaluate(()=>{if(document.querySelector('#sheet').classList.contains('open')&&innerWidth<900)document.querySelector('#dpan').click()});await close();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const tap=async q=>{const s=await p.evaluate(q=>{const r=document.querySelector('#stage').getBoundingClientRect(),s=__mt.scr(...q);return [s.x+r.left,s.y+r.top]},q);phone?await p.touchscreen.tap(...s):await p.mouse.click(...s);await p.waitForTimeout(300)},info=()=>p.evaluate(()=>document.querySelector('#mInfo').textContent),bar=t=>p.evaluate(t=>{const b=[...document.querySelectorAll('#mbtn button')].find(b=>b.textContent===t);if(b)b.click();return !!b},t);
await p.evaluate(()=>document.querySelector('#stb').click());await p.waitForTimeout(300);await tap(at(46,5));ok('asks for the other side',/other floor or side of the map/.test(await info()),await info());await tap(at(74,5));s=await S();ok('a passage by hand',s.flip===1&&s.mine===1,s);await shot('byhand');
await tap(at(46,5));ok('can be made stairs',await bar('It is stairs'));await p.waitForTimeout(300);s=await S();ok('now stairs',s.n===1&&!s.flip,s);await tap(at(46,5));await bar('It is a passage');await p.waitForTimeout(300);await bar('Back to automatic links');await p.waitForTimeout(200);await bar('Done');
// a course: S and 1 in A, 2 in B, 3 in A
await p.evaluate(()=>__mt.setMode('m'));await p.waitForTimeout(300);await put([...all,...pts]);await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(400);await close();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const tool=async o=>{await p.evaluate(o=>{const b=document.querySelector('#etools [data-o="'+o+'"]');if(!b.classList.contains('on'))b.click()},o);await p.waitForTimeout(100)};
await tool('s');await tap(at(8,6));await tool('f');await tap(at(8,35));await p.evaluate(()=>{[...document.querySelectorAll('#list button,#crow button')].find(b=>b.textContent==='+ New course').click();document.querySelector('#n_ok').click()});await p.waitForTimeout(300);await close();await tool('c');await tap(at(20,20));await tap(at(100,10));
await p.waitForFunction(()=>__wcdTest.ed().left===0,null,{timeout:60000});await p.evaluate(()=>{__mt.setMode('r');__wcdTest.enter(0,0)});await p.waitForTimeout(700);await close();await p.waitForTimeout(300);await shot('leg');
const C=await p.evaluate(()=>__in.R().map(r=>[r.key,r.st&&!r.st.invalid,r.st&&r.st.flips.length]));ok('routes on every leg, the first with two flips',['S>31','31>32','32>F'].every(k=>C.some(r=>r[0]===k))&&C.every(r=>r[1])&&C.find(r=>r[0]==='S>31')[2]===2,C);
ok('the label says so',await p.evaluate(()=>/2 map flips/.test(document.querySelector('#stage').textContent)));
// the two sides in print: the start is on the front, the other building on the back
const pdf=async(n,o)=>{const r=await p.evaluate(async o=>{const r=await __wcdTest.pdf(o);let s='';for(const v of r.d)s+=String.fromCharCode(v);return btoa(s)},o),q='shots/fl_'+n+'_'+tag+'.pdf';fs.writeFileSync(q,Buffer.from(r,'base64'));execFileSync('pdftoppm',['-r','70','-png',q,q.slice(0,-4)]);return execFileSync('pdftotext',['-layout',q,'-']).toString().split('\f').slice(0,-1)};
const same={by:'same',paper:'A4',turn:'a',scale:700,num:'n',mid:'course',desc:true,what:'maps'};let P=await pdf('two',{...same,back:'s'});ok('two pages, front and back',P.length===2&&/Side 1 of 2/.test(P[0])&&/Side 2 of 2/.test(P[1]),P.map(t=>t.slice(-160)));
P=await pdf('lay',{...same,by:'own',back:'s'});ok('with a layout too',P.length===2,P.length);P=await pdf('one',{...same,back:'n'});ok('other backs as before',P.length===2&&!/Side 1/.test(P[0]),P.length);
await p.evaluate(()=>{__mt.setMode('c')});await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('#ePr').click());await p.waitForTimeout(400);await p.selectOption('#p_j','s');await p.waitForTimeout(300);ok('the print window offers it',/1 sheet, 2 pages/.test(await p.evaluate(()=>document.querySelector('#p_o').textContent)),await p.evaluate(()=>document.querySelector('#p_o').textContent));await shot('print');
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})()
