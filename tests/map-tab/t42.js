// t42.js pc|phone: a control put in between two others: the line dragged to a control or an empty place, a tap on the line, and the + in the course's list. Makes its own map
const fs=require('fs'),os=require('os'),path=require('path'),T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c||x===undefined?'':JSON.stringify(x).slice(0,500))},rest=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(8000);
fs.mkdirSync('shots',{recursive:true});const shot=n=>p.screenshot({path:'shots/I_'+n+'_'+(phone?'phone':'pc')+'.png'});
await p.evaluate(()=>localStorage.setItem('wcdviewer.live','0'));await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.fill('#nw_a','55.0, 12.0');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await rest(1200);await p.evaluate(()=>__mt.setMode('c'));
const c=(x,y,type=0)=>({x,y,type}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'i-')),f=path.join(dir,'x.json');
fs.writeFileSync(f,JSON.stringify({app:'wcd-viewer',v:1,routes:[],edit:{controls:{S1:c(-4000,-3000,1),31:c(-1500,-2000),32:c(2000,-1000),33:c(500,900),F1:c(1500,3000,4)},courses:[{name:'A',seq:['S1','31','32','F1'],start:'S1',finish:'F1',fl:[{c:'31',n:0,t:'f'}]},{name:'B',seq:['S1','33','F1'],start:'S1',finish:'F1'}],obj:{areas:[],bounds:[],marks:[],gaps:[]}}}));
await p.setInputFiles('#jfile',f);await rest(900);await p.evaluate(()=>document.querySelector('#modal').classList.remove('on'));
await p.evaluate(()=>[...document.querySelectorAll('#crow button')].find(b=>b.textContent.startsWith('A')&&b.dataset.k==='0').click());await rest(500);
const b=await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return [r.x,r.y]}),ed=()=>p.evaluate(()=>__wcdTest.ed()),seq=()=>p.evaluate(()=>__wcdTest.seqs()[0][1].join()),n=()=>p.evaluate(()=>Object.keys(__wcdTest.ctls()).length),info=()=>p.textContent('#eInfo'),has=s=>p.evaluate(s=>document.querySelectorAll(s).length,s),say=()=>p.evaluate(()=>(document.querySelector('.legsay')||{}).textContent||''),bar=()=>p.evaluate(()=>document.querySelector('#ebar').classList.contains('on')),labels=()=>p.evaluate(()=>[...document.querySelectorAll('#ovc text,#ov text')].map(t=>t.textContent));
const at=async(x,y)=>{const s=await p.evaluate(([x,y])=>{const s=__mt.scr(x,y);return [s.x,s.y]},[x,y]);return [b[0]+s[0],b[1]+s[1]]},undo=async()=>{await p.evaluate(()=>__wcdTest.undo());await rest(200)},chip=t=>p.click('#ebtn button:has-text("'+t+'")');
const S0='S1,31,32,F1',mid=()=>at(250,-1500),ctl=c=>p.evaluate(c=>__wcdTest.ctls()[c],c);
const cdp=phone&&await p.context().newCDPSession(p),touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]});
const drag=async(a,z,mid)=>{if(phone){await touch('touchStart',a);for(let i=1;i<6;i++)await touch('touchMove',[a[0]+(z[0]-a[0])*i/5,a[1]+(z[1]-a[1])*i/5])}else{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...z,{steps:5})}await rest(80);if(mid)await mid();if(phone)await touch('touchEnd');else await p.mouse.up();await rest(200)},tap=async q=>{if(phone)await p.touchscreen.tap(...q);else await p.mouse.click(...q);await rest(150)};
const n0=await n();ok('opened',await seq()===S0&&n0===5,await seq());
if(phone){await drag(await mid(),[(await mid())[0]+30,(await mid())[1]+60]);ok('a finger that has not chosen the line moves the map',await seq()===S0&&!await has('.legsel'));}
// ---- a tap on the line chooses it
await tap(await mid());ok('the line is chosen',await has('.legsel')===1&&/between 1 and 2/.test(await info()),await info());await shot('line');ok('nothing changed yet',await seq()===S0&&await n()===n0);
if(!phone){await tap(await mid());ok('again: not chosen',!await has('.legsel')&&!await bar())}
// ---- dragged to a control of another course, which is hidden until then
ok('others hidden',!(await labels()).includes('33'));
await drag(await mid(),await at(500,900),async()=>{ok('drag to a control: it says which',await say()==='Use control 33'&&await has('.leguse')===1&&(await labels()).includes('33'),[await say(),await info(),await labels()]);await shot('use')});
ok('used, no new one',await seq()==='S1,31,33,32,F1'&&await n()===n0&&(await ed()).sel==='33'&&(await ed()).at===2,[await seq(),await ed()]);ok('the map flip stays',await p.evaluate(()=>__wcdTest.parts()[0].fl[0].c)==='31');await undo();ok('one undo',await seq()===S0);
if((await ed()).sel)await p.keyboard.press('Escape');await rest(100);
// ---- dragged to an empty place
if(phone)await tap(await mid());await drag(await mid(),await at(300,-2900),async()=>{ok('drag to an empty place: a new one',/^New control \d+$/.test(await say())&&await has('.legnew')===1,await say());await shot('new')});
{const s=(await seq()).split(','),k=s[2],q=await ctl(k);ok('new control in the line',s.length===5&&s[1]==='31'&&s[3]==='32'&&await n()===n0+1&&Math.hypot(q.x-300,q.y+2900)<60,[s,q])}await undo();ok('one undo takes both back',await seq()===S0&&await n()===n0);
if((await ed()).sel)await p.keyboard.press('Escape');
// ---- dragged to its own end: nothing
if(phone)await tap(await mid());{const h=(await ed()).hist;await drag(await mid(),await at(2000,-1000),async()=>ok('its own end: nothing',/Nothing/.test(await say()),await say()));ok('nothing changed',await seq()===S0&&(await ed()).hist===h)}
if(await bar())await p.keyboard.press('Escape');await rest(100);
if(!phone){ // Escape while dragging, and Shift for a box
  const h=(await ed()).hist,m=await mid(),z=await at(300,-2900);await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(...z,{steps:4});await p.keyboard.press('Escape');await p.mouse.up();await rest(150);ok('Escape stops it',await seq()===S0&&(await ed()).hist===h&&(await ed()).on&&!await has('.legsay'));
  await p.keyboard.down('Shift');await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(...z,{steps:4});await rest(60);ok('Shift: a box, also from a line',await has('.edbox')===1&&!await has('.legsay'));await p.mouse.up();await p.keyboard.up('Shift');await rest(100);
  await p.mouse.move(...m);await rest(60);ok('the pointer shows that the line can be dragged',await p.evaluate(()=>document.querySelector('#stage').classList.contains('leg')));await p.mouse.move(...z);await rest(60);ok('and not beside it',!await p.evaluate(()=>document.querySelector('#stage').classList.contains('leg')))}
