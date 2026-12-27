// t37.js pc|phone: private notes on a leg, a control, a course and a place: written, found again, done, deleted, and kept through
// moving, renaming and undo of controls, another name for the map, versions and files. Makes its own map, so it needs none of yours.
const fs=require('fs'),os=require('os'),path=require('path'),T=require('./t.js');(async()=>{const phone=process.argv[2]==='phone',p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c||x===undefined?'':JSON.stringify(x).slice(0,600))},rest=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(8000);
const N=()=>p.evaluate(()=>__notes.list()),S=()=>p.evaluate(()=>__notes.state()),shut=()=>p.evaluate(()=>document.querySelector('#modal').classList.remove('on')),shot=n=>p.screenshot({path:'shots/N_'+n+'_'+(phone?'phone':'pc')+'.png'});
const menu=async(m,t)=>{if(phone&&!await p.isVisible('#menub [data-m='+m+']'))await p.click('#menu');await p.click('#menub [data-m='+m+']');await p.click('#mdrop button:has-text("'+t+'")')};
const write=async t=>{await p.waitForSelector('#nt_t');await p.fill('#nt_t',t);await p.click('#nt_ok');await rest(200)};
const panel=async t=>{if(phone&&!await p.evaluate(()=>document.querySelector('#sheet').classList.contains('open')))await p.click('#dpan');await p.click('#tabs button:has-text("'+t+'")');await rest(200)};
const fold=async()=>{if(phone&&await p.evaluate(()=>document.querySelector('#sheet').classList.contains('open'))){await p.click('#dpan');await rest(200)}};
const at=(x,y)=>p.evaluate(([x,y])=>__mt.S(x,y),[x,y]).catch(()=>null);
await p.evaluate(()=>__nw.open());await p.waitForSelector('#nw.on');await p.fill('#nw_a','55.0, 12.0');await p.click('#nw_ok');await p.waitForFunction(()=>__mt.MD&&__mt.MD.area&&!document.querySelector('#msg').classList.contains('on'));await rest(1200);
const c=(x,y,type=0)=>({x,y,type}),doc={app:'wcd-viewer',v:1,routes:[],edit:{controls:{S1:c(-4000,-3000,1),31:c(-1000,-2000),32:c(2000,0),33:c(-2500,1500),F1:c(1500,3000,4)},courses:[{name:'Long',seq:['S1','31','32','33','F1'],start:'S1',finish:'F1'},{name:'Short',seq:['S1','31','33','F1'],start:'S1',finish:'F1'}]}},dir=fs.mkdtempSync(path.join(os.tmpdir(),'n-'));
const file=async(n,o)=>{const f=path.join(dir,n);fs.writeFileSync(f,JSON.stringify(o));await p.setInputFiles('#jfile',f);await rest(900);await shut()};
await file('a.json',doc);await p.evaluate(()=>__mt.setMode('c'));await p.evaluate(()=>__wcdTest.course(0));await rest(500);await fold();
// a whole course, from the panel
await panel('Notes');ok('the page explains itself when empty',/Write a note to yourself/.test(await p.textContent('#list')));await p.click('#list [data-a=crs]');await write('Too long for juniors');
let L=await N();ok('a note on the course',L.length===1&&L[0].k==='k'&&L[0].name[0]==='Long',L);await fold();
// the leg in leg view
await p.evaluate(()=>document.querySelector('#legc').click());await rest(700);await p.click('#lNext');await rest(300);await p.click('#lNote');await p.waitForSelector('#nt_t');const about=await p.evaluate(()=>[...document.querySelectorAll('#nt_k option')].map(o=>o.textContent));ok('the leg comes first',/^Leg 1 → 2 · Long$/.test(about[0])&&about.length===4,about);await write('Not satisfied with this leg <b>x</b>');await shot('leg');
ok('the button in the leg view shows it',await p.evaluate(()=>document.querySelector('#lNote').classList.contains('has')));ok('and the map',(await p.evaluate(()=>__notes.mk())).length===1);
await p.click('#lNext');await rest(300);ok('not on the next leg',!await p.evaluate(()=>document.querySelector('#lNote').classList.contains('has'))&&!(await p.evaluate(()=>__notes.mk())).length);await p.click('#lExit');await rest(400);
// the tool: a control, a place
const tap=async(x,y)=>{const b=await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect();return [r.left,r.top]});if(phone)await p.touchscreen.tap(b[0]+x,b[1]+y);else await p.mouse.click(b[0]+x,b[1]+y);await rest(250)};
const pos=code=>p.evaluate(c=>{const q=__wcdTest.controls?__wcdTest.controls():null;return q&&q[c]},code);
const scr=async code=>p.evaluate(c=>__notes.at(c),code);
await p.keyboard.press('u');await rest(200);ok('U chooses the tool',await p.evaluate(()=>document.querySelector('#eN').classList.contains('on')));let q=await scr('32');await tap(q.x,q.y);await write('Check the flag in the forest');
L=await N();ok('a note on the control',L.some(n=>n.k==='c'&&n.a==='32'),L);await p.keyboard.press('u');q=await scr('33');await tap(q.x+70,q.y+60);await p.waitForSelector('#nt_t');await write('Is this marsh wet?');L=await N();ok('a note on a place',L.some(n=>n.k==='p'),L);await shot('map');
// a tap on the sign opens it; it can also be hidden
let mk=(await p.evaluate(()=>__notes.mk()));ok('three signs on the map',mk.length===3,mk);await tap(mk.find(m=>1).x,mk[0].y);ok('a tap opens the note',await p.isVisible('#nt_t'));await p.click('#nt_c');
await menu('View','Show my notes');ok('hidden',!(await p.evaluate(()=>__notes.mk())).length);await menu('View','Show my notes');ok('and back',(await p.evaluate(()=>__notes.mk())).length===3);
// controls that move, get another number, go away and come back
const leg=async()=>(await N()).find(n=>n.k==='l'),ctl=async()=>(await N()).find(n=>n.k==='c');
await p.evaluate(()=>__wcdTest.move('32',900,0));await rest(200);ok('follows a control moved 900 m',(await leg()).b==='32'&&(await ctl()).name[1]==='',await ctl());
await p.evaluate(()=>__notes.ren('32','77'));await rest(200);ok('follows a new number',(await leg()).b==='77'&&(await ctl()).a==='77',await leg());
await p.evaluate(()=>__notes.undo());await rest(200);ok('and undo of that',(await leg()).b==='32',await leg());await p.evaluate(()=>__notes.undo());await rest(200);
await p.evaluate(()=>__notes.del('32'));await rest(200);ok('says so when the control is gone',/not there/.test((await ctl()).name[1])&&/not there/.test((await leg()).name[1]),await ctl());await p.evaluate(()=>__notes.undo());await rest(200);ok('and finds it again',(await ctl()).name[1]==='',await ctl());
await p.evaluate(()=>__notes.crs('Long','Longest'));await rest(200);ok('follows a new course name',(await N()).find(n=>n.k==='k').name[0]==='Longest',await N());await p.evaluate(()=>__notes.undo());await rest(200);ok('and undo',(await N()).find(n=>n.k==='k').name[0]==='Long');
// the list: go there, done, text, delete
await panel('Notes');await shot('list');ok('all four in the list',await p.evaluate(()=>document.querySelectorAll('#list .nt').length)===4);ok('text is shown as text',!await p.$('#list .nt b b, #list .tx b'));
await p.click('#list .nt:has-text("Not satisfied") .tx');await rest(900);let s=await S();ok('goes to the leg',s.legView&&s.legView.i===1&&s.mode==='c',s);await p.click('#lExit');await rest(300);
await panel('Notes');await p.click('#list .nt:has-text("marsh") input');await rest(200);ok('done notes are put away',await p.evaluate(()=>document.querySelectorAll('#list .nt').length)===3&&/Show done \(1\)/.test(await p.textContent('#list')));ok('and off the map',(await p.evaluate(()=>__notes.mk())).length===2);
await p.click('#list button:has-text("Show done")');await p.click('#list .nt.dn input');await rest(200);ok('and can come back',await p.evaluate(()=>document.querySelectorAll('#list .nt:not(.dn)').length)===4);
await p.click('#list .nt:has-text("marsh") button');await p.click('#nt_x');ok('one tap does not delete',(await N()).length===4);await p.click('#nt_x');await rest(200);ok('deleted',(await N()).length===3&&(await p.evaluate(()=>__notes.raw())).filter(n=>n.del).length===1);
await fold();await p.evaluate(()=>__wcdTest.course(0));await panel(await p.evaluate(()=>document.querySelector('#etab').textContent));await rest(200);ok('signs in the list of controls',await p.evaluate(()=>document.querySelectorAll('#list .nsg').length)===3);await shot('course');
// what goes out
const priv=/satisfied|juniors|flag in the/;ok('not in the work that versions keep',!priv.test(await p.evaluate(()=>__notes.file())));
const down=async f=>{const [d]=await Promise.all([p.waitForEvent('download'),f()]);const t=path.join(dir,d.suggestedFilename());await d.saveAs(t);return t};
await shut();await p.evaluate(()=>document.querySelector('#saveb').click());await p.waitForSelector('#x_b');
{const om=await down(()=>p.click('#x_m1'));ok('not in the map file',!priv.test(fs.readFileSync(om,'latin1')),om);const x=await down(()=>p.click('#x_s'));ok('not in the course data',!priv.test(fs.readFileSync(x,'utf8')));
 const j=await down(()=>p.click('#x_b'));ok('not in a backup by itself',!priv.test(fs.readFileSync(j,'utf8')));await p.click('#x_n');await shot('save');const k=await down(()=>p.click('#x_b')),o=JSON.parse(fs.readFileSync(k,'utf8'));ok('but when ticked',o.notes&&o.notes.length===3);
 await p.click('#x_ok');await p.evaluate(()=>document.querySelector('#saveb').click());ok('the tick is off again',!await p.isChecked('#x_n'));await p.click('#x_ok');
 // the same map without notes, and the backup with them
 await p.evaluate(()=>{for(const n of __notes.raw())__notes.drop(n.id)});ok('none',!(await N()).length);await file('b.json',o);ok('back from the backup',(await N()).length===3,await N());}
