// t65.js: a map with an empty part in a symbol, and .wcd controls that carry something for five canvases. Made-up bytes, no browser and no map of your own.
const fs=require('fs'),src=fs.readFileSync(__dirname+'/../../app.src.html','utf8');let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const cut=(a,z)=>{const i=src.indexOf(a),j=src.indexOf(z,i);if(i<0||j<0)throw new Error('not found: '+a);return src.slice(i,j)};
const window={WCD:{ocadToGeoJson:oc=>{for(const s of oc.symbols)for(const e of s.endSymElements||[])e.coords[0].slice();return [oc.symbols.map(s=>(s.endSymElements||[]).length),oc.objects.length]}}};
const A=new Function('window',cut('const ocadToGeoJson=','\nlet W=0')+cut('function u16(b,i)','\nfunction findOcadStarts')+cut('function find(b,p,','\nfunction swap')+cut('const wPer=','// What a control is in its course')+cut('function wcdProp(','\nfunction parseCondes')+'return {ocadToGeoJson,wPlace,wPer,wcdProp}')(window);
// the map: one empty part and one object without points
const S=[{symNum:1,endSymElements:[{coords:[]},{coords:[[0,0]]}]},{symNum:2}],oc={symbols:S,objects:[{coordinates:[[1,1]]},{coordinates:[]}]};
ok('empty parts are left out',JSON.stringify(A.ocadToGeoJson(oc))==='[[1,0],1]',A.ocadToGeoJson(oc));ok('the symbols of the file are not changed',S[0].endSymElements.length===2&&oc.objects.length===2);
// a control: number, place for each canvas, type
const w=(v,n)=>Array.from({length:n},(_,i)=>v>>>8*i&255),ctl=(n,x,y,t)=>[9,9,0xFF,0xFE,0xFF,0,...w(n,2),...Array.from({length:n},(_,i)=>[...w(i,4),...w(i?0:x,4),...w(i?0:y,4)]).flat(),...w(n,2),...Array.from({length:n},(_,i)=>[...w(i,4),...w(i?0:1,4)]).flat(),t,0,0,0,0,0];
for(const n of [1,5]){const b=Uint8Array.from(ctl(n,-1234,567,4)),m=A.wPlace(b,0);ok(n+' canvas: place and type',m&&(b[m.xy]|b[m.xy+1]<<8|b[m.xy+2]<<16|b[m.xy+3]<<24)===-1234&&b[m.xy+4]+256*b[m.xy+5]===567&&b[m.ty]===4,m)}
ok('something else is no place',!A.wPlace(Uint8Array.from(ctl(5,1,1,0).map((v,i)=>i===20?7:v)),0));
// an entry in a course: the last byte is the map flip
const file=(n,p)=>Uint8Array.from([0xFA,0xFA,0,0,...w(10704,2),...w(n,2),...Array(12*n).fill(0),p]);
for(const n of [0,1,5]){const b=file(n,3);ok(n+' canvas in a course: map flip',A.wcdProp(b,6,b.length)===3&&A.wcdProp(b,6,b.length+1)===0)}
process.exit(bad?1:0);