// ---- the button, then a tap
await tap(await mid());await chip('Insert a control');await rest(100);ok('waits for a tap',/^Between 1 and 2/.test(await info()),await info());
if(!phone){await p.mouse.move(...await at(500,900));await rest(80);ok('shows it before the click',await say()==='Use control 33',await say())}
await tap(await at(500,900));ok('tap on a control uses it',await seq()==='S1,31,33,32,F1',await seq());await undo();
// ---- from the list
if((await ed()).sel)await p.keyboard.press('Escape');if(phone)await p.click('#dpan');await rest(400);ok('a + for every line',await p.locator('#list .ib').count()===3);await shot('list');
await p.locator('#list .ib').nth(2).click();await rest(600);ok('the + chooses the line',/^Between 2 and the finish/.test(await info())&&await bar(),await info());await shot('list2');if(phone)ok('the sheet is out of the way',!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('open')));
await tap(await at(1000,1200));{const s=(await seq()).split(',');ok('tap on an empty place: a new one, last',s.length===5&&s[2]==='32'&&s[4]==='F1'&&await n()===n0+1,s)}await undo();ok('undone',await seq()===S0&&await n()===n0);
await p.locator('#list .ib').first().evaluate(b=>b.click());await rest(500);await chip('Cancel');await rest(100);ok('Cancel',!await bar()&&await seq()===S0);
await p.locator('#list .ib').first().evaluate(b=>b.click());await rest(300);await p.keyboard.press('Escape');await rest(100);ok('Escape',!await bar()&&(await ed()).on);
ok('errors',!p.errs.length,p.errs);await p.done();fs.rmSync(dir,{recursive:true});console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)})
