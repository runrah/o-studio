// The opening on the start page: plays every time the page is opened, a tap or a key ends it, never with reduced motion or on #about, and the top fits all screens.
// Usage: node t77.js [page]   (needs no map)
const {chromium}=require('playwright-core');require('fs').mkdirSync('shots',{recursive:true});
const page=process.argv[2]||'file://'+require('path').resolve(__dirname,'../../dist/index.html');
(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c||x===undefined?'':JSON.stringify(x))};
  const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium',args:['--no-sandbox']});
  const open=async(w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<900,isMobile:w<900,deviceScaleFactor:w<900?2:1,colorScheme:o.dark?'dark':'light',reducedMotion:o.calm||o.seen?'reduce':'no-preference'});
    if(o.deny)await c.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('denied')}}));
    const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(page+(o.hash||''));await p.waitForSelector('#pick',{state:'attached'});return p};
  const plays=p=>p.evaluate(()=>document.querySelector('#home').classList.contains('play')),done=p=>p.waitForFunction(()=>!document.querySelector('#home').classList.contains('play'),null,{timeout:8000});
  await Promise.all([
    (async()=>{const p=await open(390,844);ok('first visit: it plays',await plays(p));const t=Date.now();await done(p);ok('and ends by itself',Date.now()-t<6000,Date.now()-t);await p.click('#nwNew');ok('the buttons work after it',await p.isVisible('#nw'));
      await p.reload();await p.waitForSelector('#pick');ok('opened again: it plays again',await plays(p));await done(p);ok('no errors',!p.errs.length,p.errs);await p.context().close()})(),
    (async()=>{const p=await open(390,844);await p.touchscreen.tap(195,300);await p.waitForTimeout(50);ok('a tap ends it',!await plays(p));ok('and the tap presses nothing',!await p.isVisible('#nw'));await p.context().close()})(),
    (async()=>{const p=await open(390,844,{deny:1});ok('nothing can be remembered: it plays all the same',await plays(p));await done(p);await p.context().close()})(),
    (async()=>{const p=await open(1440,800);await p.keyboard.press('Escape');ok('a key ends it',!await plays(p));await p.context().close()})(),
    (async()=>{for(const [n,o] of [['reduced motion',{calm:1}],['#about',{hash:'#about'}]]){const p=await open(390,844,o);ok(n+': it does not play',!await plays(p));await p.context().close()}})(),
    (async()=>{for(const [w,h,dark] of [[390,844],[390,664],[360,560],[320,480,1],[740,340],[1440,800],[1440,800,1]]){const p=await open(w,h,{seen:1,dark}),n=w+'x'+h+(dark?' dark':'');
      const m=await p.evaluate(()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]},H=document.querySelector('#home');return {hd:r('#hd'),name:r('#hdA [data-i=scene]'),svg:r('#hdA'),tag:r('#hd p'),btn:r('#pick'),w:innerWidth,over:H.scrollWidth>H.clientWidth}});
      ok(n+' the green goes from edge to edge',m.hd[0]===0&&m.hd[1]===0&&m.hd[2]===m.w&&!m.over&&Math.abs(m.svg[3]-m.hd[3])<1,m);ok(n+' the name, the line and the button do not touch',m.name[1]>4&&m.name[3]<=m.tag[1]&&m.tag[3]<=m.hd[3]&&m.hd[3]<m.btn[1],m);
      await p.screenshot({path:'shots/O_'+n.replace(' ','')+'.png'});await p.context().close()}})(),
    (async()=>{const p=await open(740,340,{seen:1});await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);const m=await p.evaluate(()=>[document.querySelector('#hdA').getBoundingClientRect().height,document.querySelector('#hd').offsetHeight]);ok('a turned phone: the top is drawn again',Math.abs(m[0]-m[1])<1,m);await p.context().close()})(),
  ]);
  await b.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
