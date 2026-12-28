// t32.js <map file> [phone]: hide, protect and edit a symbol; the edited map saved and opened again. Prints numbers only, no names from the map
const T=require('./t.js'),fs=require('fs');(async()=>{const file=process.argv[2],phone=process.argv[3]==='phone',p=await T.start({phone});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,300))},ev=(f,a)=>p.evaluate(f,a),w=n=>p.waitForTimeout(n||80);
await p.open(file);await ev(()=>__mt.setMode('m'));await w(300);
// the most used line and area symbols, a point symbol, and one that is made of several parts
const K=await ev(()=>{const M=__mt.MD,n={};for(let i=0;i<M.n;i++){const k=M.symOf(i);n[k]=(n[k]||0)+1}const S=Object.keys(n).filter(k=>M.by[k]&&!M.by[k].hid&&!/^7/.test(k)).sort((a,b)=>n[b]-n[a]),I=k=>__mt.symInfo(k),f=(t,g)=>S.find(k=>M.by[k].t===t&&(!g||g(I(k))));
  return {n,line:f(2,q=>q.parts.length&&q.cols.length),dash:f(2,q=>q.parts.some(a=>a.L.some(l=>/Gap/.test(l[1])))),area:f(3,q=>q.parts.length===1&&!q.cols.length&&!q.parts[0].L.length&&!q.size),hatch:f(3,q=>q.parts.some(a=>a.L.length)),point:f(1,q=>q.size),multi:f(2,q=>q.cols.length>1||q.parts.length>1)}});
