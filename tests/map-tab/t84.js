// t84.js <map file>: the arrow keys move what is selected in Map, with Ctrl in small steps. Prints numbers only, no names from the map
const T=require('./t.js');(async()=>{const p=await T.start();let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined||c?'':JSON.stringify(x).slice(0,300))},ev=(f,a)=>p.evaluate(f,a),key=async(k,ms=60)=>{await p.keyboard.press(k);await p.waitForTimeout(ms)},apart=()=>p.waitForTimeout(1700);
await p.open(process.argv[2]);await ev(()=>__mt.setMode('m'));await p.waitForTimeout(300);
const pos=()=>ev(()=>__mt.sel.map(r=>{const o=r[0]==='b'?__mt.MD.obj(+r.slice(1)):__mt.FW.objs.find(o=>o.id===+r.slice(1));return o.p?[o.p[0].n[0].x,o.p[0].n[0].y]:[o.x,o.y]})),d=(a,b)=>a.map((q,i)=>[Math.round((b[i][0]-q[0])*100)/100,Math.round((b[i][1]-q[1])*100)/100]),same=(L,x,y)=>L.every(q=>Math.abs(q[0]-x)<.03&&Math.abs(q[1]-y)<.03);
const n0=await ev(()=>__mt.FW.objs.length);await key('ArrowRight');ok('nothing selected, nothing moved',await ev(()=>__mt.FW.objs.length)===n0&&!await ev(()=>__mt.dirty()));
// one point, one line and one area from the file
await ev(()=>{const M=__mt.MD,S=[];for(const t of [1,2,3])for(let i=0;i<M.n;i++){const o=M.obj(i);if(o&&o.t===t&&(t===1||o.p&&o.p.length)&&M.by[o.s]&&!/^7/.test(o.s)){S.push('b'+i);break}}__mt.sel=S});
const a=await pos();ok('objects of the file selected',a.length===3,a);
await key('ArrowRight');let b=await pos();ok('right: 0.1 mm',same(d(a,b),10,0),d(a,b));await key('ArrowUp');b=await pos();ok('up',same(d(a,b),10,10),d(a,b));
await key('Control+ArrowLeft');await key('Control+ArrowDown');b=await pos();ok('Ctrl: 0.01 mm',same(d(a,b),9,9),d(a,b));ok('one copy of each object',await ev(()=>__mt.FW.objs.length)===n0+a.length&&await ev(()=>__mt.FW.hid.length)===a.length);
await key('Control+z',200);ok('one undo takes the whole run back',await ev(()=>__mt.FW.objs.length)===n0&&!await ev(()=>__mt.dirty()));b=await pos();ok('back where they were',same(d(a,b),0,0),d(a,b));
await key('Control+y',200);b=await pos();ok('redo',same(d(a,b),9,9),d(a,b));
await apart();await key('ArrowLeft');await apart();await key('ArrowLeft');b=await pos();ok('further',same(d(a,b),-11,9),d(a,b));await key('Control+z',200);b=await pos();ok('after a pause it is a change of its own',same(d(a,b),-1,9),d(a,b));
// held down
await apart();b=await pos();const t0=Date.now();await p.keyboard.down('ArrowDown');for(let i=0;i<29;i++)await p.keyboard.down('ArrowDown');await p.keyboard.up('ArrowDown');const ms=Date.now()-t0;ok('held down',same(d(b,await pos()),0,-300),d(b,await pos()));console.log('     30 steps took '+ms+' ms');await key('Control+z',200);ok('and one undo',same(d(b,await pos()),0,0));
// not in a text field, not while drawing, not in the other tabs
await apart();b=await pos();await p.click('#mSym');await p.click('#mFind');await key('ArrowLeft');await key('Control+ArrowLeft');ok('not from the search field',same(d(b,await pos()),0,0));await key('Escape');
await p.click('#menub [data-m="Edit"]');const m=p.locator('#mdrop button',{hasText:'Move with the arrow keys'});ok('in the Edit menu',await m.count()===1&&await m.isEnabled());await p.screenshot({path:'shots/N_menu.png'});await m.click();ok('it says how',/arrow key/.test(await p.textContent('#toast')));await key('ArrowUp');ok('right after the menu',same(d(b,await pos()),0,10),d(b,await pos()));await key('Control+z',200);
await key('d');await p.mouse.click(600,300);await p.waitForTimeout(100);const dr=await ev(()=>!!__mt.draft),s0=JSON.stringify(await ev(()=>__mt.FW.objs));await key('ArrowUp');ok('not while drawing',dr&&JSON.stringify(await ev(()=>__mt.FW.objs))===s0);await key('Escape');await key('Escape');
await ev(()=>__mt.setMode('c'));await p.waitForTimeout(200);const s1=JSON.stringify(await ev(()=>__mt.FW.objs));await key('ArrowUp');await key('Control+ArrowUp');ok('not in Courses',JSON.stringify(await ev(()=>__mt.FW.objs))===s1);
ok('no errors',!p.errs.length,p.errs);console.log(bad?bad+' FAILED':'all ok');await p.done();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)})
