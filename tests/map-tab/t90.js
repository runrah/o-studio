// t90.js pc|phone: runners per hour on the heat map of an indoor map, the busiest places, and the numbers of a place tapped on. A made-up building, no map of your own
const T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',tag=phone?'phone':'pc',p=await T.start({phone,html:process.env.HTML});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',tag,n,x===undefined?'':JSON.stringify(x).slice(0,600))};
const shot=n=>p.screenshot({path:'shots/Hr_'+tag+'_'+n+'.png'}),K=100/.7,F=[[-25,-40],[-25,10]],m=(f,x,y)=>({x:(F[f][0]+x)*K,y:(F[f][1]+y)*K}),at=(f,x,y)=>{const q=m(f,x,y);return [q.x,q.y]};
const L=(s,...P)=>({s:'isinom:'+s,t:2,p:[{z:false,n:P}]}),A=(s,f,x,y,w,h)=>({s:'isinom:'+s,t:3,p:[{z:true,n:[m(f,x,y),m(f,x+w,y),m(f,x+w,y+h),m(f,x,y+h)]}]}),all=[];
// two floors of 50 x 30 m, stairs in the east; on the lower one a wall across with one doorway, 2 m wide, at x = 25
for(const f of [0,1]){all.push(L('1102',m(f,0,0),m(f,0,30),m(f,50,30),m(f,50,0),m(f,0,0)));all.push(A(f?'1207':'1206',f,44,20,2,4))}
all.push(L('1102',m(0,25,0),m(0,25,14)),L('1102',m(0,25,16),m(0,25,30)));
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.click('#nw [data-k="isinom"]');await p.fill('#nw_n','Made-up hour');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await p.waitForTimeout(500);
await p.evaluate(L=>__mt.setFW(L.map((o,i)=>({...o,id:i+1}))),all);await p.waitForTimeout(200);
const tap=async q=>{const s=await p.evaluate(q=>{const r=document.querySelector('#stage').getBoundingClientRect(),s=__mt.scr(...q);return [s.x+r.left,s.y+r.top]},q);phone?await p.touchscreen.tap(...s):await p.mouse.click(...s);await p.waitForTimeout(400)};
const shut=()=>p.evaluate(()=>{if(document.querySelector('#sheet').classList.contains('open')&&innerWidth<900)document.querySelector('#dpan').click()}),idle=()=>p.waitForFunction(()=>__wcdTest.ed().left===0,null,{timeout:30000});
await p.evaluate(()=>__mt.setMode('c'));await p.waitForTimeout(300);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
const tool=async o=>{await p.evaluate(o=>{const b=document.querySelector('#etools [data-o="'+o+'"]');if(!b.classList.contains('on'))b.click()},o);await p.waitForTimeout(100)};
// start west, 1 east, 2 west, 3 upstairs: through the door east, west, east, and up once
const put=async(f,x,y)=>{await p.evaluate(q=>__wcdTest.zoom(...q,6000),at(f,x,y));await p.waitForTimeout(400);await tap(at(f,x,y))};
await tool('s');await put(0,6,15);await tool('f');await put(1,10,12);await p.evaluate(()=>{[...document.querySelectorAll('#list button,#crow button')].find(b=>b.textContent==='+ New course').click();document.querySelector('#n_ok').click()});await p.waitForTimeout(300);await shut();
await tool('c');await put(0,38,8);await put(0,12,24);await put(1,30,8);await idle();
await p.evaluate(()=>__mt.setMode('r'));await p.waitForTimeout(500);await shut();await p.evaluate(()=>document.querySelector('#zf').click());await p.waitForTimeout(300);
await p.evaluate(()=>__wcdTest.zoom(0,-2200,innerWidth<900?9000:14000));await p.waitForTimeout(300);
const press=async s=>{const b=await p.locator(s).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;if(phone)await p.touchscreen.tap(x,y);else{await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(60);await p.mouse.up()}await p.waitForTimeout(400)};
const look=async q=>{await p.evaluate(q=>__wcdTest.zoom(q[0],q[1]+(innerWidth<900?2500:1500),9000),q);await p.waitForTimeout(400);await tap(q)};
const H=()=>p.evaluate(()=>__in.heat),box=()=>p.evaluate(()=>document.querySelector('#heatL').innerText),near=(a,b,t)=>Math.abs(a-b)<=(t||.01);
await p.evaluate(()=>document.querySelector('#htb').click());await p.waitForTimeout(400);let h=await H();ok('starts with the whole event',h.u==='sum'&&!h.plan&&!h.places,h);await tap(at(0,25,15));ok('no numbers of a place there',!(await H()).here);await p.waitForTimeout(400);
await press('#heatL [data-u=hour]');h=await H();ok('runners per hour, a start every 2 min when none are typed in',h.u==='hour'&&h.plan.typed===false&&/start every 2 min/.test(await box()),[h,await box()]);
// what the routes say: how many times the door is passed in each view, from the routes themselves
const door=h.places.find(q=>!q.stairs&&near(q.x,at(0,25,15)[0],150)&&near(q.y,at(0,25,15)[1],150)),st=h.places.find(q=>q.stairs);
ok('the doorway is the busiest place: 3 x 30 an hour, 60 one way and 30 the other',!!door&&h.places[0].n===door.n&&near(door.n,90)&&near(Math.max(...door.ways),60)&&near(Math.min(...door.ways),30),h.places);
ok('its width',door&&door.shut&&door.w>1.5&&door.w<2.1,door&&door.w);ok('the stairs: 30 an hour, all up',!!st&&near(st.n,30)&&near(st.ways[0],30)&&st.ways[1]===0,st);
ok('places on the map',await p.evaluate(()=>document.querySelectorAll('#ov .heatn').length)>=2);await shot('hour');
await look(at(0,25,15));h=await H();let t=await box();ok('a tap on the doorway',h.here&&near(h.here.n,90)&&/Here: about 90 an hour, 60 east and 30 west\. On average one every 40 s\./.test(t),[h.here,t]);await shot('door');await p.waitForTimeout(400);
await look(at(0,45,22));h=await H();t=await box();ok('a tap on the stairs',h.here&&h.here.stairs&&/These stairs: about 30 an hour, all up/.test(t),[h.here,t]);await p.waitForTimeout(400);
await look(at(0,3,27));t=await box();ok('a tap where nobody runs',/No runners come here/.test(t),t);await p.waitForTimeout(400);
// runners typed in
const runners=async(n,o)=>{await p.evaluate(([n,o])=>{__wcdTest.setNum(0,undefined,n);__wcdTest.goAt(0,o);__wcdTest.zoom(0,-2200,innerWidth<900?9000:14000)},[n,o]);await p.waitForTimeout(300);return H()};
await look(at(0,25,15));h=await runners(300,{iv:1});ok('300 runners, one a minute: 60 x 3 an hour at the most',h.plan.typed&&near(h.here.n,180,2)&&h.plan.len>300,[h.here,h.plan]);ok('about 15 in the busiest 5 minutes',near(h.here.five[0],15,1.5),h.here.five);
h=await runners(20,{iv:2});ok('20 runners: all of them within the hour',near(h.here.n,60,.6)&&h.plan.n===20&&h.plan.len<=60,[h.here,h.plan,await box()]);
h=await runners(100,{iv:0});ok('a mass start: the same hour, a rush in 5 minutes',near(h.here.n,300,3)&&h.here.five[0]>150,h.here);
h=await runners(100,{iv:0,s0:200});ok('a late start does not change it',near(h.here.n,300,3)&&h.here.five[1]>=197,h.here);
h=await runners(120,{iv:1,s0:0});await shot('typed');const tops=[];for(const v of ['fast','rep','all']){await press('#heatL .hv [data-v='+v+']');h=await H();tops.push([h.top,h.places.length])}ok('the three views share one scale',new Set(tops.map(q=>q[0])).size===1&&tops.every(q=>q[1]>0&&q[1]<=5),tops);
await look(at(0,45,22));await shot('stairs');await p.evaluate(()=>{});const all2=await box();ok('a place makes the text shorter',!/Tap a place/.test(all2),all2);await look(at(0,45,22));await press('#heatL [data-u=sum]');await press('#heatL [data-u=hour]');await p.evaluate(()=>__wcdTest.setNum(0,undefined,20));await press('#heatL .hv [data-v=all]');ok('a short event is told',/All 20 runners are through within an hour/.test(await box()),await box());ok('choosing again forgets the place',!(await H()).here&&/Tap a place/.test(await box()));await press('#heatL .hgo');ok('the button opens the runners with start times',await p.evaluate(()=>document.querySelector('#modal').classList.contains('on')&&!!document.querySelector('#ld_a')));await p.click('#ld_ok');await p.waitForTimeout(300);
if(!phone){await p.evaluate(()=>document.body.focus());const b=await p.locator('#heatL').boundingBox();ok('the box fits',b.y+b.height<800,b)}else{const b=await p.locator('#heatL').boundingBox();ok('the box leaves most of the map',b.height<844*.42,b)}
await press('#heatL [data-u=sum]');h=await H();ok('back to the whole event',h.u==='sum'&&!h.places&&!/an hour/.test(await box()),await box());
ok('no errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)})