console.log(Object.entries(K).filter(q=>q[0]!=='n').map(([k,v])=>k+':'+(v?K.n[v]:'-')).join(' '));
const els=k=>ev(k=>{const M=__mt.MD,s=new Set();for(let i=0;i<M.n;i++)if(M.symOf(i)===k)s.add(String(i));return [...document.querySelectorAll('#mapwrap [o]')].filter(e=>s.has(e.getAttribute('o'))).map(e=>[getComputedStyle(e).display==='none',e.getAttribute('style')||'',e.getAttribute('stroke-width')||'',e.getAttribute('stroke')||'',e.getAttribute('fill')||'',e.parentNode.getAttribute('c'),e.outerHTML.length].join('|')).sort()},k);
const whole=()=>ev(()=>{const L=[...document.querySelectorAll('#mapwrap g[c]')].map(g=>g.getAttribute('c')+':'+[...g.children].map(e=>e.outerHTML.replace(/ class="[^"]*"/,'').replace(/url\(#om\d+\)/g,'url')).sort().join('')).filter(s=>!/:$/.test(s)).sort().join('\n');let h=0;for(let i=0;i<L.length;i++)h=(h*31+L.charCodeAt(i))|0;return L.length+':'+h});
const pick=t=>p.locator('#mdrop button',{hasText:t}).click(),menu=async k=>{await ev(k=>__mt.symMenu(k,400,200),k);await w()};
const w0=await whole();
// ---- hide
await menu(K.line);ok('the list opens with a heading',await p.locator('#mdrop.on .mdt').count()===1&&await p.locator('#mdrop button').count()===5,await p.locator('#mdrop button').count());if(!phone)await p.screenshot({path:'shots/S_menu.png'});
await pick('Hide');await w();const E=await els(K.line);ok('hidden in Map',E.length>0&&E.every(e=>e.startsWith('true')),E.length);
ok('it cannot be selected',await ev(k=>{const M=__mt.MD;for(let i=0;i<M.n;i++)if(M.symOf(i)===k){const o=M.obj(i);if(!o||!o.p)continue;const a=o.p[0].n[0];return !__mt.hits(a.x,a.y,20).some(r=>__mt.symOfRef(r)===k)}},K.line));
await ev(()=>__mt.setMode('c'));await w();ok('shown in Courses',(await els(K.line)).every(e=>e.startsWith('false')));await ev(()=>__mt.setMode('m'));await w();ok('hidden again in Map',(await els(K.line)).every(e=>e.startsWith('true')));
ok('nothing to save',!await ev(()=>__mt.dirty()));
await p.open(file);await ev(()=>__mt.setMode('m'));await w(300);ok('remembered for this map',await ev(k=>__mt.hidS.join()===k,K.line));
await ev(k=>__mt.choose(k),K.line);await w();ok('choosing it shows it',await ev(()=>!__mt.hidS.length)&&(await els(K.line)).every(e=>e.startsWith('false')));await p.keyboard.press('Escape');await p.keyboard.press('e');
// ---- protect
const at=await ev(k=>{const M=__mt.MD;for(let i=0;i<M.n;i++)if(M.symOf(i)===k){const o=M.obj(i);if(o&&o.p){const a=o.p[0].n[0];return [a.x,a.y,i]}}},K.line),has=()=>ev(([a,b,i])=>__mt.hits(a,b,20).includes('b'+i),at);
ok('can be selected',await has());await menu(K.line);await pick('Protect');await w();ok('protected: not',!await has()&&await ev(()=>__mt.proS.length===1));
await menu(K.line);await pick('Select all of them');await w();ok('nor all of them',await ev(()=>!__mt.sel.length));await menu(K.line);await pick('Protect');await w();ok('and free again',await has());
// ---- the list of symbols
if(!phone){await p.keyboard.press('s');await w(200);const c=p.locator('.msy[data-k="'+K.line+'"]').first();await c.scrollIntoViewIfNeeded();await c.click({button:'right'});await w();ok('right click in the list',await p.locator('#mdrop.on .mdt').count()===1);await pick('Protect');await w(200);ok('a lock on it',await p.locator('.msy[data-k="'+K.line+'"] .bdg').count()>0);await menu(K.area);await pick('Hide');await w(200);await p.screenshot({path:'shots/S_list.png'});
  await p.locator('.syst button',{hasText:'Show all'}).click();await p.locator('.syst button',{hasText:'Unprotect'}).click();await w();ok('all shown and free',await ev(()=>!__mt.hidS.length&&!__mt.proS.length)&&await p.locator('.syst').count()===0);
  // round menu on an object
  const q=await ev(([x,y])=>{const v=__mt.scr(x,y),r=document.querySelector('#stage').getBoundingClientRect();return [v.x+r.x,v.y+r.y]},at);
  await ev(([x,y])=>__mt.at(x,y),at);await w(400);const s=await ev(([x,y])=>{const v=__mt.scr(x,y),r=document.querySelector('#stage').getBoundingClientRect();return [v.x+r.x,v.y+r.y]},at);await p.mouse.click(...s,{button:'right'});await w(150);await p.screenshot({path:'shots/S_ring.png'});ok('not in the round menu',await p.locator('#qm').count()===1&&await p.locator('#qm [data-q="syms"]').count()===0);await p.keyboard.press('Escape');await menu(K.line);await p.keyboard.press('Escape');ok('Escape closes it',await p.locator('#mdrop.on').count()===0)}
ok('drawing as at the start',await whole()===w0);
// ---- edit in the window
await ev(k=>__mt.symEdit(k),K.line);await w(150);await p.screenshot({path:'shots/S_edit.png'});const was=await p.inputValue('#se_n0');await p.fill('#se_n0','0.9');await w();await p.click('#se_x');await w();ok('Cancel changes nothing',await whole()===w0&&!await ev(()=>__mt.dirty()));
await ev(k=>__mt.symEdit(k),K.line);await w();await p.fill('#se_n0','x');await w();ok('a wrong number is refused',await p.isDisabled('#se_ok'));await p.fill('#se_n0','0.9');const c0=await p.inputValue('#se_c0'),c1=await ev(()=>{const s=document.querySelector('#se_c0');return [...s.options].map(o=>o.value).find(v=>v!==s.value)});await p.selectOption('#se_c0',c1);await p.fill('#se_nm','Test name');await w();await p.screenshot({path:'shots/S_edit2.png'});const e0=await els(K.line);await p.click('#se_ok');await w(200);const e1=await els(K.line);
ok('the objects are drawn anew',e1.length>0&&e1.join()!==e0.join(),[e0[0],e1[0],was,c0,c1]);ok('name',await ev(k=>__mt.MD.by[k].name==='Test name',K.line));ok('now there is something to save',await ev(()=>__mt.dirty()));
await p.keyboard.press('Control+z');await w(200);ok('undo: as at the start',await whole()===w0&&!await ev(()=>__mt.dirty()));await p.keyboard.press('Control+y');await w(200);ok('redo',(await els(K.line)).join()===e1.join());
// ---- all kinds at once, saved and opened again
const SE=await ev(K=>{const se={},cols=k=>__mt.symInfo(k),any=(k,c)=>{const S=[...new Set(Object.values(K).filter(v=>typeof v==='string').flatMap(q=>__mt.symInfo(q).cols))];return S.find(v=>v!==c)};
  for(const [t,k] of Object.entries(K)){if(t==='n'||!k||se[k])continue;const I=cols(k),e={};if(t==='area'||t==='multi')e.col={[I.cols[0]]:any(k,I.cols[0])};if(I.parts.length){e.n={};for(const q of I.parts)for(const [f,,v] of q.L)e.n[f]=Math.round(v*1.5)}if(I.size)e.f=1.5;if(t==='point')e.name='Edited point';se[k]=e}return se},K);
await ev(se=>__mt.setSe(se),SE);await w(400);const look=()=>ev(ks=>ks.map(k=>{const I=__mt.symInfo(k);return [k,__mt.MD.by[k].name,I.cols,I.parts.map(q=>q.L.map(l=>l[2])),I.size]}),Object.keys(SE)),w1=await whole();ok('all kinds edited',w1!==w0);await p.screenshot({path:'shots/S_all.png'});
const T0=Date.now(),buf=Buffer.from(await ev(async()=>{const b=__mt.bytes();let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)}),'base64');console.log('saved',buf.length,Date.now()-T0,'ms');
const kind=await ev(()=>__mt.kindOf()),f='/tmp/m/out_sym.'+kind;fs.writeFileSync(f,buf);const info0=await look();
await p.evaluate(()=>localStorage.clear());await p.open(f);await ev(()=>__mt.setMode('m'));await w(400);const w2=await whole();
const info1=await look();for(const [i,q] of info1.entries()){const e=SE[q[0]],o=info0[i],m=c=>e.col&&e.col[c]!==undefined?e.col[c]:c,want=[...new Set(o[2].map(m))].sort().join(),nums=o[3].flat().map(v=>Math.round(v*1.5)).join();ok('read back '+(i+1)+': colours, numbers, name',[...q[2]].sort().join()===want&&q[3].flat().join()===nums&&(e.name?q[1]===e.name:q[1]===o[1]),q[2].join()===want?undefined:[q[2],want,q[3],nums])}
ok('drawn the same after opening again',w2===w1,[w1,w2]);ok('the edits are in the file, not applied twice',!await ev(()=>__mt.dirty()));
ok('errors',!p.errs.length,p.errs);await p.done();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)})
