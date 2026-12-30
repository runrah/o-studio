// t82.js pc|phone: the indoor symbols are those of the IOF's ISInOM 2027 at their right size, a map with the old ones gets the new ones when it is opened, furniture and
// arrows drawn with one point count in the routes, also when the map was made with the IOF's own file. No map of your own
const T=require('./t.js'),fs=require('fs');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,400))};
const K=100/.7,at=(x,y)=>[(x-20)*K,(y-10)*K],L=(s,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P.map(q=>({x:at(...q)[0],y:at(...q)[1]}))}]}),D=(s,x,y,a=0)=>({s:'isinom:'+s,t:1,x:at(x,y)[0],y:at(x,y)[1],a});
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up symbols');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
const put=async X=>{await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),X);await p.waitForTimeout(100);await p.waitForFunction(()=>__in.closed,null,{timeout:20000})},out=()=>p.evaluate(()=>{const o=__mt.out();return typeof o==='string'?o:new TextDecoder().decode(o)});
const go=(a,b)=>p.evaluate(async([a,b])=>{const R=await __in.routes({x:a[0],y:a[1]},{x:b[0],y:b[1]});return R.map(r=>{const s=__in.look(r.pts);return {t:+s.time.toFixed(1),m:+s.dist.toFixed(1),bad:s.bars.length}})},[a,b]);
const open=async(n,t)=>{await p.evaluate(()=>__mt.flush());await p.open({name:n,mimeType:'application/xml',buffer:Buffer.from(t)});await p.waitForTimeout(500)};
const wid=(t,c)=>+(new RegExp('code="'+c.replace('.','\\.')+'"[^>]*><line_symbol[^>]*line_width="(\\d+)"').exec(t)||[])[1];
const hall=[L('1102',[0,0],[0,4],[40,4],[40,0],[0,0])],a=at(2,2),b=at(38,2);
const E=await out();ok('sizes as in the specification, not enlarged',wid(E,'1102')===800&&wid(E,'1103')===400&&wid(E,'1775')===700,[wid(E,'1102'),wid(E,'1103'),wid(E,'1775')]);
await put(hall);let R=await go(a,b);ok('free way',R.length&&!R[0].bad&&R[0].m<38,R);const free=R[0].t;
await put([...hall,...[.5,1.5,2.5,3.5].map(y=>D('1401.102',20,y,Math.PI/2))]);R=await go(a,b);ok('a row of tables drawn as points closes the way',!R.length||R.every(r=>r.bad),R);
await put([...hall,L('1103',[20,0],[20,1.2]),L('1103',[20,2.8],[20,4]),D('1104.1',20,2,Math.PI/2)]);R=await go(a,b);ok('a door drawn as a point costs time',R.length&&!R[0].bad&&R[0].t>free+.9,[free,R]);
await put([...hall,L('1204.2',[20,0],[20,4])]);R=await go(a,b);ok('the edge of an outdoor passage is closed',!R.length,R);
const way=async()=>[(await go(a,b)).filter(r=>!r.bad).length>0,(await go(b,a)).filter(r=>!r.bad).length>0];
for(const c of ['1771.1','1771.3']){await put([...hall,D(c,20,2)]);const w=await way();ok(c+' only the way it points',w[0]&&!w[1],w)}
// the same arrow as in the IOF's own file, which points the other way when it is not turned
await put([...hall,D('1771.1',20,2)]);{const t=(await out()).replace(/(code=")1771\.1("[\s\S]*?<\/symbol>\s*<symbol type="2")/,(m,x,y)=>x+'1771.100'+y.replace(/(<coords[^>]*>)([^<]*)/g,(m,a,c)=>a+c.split(';').filter(Boolean).map(q=>{const v=q.trim().split(/\s+/);v[0]=-v[0];return v.join(' ')}).join(';')+';'));
 await open('iof.omap',t);await p.waitForTimeout(500);const w=await way();ok('the IOF\'s own arrow points the other way',!w[0]&&w[1],w);
 const oc=await p.evaluate(async()=>{const q=await __nw.ocd();let s='';for(const v of q.b)s+=String.fromCharCode(v);return btoa(s)});await p.open({name:'iof.ocd',mimeType:'application/octet-stream',buffer:Buffer.from(oc,'base64')});await p.waitForTimeout(500);const v=await way();ok('and still does as .ocd',!v[0]&&v[1],v)}
// an old map: objects keep their symbols, the symbols are new, an edited one stays, colours laid on top stay on top
{const t=require('./old-indoor-symbols.js'),look=()=>p.evaluate(()=>({n:__mt.MD.n,s:__mt.MD.syms.length,k:Array.from({length:__mt.MD.n},(_,i)=>{const o=__mt.MD.obj(i);return o.s+':'+o.t}).join(' ')}));
 await open('old.omap',t);const s=await look(),want=[...t.matchAll(/<object [^>]*symbol="(\d+)"/g)].map(m=>new RegExp('id="'+m[1]+'" code="([^"]*)"').exec(t)[1]).join();ok('every object keeps its symbol',s.n>60&&s.k.replace(/:\d/g,'').replace(/ /g,',')===want,{n:s.n,s:s.s});const N=await out();ok('new sizes',wid(t,'1102')===1200&&wid(N,'1102')===800,wid(N,'1102'));
 const u=t.replace(/(code="1107"[^>]*><point_symbol[^>]*inner_radius=")\d+/,'$1999').replace(/ priority="(\d+)"/g,(m,v)=>' priority="'+(+v+1)+'"').replace(/\b(color|inner_color|outer_color)="(\d+)"/g,(m,a,v)=>a+'="'+(+v+1)+'"').replace(/(<colors[^>]*>)/,'$1<color priority="0" name="Course purple" c="0.2" m="1" y="0" k="0" opacity="1"><cmyk method="custom"/></color>');
 await open('old2.omap',u);const q=await look(),M=await out();ok('an edited symbol and a colour of its own stay',q.k===s.k&&q.s===s.s+1&&/inner_radius="999"/.test(M)&&/priority="0" name="Course purple"/.test(M),[q.s,s.s]);
 await open('new.omap',N);ok('a new map is left alone',(await out())===N)}
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
