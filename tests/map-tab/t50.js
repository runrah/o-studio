// t50.js map: a suggested solution for counterflow is used for real, and must solve it. Needs a map with courses; without routes the legs are straight lines at first
const T=require('./t.js');(async()=>{const p=await T.start({});let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,400))};
await p.open(process.argv[2]);const wait=(n=250)=>p.waitForTimeout(n),mod=()=>p.evaluate(()=>(__wcdTest.mod()||[]).filter(m=>m.ctl&&!m.ok)),L=p.locator('#list');
if(!await p.locator('#m_run').isVisible())await p.click('#tglA');await p.waitForSelector('#m_run',{timeout:20000});await p.click('#m_run');await wait();
await p.fill('#m_min','0');await p.locator('#m_min').dispatchEvent('change');await wait();const all=await mod();await p.fill('#m_min','40');await p.locator('#m_min').dispatchEvent('change');await wait();const n=await mod();
ok('short places are left out',n.length<all.length&&n.every(m=>m.len>=40)&&all.filter(m=>m.len>=40).length<=n.length+3,[all.length,n.length]);
await p.evaluate(()=>__mt.setMode('c'));await wait(500);await p.locator('#tabs button',{hasText:'Check'}).click();await wait(1500);
const t0=Date.now();let used=0,none=0;for(let i=0;i<8&&used<2&&Date.now()-t0<60000;i++){
  const c=L.locator('.rc',{hasText:/^Counterflow at/}).nth(i);if(!await c.count())break;const say=await c.locator('.big').innerText();await c.locator('.rh span').first().click();
  await p.waitForFunction(()=>!document.querySelector('#sg_b')&&document.querySelector('.sgon'),null,{timeout:70000});await wait(200);const on=L.locator('.sgon'),o=on.locator('.sgo').first();
  if(!await o.count()){none++;ok('nothing helps, and it says so',/None of the|no place close by/.test(await on.innerText()));await on.locator('.rh span').first().click();await wait();continue}
  const txt=await o.innerText(),key=say.match(/(\S+) → (\S+)/g).map(s=>s.replace(' → ','>')),be=(await mod()).length;await o.locator('button').click();await wait(1500);await p.waitForFunction(()=>!/Finding routes/.test(document.querySelector('#eHint').textContent),null,{timeout:40000}).catch(()=>{});await wait(300);
  const af=await mod(),num=(txt.match(/whole map: (\d+) → (\d+)/)||[]).slice(1).map(Number);ok('the place is gone after "Use this"',!af.some(m=>key.every(k=>m.legs.includes(k))),txt.split('\n')[0]);ok('as many places as it said',num[1]===af.length&&af.length<=be,[be,num,af.length]);used++;
  await p.screenshot({path:'shots/U_'+used+'.png'});await p.click('#eUn');await wait(800);}
ok('found something to try',used>0,[used,none]);ok('no errors',!p.errs.length,p.errs);console.log(bad?bad+' FAILED':'all ok');await p.done()})()