// all versions in a zip, with and without
await menu('File','Versions and sharing');await p.waitForSelector('#vf_all');{const a=await down(()=>p.click('#vf_all'));const {execSync}=require('child_process');const li=f=>execSync('unzip -Z1 "'+f+'"').toString();ok('all versions: without',!/notes\.json/.test(li(a)));await rest(500);await p.click('#vf_n');const b=await down(()=>p.click('#vf_all'));ok('all versions: with when ticked',/notes\.json/.test(li(b)),li(b));await shut();
 await rest(400);await p.evaluate(()=>{for(const n of __notes.raw())__notes.drop(n.id)});await p.setInputFiles('#jfile',b);await rest(1500);await shut();ok('back from the zip',(await N()).length===3,await N())}
// another name, a reload, an old version
await menu('File','Rename');await p.fill('#rn_n','Autumn');await p.click('#rn_ok');await p.waitForFunction(()=>!document.querySelector('#modal').classList.contains('on'));await rest(400);ok('there after renaming',(await N()).length===3);
await p.evaluate(()=>__wcdTest.move('32',5,0));await rest(200);ok('kept under the new name only',await p.evaluate(()=>{const K=Object.keys(localStorage).filter(k=>k.startsWith('wcdviewer.notes.'));return K.length===1&&/autumn/.test(K[0])}));
await p.reload();await rest(500);await p.click('#recent .rr:has(b:text-is("Autumn"))');await rest(2000);await shut();L=await N();ok('there after a reload',L.length===3&&L.every(n=>!n.name[1]),L);
await menu('File','Versions and sharing');await p.waitForSelector('.vrow');await p.click('.vrow [data-a=more]');await rest(200);await p.click('#mbox [data-a=open]');await rest(2500);await shut();ok('an old version shows them too',(await N()).length===3);
// Routes
await p.evaluate(()=>__mt.setMode('r'));await rest(300);await panel('Notes');ok('also in Routes',await p.evaluate(()=>document.querySelectorAll('#list .nt').length)===3);await shot('routes');
await p.evaluate(()=>__mt.setMode('m'));await rest(300);ok('not in the Map tab',!await p.evaluate(()=>document.querySelector('.nmk')));
ok('errors',!p.errs.length,p.errs.slice(0,4));await p.done();fs.rmSync(dir,{recursive:true,force:true});process.exit(bad?1:0)})().catch(e=>{console.log('STOPPED',e.message.slice(0,900));process.exit(1)});
