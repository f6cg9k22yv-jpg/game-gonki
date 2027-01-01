'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(Number(n).toFixed(3)).toString(), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const S={bg:'#101216',grid:'#343840',text:'#bcc3cc',white:'#f6f7f8',cyan:'#ff9b54',yellow:'#ffd083',stock:'#67666b',stockEdge:'#a4a1a4',green:'#8ce5a6',red:'#ff7777'};
const svg=(body,label)=>'<svg viewBox="0 0 640 320" role="img" aria-label="'+esc(label)+'" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#343840" stroke-width=".7"/></pattern><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#a2a0a0" stroke-opacity=".25" stroke-width="1"/></pattern></defs><rect width="640" height="320" fill="'+S.bg+'"/><rect x="20" y="35" width="600" height="244" fill="url(#grid)"/>'+body+'</svg>';
const text=(x,y,t,fill=S.text,size=13,anchor='start',w=400)=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-family="system-ui,sans-serif" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+w+'">'+esc(t)+'</text>';
const line=(x1,y1,x2,y2,col=S.grid,width=1,dash='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+' stroke-linecap="round"/>';
const circle=(x,y,r,fill,stroke='',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const rect=(x,y,w,h,fill,stroke='',r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const path=(pts,color,w=2,dash='')=>'<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const seg=(a,b,kind='rapid',action='none',label='')=>({a,b,kind,action,label});
function roughPasses(d=40,target=30,length=95,depth=1,allow=.4,zallow=.1,finish=false){let out=[],cur=d;const end=target+allow,home=[2,d+2];function pass(x,l,label){out.push(seg(home,[2,x],'rapid','none','Подвод на Ø'+fmt(x)),seg([2,x],[-l,x],'cut','outer',label),seg([-l,x],[-l,d+2],'rapid','none','Отвод резца'),seg([-l,d+2],home,'rapid','none','Возврат к торцу'))}
let safety=0;while(cur>end+1e-7&&safety++<150){cur=Math.max(end,cur-2*depth);pass(cur,Math.max(0,length-zallow),'Черновая проточка Ø'+fmt(cur));}
if(finish)pass(target,length,'G70: чистовой проход Ø'+fmt(target));
return out}
function modelFor(a,custom=null){
 let d=40,len=100,cut=55,s=[],name=a,finish=30;
 const home=[2,d+4];
 if(custom){({d,free:len,target:finish,cut}=custom);s=roughPasses(d,finish,cut,custom.depth,custom.allow,custom.zallow,true);return{d,len,cut,finish,s}}
 const single=(target=30,l=55)=>[seg(home,[2,target],'rapid','none','Подвод'),seg([2,target],[-l,target],'cut','outer','Рабочая подача'),seg([-l,target],[-l,d+4],'rapid','none','Отвод'),seg([-l,d+4],home,'rapid','none','Возврат')];
 if(a==='rough'){cut=95;s=roughPasses(d,30,95,1,.4,.1,false)}
 else if(a==='finish'){d=30.4;finish=30;cut=95;s=[seg([2,34],[2,30],'rapid','none','Подвод к чистовому диаметру'),seg([2,30],[-95,30],'cut','outer','G70: чистовой проход'),seg([-95,30],[-95,34],'rapid','none','Отвод')]}
 else if(a==='roughSimple'){finish=34;cut=25;s=roughPasses(40,34,25,1,0,0,false)}
 else if(a==='rapid'){s=[seg([12,50],[2,44],'rapid','none','Быстрое перемещение'),seg([2,44],[15,50],'rapid','none','Отвод')]}
 else if(a==='linear'){cut=25;s=single(30,25)}
 else if(a==='home'){s=[seg([-25,44],[2,44],'rapid','none','Промежуточная точка'),seg([2,44],[12,58],'rapid','none','Возврат в референс')]}
 else if(a==='arcCW'||a==='arcCCW'){
 const pts=[];for(let i=0;i<=16;i++){let t=i/16;pts.push([-4-25*t,a==='arcCW'?30+8*Math.sin(t*Math.PI/2):38-8*Math.sin(t*Math.PI/2)])}
 s=[seg(home,[2,pts[0][1]],'rapid','none','Подвод'),seg([2,pts[0][1]],pts[0],'cut','outer','Начало дуги')];for(let i=1;i<pts.length;i++)s.push(seg(pts[i-1],pts[i],'cut','outer',a==='arcCW'?'G02: дуга по часовой':'G03: дуга против часовой'));
 }
 else if(a==='faceCycle'||a==='faceSimple'){d=40;for(let z=-1;z>=-(a==='faceCycle'?7:3);z--){s.push(seg(home,[z,42],'rapid','none','Подвод на торец'),seg([z,42],[z,2],'cut','face','Поперечный проход по X'),seg([z,2],[2,2],'rapid','none','Отвод по Z'),seg([2,2],home,'rapid','none','Возврат'))}}
 else if(a==='contour'){for(let k=0;k<4;k++){let extra=(3-k)*2;const pts=[[2,30+extra],[-20,30+extra],[-40,36+extra],[-62,36+extra]];s.push(seg(home,pts[0],'rapid','none','Подвод по припуску'));for(let i=1;i<pts.length;i++)s.push(seg(pts[i-1],pts[i],'cut','outer','Повторение контура '+(k+1)));s.push(seg(pts.at(-1),[-62,44],'rapid','none','Отвод'),seg([-62,44],home,'rapid','none','Возврат'))}}
 else if(a==='groove'){finish=28;for(const x of [37,34,31,28]){s.push(seg(home,[-22,42],'rapid','none','Позиционирование канавки'),seg([-22,42],[-22,x],'cut','groove','Углубление по X'),seg([-22,x],[-22,42],'rapid','none','Отвод для стружки'))}s.push(seg([-22,42],home,'rapid','none','Возврат'))}
 else if(a==='faceGroove'){for(const z of [-2,-4,-6,-8])s.push(seg(home,[2,26],'rapid','none','Позиционирование'),seg([2,26],[z,26],'cut','facegroove','Углубление канавки вдоль Z'),seg([z,26],[2,26],'rapid','none','Отвод'))}
 else if(a==='drill'){s.push(seg(home,[2,0],'rapid','none','Сверло на оси'));for(const z of [-8,-16,-24,-30])s.push(seg([2,0],[z,0],'cut','drill','Порция сверления'),seg([z,0],[2,0],'rapid','none','Вывод стружки'))}
 else if(a.startsWith('thread')){const targets=a==='threadSingle'||a==='threadVariable'?[37.8]:a==='threadSimple'?[39,38.5]:[29.4,28.9,28.5,28.2,28];if(a==='threadCycle')d=30;finish=targets.at(-1);cut=25;for(const x of targets)s.push(seg([2,d+4],[2,x],'rapid','none','Подвод резьбового резца'),seg([2,x],[-25,x],'cut',a==='threadVariable'?'threadVariable':'thread','Резьбовой проход'),seg([-25,x],[-25,d+4],'rapid','none','Отвод'),seg([-25,d+4],[2,d+4],'rapid','none','Возврат'))}
 return s.length?{d,len,cut,finish,s}:null
}
/* Detailed educational cutaway. Geometry is schematic, X remains a diameter. */
function segmentTimes(m){return m.s.map(q=>q.kind==='cut'?Math.max(.16,Math.hypot((q.b[0]-q.a[0])*.085,(q.b[1]-q.a[1])*.14)):Math.max(.35,Math.hypot((q.b[0]-q.a[0])*.017,(q.b[1]-q.a[1])*.045)))}
function renderMotion(m,t,a){
 t=clamp(t,0,1);
 const origin=575,axis=235,len=m.len,dmax=Math.max(m.d+9,...m.s.flatMap(q=>[q.a[1],q.b[1]])),
       xs=405/Math.max(35,len),ys=106/dmax,X=z=>origin+z*xs,Y=x=>axis-x*ys;
 const steps=segmentTimes(m);
 const duration=steps.reduce((sum,v)=>sum+v,0),samples=201;
 let remaining=t*duration,profile=new Array(samples).fill(m.d),face=new Array(61).fill(0),hole=0,faceGroove=0,threadDepths=[],tool=m.s[0].a,active=m.s[0],activeIndex=0,activeFraction=0,done=[];
 const sampleZ=i=>-len+len*i/(samples-1);
 let passCount=0,passes=m.s.map((q,i)=>{if(q.kind==='cut'&&(i===0||m.s[i-1].kind!=='cut'))passCount++;return passCount});
 const nextPass=i=>passes[i]|| (passCount?1:0);
 function apply(q,f){
  const z=q.a[0]+(q.b[0]-q.a[0])*f,x=q.a[1]+(q.b[1]-q.a[1])*f;tool=[z,x];
  if(q.kind!=='cut'||f<=0)return;
  const lo=Math.min(z,q.a[0]),hi=Math.max(z,q.a[0]);
  if(q.action==='outer')for(let i=0;i<samples;i++){
   const zz=sampleZ(i);if(zz>=lo-len/samples&&zz<=hi+len/samples){
    const u=Math.abs(q.b[0]-q.a[0])<1e-6?f:clamp((zz-q.a[0])/(q.b[0]-q.a[0]),0,f);
    profile[i]=Math.min(profile[i],q.a[1]+(q.b[1]-q.a[1])*u);
   }
  }
  else if(q.action==='groove'){for(let i=0;i<samples;i++)if(Math.abs(sampleZ(i)-q.a[0])<=2.1)profile[i]=Math.min(profile[i],x)}
  else if(q.action==='face'){for(let i=0;i<face.length;i++){let dd=m.d*i/(face.length-1);if(dd>=x)face[i]=Math.min(face[i],z)}}
  else if(q.action==='drill')hole=Math.min(hole,z);
  else if(q.action==='facegroove')faceGroove=Math.min(faceGroove,z);
  else if(q.action==='thread'||q.action==='threadVariable')threadDepths.push({z:Math.min(0,z),diam:x,variable:q.action==='threadVariable'});
 }
 for(let i=0;i<m.s.length;i++){
  let q=m.s[i],f=clamp(remaining/steps[i],0,1);
  if(remaining>0||i===0){apply(q,f);active=q;activeIndex=i;activeFraction=f;done.push({q,f})}
  remaining-=steps[i];if(remaining<=0)break;
 }
 const cutting=active.kind==='cut',complete=t>=.999999,contact=cutting&&!complete&&tool[0]<=0&&tool[0]>=-len&&tool[1]<=m.d+.1;
 const stockX=X(-len),topY=Y(m.d),btm=2*axis-topY;
 const stockPoints=profile.map((v,i)=>[X(sampleZ(i)),Y(v)]);
 const lower=profile.map((v,i)=>[X(sampleZ(i)),2*axis-Y(v)]).reverse();
 if(a==='faceCycle'||a==='faceSimple'){
  const right=face.map((z,i)=>[X(z),Y(m.d*i/(face.length-1))]).reverse();
  const bottomFace=face.map((z,i)=>[X(z),2*axis-Y(m.d*i/(face.length-1))]);
  stockPoints.splice(0,stockPoints.length,[stockX,topY],...right,...bottomFace,[stockX,btm]);lower.length=0;
 }
 const pts=[...stockPoints,...lower].map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ');
 const tx=X(tool[0]),ty=Y(tool[1]),prefix='motion-'+(a==='builder'?'b':'r');
 const url=k=>'url(#'+prefix+k+')';
 let body='<defs>'+
 '<linearGradient id="'+prefix+'stock" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d6d3d0"/><stop offset=".14" stop-color="#93969b"/><stop offset=".44" stop-color="#575b61"/><stop offset=".60" stop-color="#85888c"/><stop offset=".84" stop-color="#46484e"/><stop offset="1" stop-color="#97938f"/></linearGradient>'+
 '<linearGradient id="'+prefix+'steel" x1="0" y1="0" x2="1" y2=".35"><stop stop-color="#77777d"/><stop offset=".45" stop-color="#383b40"/><stop offset="1" stop-color="#929397"/></linearGradient>'+
 '<linearGradient id="'+prefix+'tip"><stop stop-color="#fff1b8"/><stop offset=".38" stop-color="#e1ac55"/><stop offset="1" stop-color="#825b29"/></linearGradient>'+
 '<pattern id="'+prefix+'grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" fill="none" stroke="#353941" stroke-width=".7" opacity=".8"/></pattern>'+
 '<pattern id="'+prefix+'rings" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M1 0V8" stroke="#d3d5d6" stroke-opacity=".22" stroke-width=".8"/></pattern>'+
 '<clipPath id="'+prefix+'stockclip"><polygon points="'+pts+'"/></clipPath>'+
 '<clipPath id="'+prefix+'scene"><rect x="10" y="82" width="740" height="285" rx="9"/></clipPath>'+
 '<marker id="'+prefix+'arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#ffad70"/></marker></defs>';
 body+=rect(0,0,760,440,S.bg,'',0)+rect(14,82,732,285,'#171a20','#424750',10)+rect(15,83,730,283,url('grid'),'',9);
 body+=text(22,24,'ТОКАРНАЯ ОБРАБОТКА · УСЛОВНЫЙ РАЗРЕЗ',S.text,12,'start',750)
       +text(738,24,Math.round(t*100)+'%',S.cyan,13,'end',750);
 const stepLabel=complete?'ОПЕРАЦИЯ ЗАВЕРШЕНА':cutting?(contact?'РАБОЧИЙ ХОД · РЕЗАНИЕ':'РАБОЧАЯ ПОДАЧА'):'ХОЛОСТОЙ ХОД';
 const movementColor=complete?S.green:cutting?S.green:S.cyan;
 body+=rect(18,35,335,33,'#20242a','#3d424b',7)+circle(31,51,4,movementColor)+text(44,56,stepLabel,movementColor,13,'start',700);
 body+=rect(367,35,375,33,'#1d2126','#3d424b',7)+text(383,56,'X '+fmt(tool[1])+' мм',S.white,15,'start',750)+text(554,56,'Z '+fmt(tool[0])+' мм',S.white,15,'start',750);
 body+='<g clip-path="'+url('scene')+'">';
 // Headstock and jaws: shaded steel, jaw ribs and bolts.
 const left=stockX-116,jaw=stockX-37;
 body+=rect(left,128,82,216,url('steel'),'#ada4a0',7)+rect(left+8,145,20,182,'#202329','#737177',4)+rect(jaw-22,151,59,166,'#68666a','#b4aaa1',5);
 for(const yy of [151,292]){body+=rect(jaw-8,yy,55,29,url('steel'),'#828b94',3);for(let i=0;i<5;i++)body+=line(jaw+1+i*7,yy+4,jaw+1+i*7,yy+25,'#343035',2);body+=circle(jaw-10,yy+14,5,'#28242a','#a19a93');}
 body+=rect(left+7,212,29,46,'#a09b98','#4b4541',5);
 // Dashed outline of original blank and current metal profile.
 body+=rect(stockX,topY,origin-stockX,btm-topY,'none','#b4bdc699',0);
 body+='<polygon points="'+pts+'" fill="'+url('stock')+'" stroke="#c5c1c1" stroke-width="1.45"/><g clip-path="'+url('stockclip')+'"><rect x="'+stockX+'" y="'+topY+'" width="'+(origin-stockX)+'" height="'+(btm-topY)+'" fill="'+url('rings')+'"/>';
 const highlights=Array.from({length:5},(_,i)=>{const yy=axis+Math.sin(t*Math.PI*20+i*1.23)*(btm-topY)*.46;return line(stockX,yy,origin,yy,'#f2ede74a',i===0?3:1.5)}).join('');
 body+=highlights+'</g>';
 // Show newly machined surfaces in pale steel, with a darker chip-free step.
 let machined=[];
 for(let i=0;i<samples;i++){if(profile[i]<m.d-.02){machined.push(stockPoints[i]);}else if(machined.length){if(machined.length>1)body+=path(machined,'#e5ede2',2);machined=[];}}
 if(machined.length>1)body+=path(machined,'#e5ede2',2);
 if(hole<0){
  const r=9;
  body+='<path d="M'+origin+' '+(axis-r)+'H'+X(hole)+'L'+(X(hole)-r*.64)+' '+axis+'L'+X(hole)+' '+(axis+r)+'H'+origin+'Z" fill="#0d0f12" stroke="#ffb57d" stroke-width="1.2"/>';
 }
 if(faceGroove<0){for(const yy of [Y(26),axis+(axis-Y(26))])body+=rect(X(faceGroove),yy-4.5,origin-X(faceGroove),9,'#0d0f12','#e8b172',0)}
 if(threadDepths.length){
  let z=0,k=0;
  while(z>Math.min(...threadDepths.map(v=>v.z))&&k++<90){
   const depth=Math.max(...threadDepths.filter(v=>v.z<=z).map(v=>Math.max(0,m.d-v.diam)),0);
   if(depth>0){const px=X(z),h=Math.max(2,depth*ys),pitch=(threadDepths[0].variable?2.8+k*.1:3.2)*xs,base=Math.max(2,pitch*.72);
    body+='<path d="M'+px+' '+topY+'l'+(-base*.5)+' '+h+'l'+(-base*.5)+' '+(-h)+'Z M'+px+' '+btm+'l'+(-base*.5)+' '+(-h)+'l'+(-base*.5)+' '+h+'Z" fill="#0d0f12" stroke="#d3d0ce" stroke-width=".65"/>';
   }z-=threadDepths[0].variable?2.8+k*.1:3.2;
  }
 }
 body+=line(22,axis,735,axis,'#bcc3cc99',1,'9 5')+line(origin,91,origin,358,S.cyan,1.2,'5 5');
 // Target contour and trajectory; keep separate from material removal.
 if(['rough','finish','roughSimple','linear','builder'].includes(a)){
  body+=text(origin-8,btm+20,'Цель Ø'+fmt(m.finish),S.yellow,12,'end',750);
  body+=line(X(-m.cut),Y(m.finish),origin,Y(m.finish),S.yellow,1,'7 5')+line(X(-m.cut),2*axis-Y(m.finish),origin,2*axis-Y(m.finish),S.yellow,1,'7 5');
 }
 for(const q of m.s)body+=line(X(q.a[0]),Y(q.a[1]),X(q.b[0]),Y(q.b[1]),'#9ca7b34a',1.1,q.kind==='rapid'?'5 5':'');
 for(const {q,f} of done){
  const z=q.a[0]+(q.b[0]-q.a[0])*f,x=q.a[1]+(q.b[1]-q.a[1])*f;
  body+=line(X(q.a[0]),Y(q.a[1]),X(z),Y(x),q.kind==='cut'?S.green:S.cyan,q.kind==='cut'?2.0:1.25,q.kind==='rapid'?'5 4':'');
 }
 // Tool styles: tip remains at programmed X/Z (diagram enlarged).
 const poly=(p,fill,stroke)=>'<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.2"/>';
 if(a==='drill'){
  const fl=Math.max(60,Math.min(165,30*xs+16));
  body+=poly([[tx,ty],[tx+12,ty-9],[tx+fl,ty-9],[tx+fl,ty+9],[tx+12,ty+9]],url('steel'),'#c4c4c3');
  for(let i=17;i<fl-6;i+=12)body+=line(tx+i,ty-8,tx+i+7,ty+8,'#26292e',3);
  body+=rect(tx+fl,ty-14,46,28,url('steel'),'#a09a91',3);
 }else if(a==='faceGroove'){
  body+=rect(tx+6,ty-6,79,12,url('steel'),'#969698',2)+rect(tx,ty-4,15,8,url('tip'),'#f5d58f',1);
 }else if(a==='groove'){
  body+=rect(tx-5,ty-68,10,61,url('steel'),'#b5b5b5',2)+rect(tx-6,ty-10,12,10,url('tip'),'#f5d58f',1);
 }else{
  body+=poly([[tx+8,ty-17],[tx+22,ty-61],[tx+39,ty-58],[tx+27,ty-9]],url('steel'),'#b2adab');
  if(a.startsWith('thread'))body+=poly([[tx,ty],[tx+19,ty-15],[tx+5,ty-22]],url('tip'),'#f7dca0');
  else body+=poly([[tx,ty],[tx+20,ty-7],[tx+26,ty-24],[tx+6,ty-19]],url('tip'),'#f7dca0');
  body+=circle(tx+15,ty-12,3,'#756046','#f1d18b',1);
 }
 // Chip curls appear strictly while cutting material, not during rapid/retract.
 if(contact){
  for(let i=0;i<7;i++){
   const u=(t*16+i/7)%1,ex=tx+(8+32*u)*Math.cos(i*1.35+u),ey=ty-8-31*u;
   body+='<path d="M'+ex.toFixed(2)+' '+ey.toFixed(2)+'q'+(6+3*u).toFixed(2)+' -5 7 -1t-4 6" stroke="'+(i%2?'#c9c6be':'#f5bd70')+'" stroke-width="1.6" fill="none" opacity="'+(1-u*.8).toFixed(2)+'" stroke-linecap="round"/>';
  }
  body+=circle(tx,ty,4,'none',S.yellow,1.5);
 }
 body+=circle(tx,ty,2.1,S.yellow);
 // Rotating front-view inset of the stock/chuck; angle follows timeline.
 const cx=65,cy=109,r=30,theta=t*Math.PI*28;
 body+=circle(cx,cy,r+6,'#16191e','#717982',1)+circle(cx,cy,r,'#747477','#b9b8b7',1.3);
 for(let i=0;i<3;i++){const ang=theta+i*Math.PI*2/3;body+='<g transform="translate('+cx+' '+cy+') rotate('+(ang*180/Math.PI)+')">'+rect(-7,-r+1,14,17,'#2d2c2e','#c3b7aa',2)+'</g>';}
 body+=circle(cx,cy,12,'#a1a1a4','#d0d6dc')+circle(cx+6*Math.cos(theta),cy+6*Math.sin(theta),2,S.cyan);
 body+=text(109,100,'Вращение',S.text,12,'start',650)+text(109,115,'вид с торца',S.text,10);
 body+='</g>';
 // Dimension scale and arrows, independent of tool.
 const dimStep=len>300?100:len>130?50:len>60?20:10;
 for(let z=0;z>=-len;z-=dimStep){body+=line(X(z),354,X(z),365,'#828c98',1);body+=text(X(z),386,z===0?'Z0':fmt(z),S.text,12,'middle')}
 body+=line(stockX,350,origin,350,'#a6afb9',1)+text(738,386,'Z, мм',S.text,12,'end');
 body+=text(Math.max(19,stockX-106),351,'ПАТРОН',S.text,11,'start',700);
 const dx=stockX+12;
 if(!(a==='faceCycle'||a==='faceSimple')){
  body+='<line x1="'+dx+'" y1="'+topY+'" x2="'+dx+'" y2="'+btm+'" stroke="#ffad70" stroke-width="1.2" marker-start="'+url('arr')+'" marker-end="'+url('arr')+'"/>'+text(dx+9,axis-8,'Ø'+fmt(m.d),S.white,13,'start',750);
 }
 const zMark=clamp(tool[0],-len,0),idx=Math.min(samples-1,Math.max(0,Math.round((zMark+len)/len*(samples-1)))),currentD=profile[idx];
 const pass=passCount?Math.max(1,nextPass(activeIndex)):0;
 const passStr=passCount?('Проход '+pass+' / '+passCount):'Перемещение';
 body+=rect(14,399,732,30,'#22262d','#3d424b',6)+line(27,414,49,414,S.cyan,2,'5 4')+text(55,418,'Быстро',S.text,11)+line(127,414,149,414,S.green,2)+text(155,418,'Подача',S.text,11)+line(226,414,248,414,S.yellow,1,'5 4')+text(254,418,'Контур',S.text,11)+text(727,418,passStr,S.white,13,'end',750);
 const info={kind:'motion',motion:complete?'Готово':cutting?'Рабочая подача':'Быстрый ход',pass:passStr,x:fmt(tool[1])+' мм',z:fmt(tool[0])+' мм',progress:Math.round(t*100),tool:a==='drill'?'Спиральное сверло':a.startsWith('thread')?'Резьбовой резец':a==='groove'||a==='faceGroove'?'Канавочный резец':'Проходной резец',contact:contact?'Снятие металла':cutting?'Подход к металлу':'Резания нет',step:activeIndex,segments:m.s.length,complete,currentD:fmt(currentD)};
 return{html:'<svg viewBox="0 0 760 440" role="img" aria-label="'+esc(active.label||'Токарная обработка')+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>',note:complete?'Готово. Траектория и итоговая форма показаны на схеме.':(active.label||'Перемещение резца'),info};
}
function modeVisual(a,t){
 let body=text(24,23,'РЕЖИМ СТАНКА',S.text,12,'start',700)+text(615,23,Math.round(t*100)+'%',S.cyan,12,'end',700),note='';
 const state=t<.28?0:t<.62?1:2,phase=t*Math.PI*2;
 const label=(title,sub,val)=>{body+=text(320,100,title,S.white,26,'middle',750)+text(320,130,sub,S.text,14,'middle')+rect(145,155,350,66,'#23272d','#555e68',9)+text(320,196,val,S.cyan,25,'middle',800)};
 if(a==='inch'||a==='mm'){const inch=a==='inch';const w=330;body+=line(130,180,460,180,S.cyan,3);for(let i=0;i<=10;i++){let x=130+i*w/10;body+=line(x,170,x,190,S.text,i%5===0?2:1);if(i%5===0)body+=text(x,212,inch?fmt(i*.1):fmt(i*2.54),S.text,12,'middle')}
 const pos=130+w*t;body+=line(pos,130,pos,195,S.yellow,2)+circle(pos,180,5,S.yellow);body+=text(320,79,inch?'G20 · ДЮЙМЫ':'G21 · МИЛЛИМЕТРЫ',S.white,25,'middle',750)+text(320,109,'Одна физическая длина — разные единицы',S.text,14,'middle')+text(320,251,inch?fmt(t)+' in':fmt(t*25.4)+' мм',S.cyan,24,'middle',700);note=inch?'Одна единица in равна 25,4 мм.':'Координаты отображаются в миллиметрах.'}
 else if(a==='plane'||a.startsWith('offset')||a==='local'||a==='machine'){
 const ix=a.startsWith('offset')?Number(a.slice(6)):0, origin=a==='plane'?450:a==='machine'?100+350*(1-t):a==='local'?450-80*t:450-(ix+1)*12*t;
 body+=rect(110,150,340,72,'#656064','#a8a0a0',1)+rect(110,150,340,72,'url(#hatch)')+rect(78,135,38,103,'#353b43','#838d98');
 body+=line(70,186,575,186,S.text,1,'5 4')+line(100,65,100,252,'#838d98',1,'3 5')+text(104,263,'Машинный ноль',S.text,11)+line(origin,65,origin,252,S.cyan,2,'5 4')+line(origin-18,186,origin+18,186,S.cyan,2)+circle(origin,186,5,S.cyan);
 body+=text(origin+8,80,a==='machine'?'Машинный Z0':'Z0',S.cyan,13)+text(450,240,'Торец',S.text,12,'middle')+text(320,104,a==='plane'?'Плоскость XZ':a==='machine'?'Машинная система':a==='local'?'Локальное смещение':a==='limit'?'G50 · система / ограничение':'Рабочая система №'+(ix+1),S.white,20,'middle',750);
 if(a==='plane'){body+=line(origin,186,origin,186-111*t,S.yellow,3)+line(origin,186,origin+120*t,186,S.yellow,3)+text(origin+12,75,'X +',S.yellow,14)+text(573,204,'Z +',S.yellow,14);note='Для токарной обработки используются оси X и Z.'}
 else note=a==='machine'?'Машинный ноль постоянен; G53 не использует смещение G54.':a==='limit'?'G50 с S ограничивает обороты; адреса X/Z относятся к координатам.':'Ноль смещается, но физическая заготовка остаётся на месте.';
 }
 else if(a==='css'||a==='rpm'||a==='limit'||a.startsWith('spin')||a.startsWith('feed')||a.startsWith('cool')){
 let diam=a==='css'?40-22*t:40, rpm=a==='css'?Math.min(2500,1000*150/(Math.PI*diam)):a==='limit'?Math.min(2500,800+3200*t):a==='spinStop'?Math.round(800*(1-t)):800;
 let angle=(a==='spinCCW'?-1:1)*phase*(a==='spinStop'?2*(1-t*.5):a==='css'?2+2*t:a==='limit'?1+2*t:2);
 const cx=215,cy=165,rad=66*(diam/40);
 body+=circle(cx,cy,rad+12,'#252930','#606b78',3)+circle(cx,cy,rad,'#5b616a','#b5bec8',2);
 for(let i=0;i<8;i++){let z=angle+i*Math.PI/4;body+=line(cx+rad*.35*Math.cos(z),cy+rad*.35*Math.sin(z),cx+rad*.92*Math.cos(z),cy+rad*.92*Math.sin(z),S.yellow,3)}
 body+=circle(cx,cy,8,'#242931',S.text,1)+text(215,261,'Ø '+fmt(diam)+' мм',S.text,14,'middle');
 if(a==='feedMin'||a==='feedRev'){let pos=345+180*t;body+=line(345,195,555,195,S.text,2)+circle(pos,195,6,S.cyan)+text(450,100,a==='feedMin'?'G98 · мм/мин':'G99 · мм/об',S.white,22,'middle',700)+text(450,130,a==='feedMin'?'F160 = 160 мм/мин':'F0.2 = 0,2 мм/об',S.cyan,16,'middle')+text(450,250,fmt(16*t)+' мм · условное время',S.text,12,'middle');note=a==='feedRev'?'За каждый полный оборот резец смещается на F.':'Подача задаётся линейной скоростью за минуту.'}
 else if(a.startsWith('cool')){let on=a==='coolOn'?t>.16:t<.62;body+=path([[365,80],[365,110],[320,145]],S.text,7);if(on)for(let i=0;i<12;i++){let f=(t*3+i/12)%1;body+=circle(320-80*f+Math.sin(i)*10,145+55*f,3,S.cyan)}body+=text(455,135,on?'СОЖ ВКЛ':'СОЖ ВЫКЛ',on?S.cyan:S.text,24,'middle',800);note=on?'Жидкость условно поступает к зоне резания.':'Подача жидкости отключена.'}
 else{body+=text(445,112,a==='css'?'G96 · Vc=150 м/мин':a==='rpm'?'G97 · постоянные':a==='limit'?'G50 · ПРЕДЕЛ 2500':a==='spinCW'?'M03 · CW':a==='spinCCW'?'M04 · CCW':'M05 · остановка',S.text,14,'middle',700)+text(445,175,fmt(rpm),S.white,49,'middle',800)+text(445,202,'об/мин',S.cyan,15,'middle',700);note=a==='css'?'Диаметр уменьшается — обороты растут до ограничения G50.':a==='rpm'?'Обороты остаются 800 об/мин.':a==='limit'?'Обороты растут, но не выше заданного ограничения S2500.':a==='spinStop'?'Шпиндель плавно замедляется.':a==='spinCCW'?'Вращение против часовой стрелки.':'Вращение по часовой стрелке.'}
 }
 else if(a.startsWith('comp')){const side=a==='compLeft'?-1:a==='compRight'?1:0;let px=150+350*t,py=160+Math.sin(t*Math.PI)*30;body+=path([[120,160],[250,160],[370,190],[520,190]],S.text,3);body+=path([[120,160+side*16],[250,160+side*16],[370,190+side*16],[520,190+side*16]],S.cyan,2,'6 4');body+=circle(px,py+side*16,12,S.yellow,S.white,1.5)+text(320,90,a==='comp0'?'G40 · по контуру':a==='compLeft'?'G41 · слева':'G42 · справа',S.white,24,'middle',750)+text(320,250,'Радиус вершины компенсируется относительно контура',S.text,13,'middle');note='Сплошная линия — заданный контур; пунктир — траектория с компенсацией.'}
 else if(a==='dwell'){
  body+=rect(98,122,164,96,'#65666a','#b9b6b4',4)+rect(70,107,36,126,'#38383b','#96928b',4)+line(72,170,282,170,S.text,1,'5 4');
  for(let i=0;i<6;i++)body+=line(107,170+40*Math.sin(t*12+i),254,170+40*Math.sin(t*12+i),'#eae3da33',1.5);
  body+=path([[234,102],[248,85],[264,89],[250,109]],S.yellow,4)+text(170,246,'Резец неподвижен',S.text,14,'middle')+text(440,83,'G04 · ВЫДЕРЖКА',S.white,21,'middle',750)+circle(440,166,60,'#252930','#505965',3);
  const angle=(1-t)*Math.PI*2;body+=line(440,166,440+47*Math.sin(angle),166-47*Math.cos(angle),S.cyan,3)+circle(440,166,4,S.yellow)+text(440,250,fmt(1-t)+' с',S.cyan,21,'middle',750);note='Таймер идёт, координаты резца стоят на месте; шпиндель не останавливается самой командой G04.'}

 else if(a==='tool'){const cx=320,cy=158;for(let i=0;i<12;i++){let z=i*Math.PI/6+Math.PI/6*Math.floor(t*6);let x=cx+78*Math.cos(z),y=cy+78*Math.sin(z);body+=circle(x,y,17,i===0&&t>.6?S.yellow:'#343a43',S.text,1)+text(x,y+5,i+1,i===0&&t>.6?'#27190f':S.text,13,'middle',700)}body+=circle(cx,cy,39,'#262b33',S.cyan,2)+text(cx,cy+5,'T01',S.cyan,16,'middle',750);note='Револьверная головка поворачивается к инструменту №1, выбирается корректор №1.'}
 else if(a==='cancelDrill'){
  const cancelled=t>=.55,tip=cancelled?385:385-115*Math.sin(Math.PI*clamp(t/.55,0,1)*3)**2;
  body+=text(320,72,'G80 · ОТМЕНА ЦИКЛА',S.white,22,'middle',750)+rect(92,121,258,94,'#77767a','#c4bcb5',3)+rect(306,159,44,18,S.bg,S.cyan,0)+line(65,168,574,168,S.text,1,'5 4');
  body+='<polygon points="'+[ [tip,168],[tip+15,158],[tip+130,158],[tip+130,178],[tip+15,178] ].map(x=>x.join(',')).join(' ')+'" fill="#a6a6a8" stroke="#e2dbd5"/>';
  for(let i=18;i<125;i+=14)body+=line(tip+i,159,tip+i+9,177,'#343135',3);
  body+=rect(180,239,280,38,'#242a31','#555f6c',7)+text(320,263,cancelled?'G83 ОТМЕНЁН':'G83 АКТИВЕН',cancelled?S.yellow:S.green,16,'middle',800);
  note=cancelled?'Цикл отменён. Новые сверлильные движения не запускаются автоматически.':'До G80 сверлильный цикл ещё активен.'}

 else{let rows=['N010 G00 X42 Z2','N020 '+(a==='macro'?'G65 P1000':a==='subInner'?'M97 P100':a==='subOuter'?'M98 P1000':a==='subReturn'?'M99':a==='optStop'?'M01':a==='stop'?'M00':a==='rewind'?'M30':'M02'),'N030 G01 Z-20','N040 M30'];for(let i=0;i<rows.length;i++){const y=65+i*43;body+=rect(80,y,480,35,(t<.3?0:t<.65?1:(a==='stop'||a==='optStop'||a==='end'?1:a==='rewind'?0:2))===i?'#543323':'#22262d','#404650',5)+text(95,y+23,rows[i],S.white,15)}
 if(a==='macro'||a.startsWith('sub')){body+=text(320,255,t<.35?'ВЫЗОВ':t<.75?(a==='subReturn'?'ВОЗВРАТ':'ВЫПОЛНЕНИЕ ПОДПРОГРАММЫ'):'ВОЗВРАТ В ОСНОВНУЮ',S.cyan,14,'middle',750);note='Указатель исполнения переходит между основной и подпрограммой.'}else{body+=text(320,255,t<.3?'ВЫПОЛНЕНИЕ':a==='stop'||a==='optStop'?'ПАУЗА':a==='rewind'?'КОНЕЦ · ВОЗВРАТ К НАЧАЛУ':'ПРОГРАММА ЗАВЕРШЕНА',S.yellow,14,'middle',750);note=a==='optStop'?'В этом симуляторе M01 приостанавливает программу так же, как M00.':'Команда управляет ходом исполнения программы.'}}
 return{html:svg(body,'Демонстрация режима '+a),note,info:{kind:'mode',progress:Math.round(t*100),phase:t>=.999?'Завершено':t<.28?'Исходное состояние':t<.72?'Действие команды':'Результат'}}
}
let selected=CODE_DATA.find(x=>x.code==='G71'),group='Точение',search='',favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('cnc-favorites')||'[]'))}catch{}
let refT=0,buildT=0,refPlaying=false,buildPlaying=false,buildModel=null,activeTab='reference',lastRef=0,lastBuild=0;
function renderFilters(){
 const button=(name)=>{const count=name==='Все'?CODE_DATA.length:name==='Избранное'?favorites.size:CODE_DATA.filter(x=>x.group===name).length;
 return '<button type="button" data-group="'+esc(name)+'" aria-pressed="'+(!search&&name===group)+'" class="'+(!search&&name===group?'on':'')+'"><span>'+esc(name)+'</span><small>'+count+'</small></button>'};
 $('filters').innerHTML='<div class="filter-fast">'+['Все','Избранное'].map(button).join('')+'</div><div class="filter-label">Циклы обработки</div><div class="filter-grid">'+CYCLE_GROUPS.map(button).join('')+'</div><div class="filter-label">Остальные команды</div><div class="filter-grid">'+OTHER_GROUPS.map(button).join('')+'</div>';
 const option=n=>'<option value="'+esc(n)+'">'+esc(n)+' ('+(n==='Все'?CODE_DATA.length:n==='Избранное'?favorites.size:CODE_DATA.filter(x=>x.group===n).length)+')</option>';
 $('landscapeGroup').innerHTML='<option value="__search" disabled>Результаты поиска</option>'+['Все','Избранное'].map(option).join('')+'<optgroup label="Циклы обработки">'+CYCLE_GROUPS.map(option).join('')+'</optgroup><optgroup label="Остальные команды">'+OTHER_GROUPS.map(option).join('')+'</optgroup>';
 $('landscapeGroup').value=search?'__search':group;

}
function filteredCodes(){
 const q=search.replace(/^[гГ](?=\d)/,'g').replace(/^[мМ](?=\d)/,'m');
 return CODE_DATA.filter(x=>search?(x.code+' '+x.title+' '+x.desc+' '+x.group).toLowerCase().includes(q):group==='Все'||(group==='Избранное'?favorites.has(x.code):x.group===group));
}
function renderList(){
 const list=filteredCodes(),box=$('codes'),old=box.scrollTop;
 $('found').textContent=list.length+' / '+CODE_DATA.length;
 $('listTitle').textContent=search?'Результаты поиска':group==='Все'?'Все команды':group;
 $('listDescription').textContent=search?'Поиск по всем категориям':GROUP_DESCRIPTIONS[group]|| (group==='Избранное'?'Твои сохранённые команды':'Команды по назначению');
 const row=x=>'<button type="button" class="code-row '+(x.code===selected.code?'on':'')+'" aria-pressed="'+(x.code===selected.code)+'" data-code="'+x.code+'"><b>'+esc(x.code)+'</b><span>'+esc(x.title)+'</span></button>';
 box.innerHTML=GROUPS.map(g=>{const rows=list.filter(x=>x.group===g);return rows.length?'<section class="code-section">'+(search||group==='Все'||group==='Избранное'?'<h4>'+esc(g)+' <small>'+rows.length+'</small></h4>':'')+'<div class="code-rows">'+rows.map(row).join('')+'</div></section>':''}).join('')||'<p class="muted empty-state">'+(group==='Избранное'&&!search?'Нажми звёздочку возле команды, чтобы сохранить её.':'Ничего не найдено. Попробуй другой запрос.')+'</p>';
 box.scrollTop=old;
}
function choose(code){const row=CODE_DATA.find(x=>x.code===code);if(!row)return;selected=row;refT=0;refPlaying=false;$('selectedCode').textContent=row.code;$('selectedGroup').textContent=row.group;$('selectedTitle').textContent=row.title;$('selectedDesc').textContent=row.desc;$('landscapeDesc').textContent=row.desc;$('syntax').textContent=row.example;$('params').innerHTML='<div class="param-head" role="row"><span role="columnheader">Параметр</span><span role="columnheader">Единицы</span><span role="columnheader">Что означает</span></div>'+row.params.map(([a,b,u])=>'<div class="param" role="row"><code role="cell">'+esc(a)+'</code><span class="unit-badge '+(u.startsWith('мкм')?'micron':'')+'" role="cell">'+esc(u)+'</span><span class="param-desc" role="cell">'+esc(b)+'</span></div>').join('');$('manualSource').href='https://sunspire.site/apps/shareware/cnc_v3_manual_eng.pdf#page='+row.manualPage;$('tip').textContent=row.tip;$('favorite').textContent=favorites.has(code)?'★':'☆';$('timeline').value=0;renderList();drawRef()}
function infoCard(label,value,accent=false){return '<div class="readout '+(accent?'readout-active':'')+'"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>'}
function drawInfo(id,progress,step,prev,next,r,t){
 const d=r.info;
 $(id).innerHTML=d.kind==='motion'
   ?infoCard('Инструмент',d.tool)+infoCard('Движение',d.motion,true)+infoCard('Координата X (Ø)',d.x)+infoCard('Координата Z',d.z)+infoCard('Проход',d.pass)+infoCard('Резание',d.complete?'Завершено':d.contact)
   :infoCard('Состояние',d.phase,true)+infoCard('Тип','Режим / команда');
 $(progress).textContent=d.progress+'%';
 $(step).textContent=d.kind==='motion'?'Кадр '+(d.step+1)+' / '+d.segments:d.phase;
 $(prev).disabled=t<=.0001;$(next).disabled=t>=.9999;
}
function toggleZoom(button,box){const on=$(box).classList.toggle('zoomed');$(button).setAttribute('aria-pressed',on);$(button).textContent=on?'Уменьшить':'Увеличить'}
$('refZoom').onclick=()=>toggleZoom('refZoom','animation');$('buildZoom').onclick=()=>toggleZoom('buildZoom','builderAnim');
function frameSeek(m,t,dir){
 let marks=[0];
 if(m){const times=segmentTimes(m),sum=times.reduce((a,b)=>a+b,0);for(const dt of times)marks.push(marks.at(-1)+dt/sum)}
 else marks.push(.28,.72,1);
 marks=marks.map(x=>clamp(x,0,1));
 if(dir>0)return marks.find(x=>x>t+.0001)??1;
 return marks.filter(x=>x<t-.0001).at(-1)??0;
}
function drawRef(){const model=modelFor(selected.anim),r=model?renderMotion(model,refT,selected.anim):modeVisual(selected.anim,refT);$('animation').innerHTML=r.html;$('animNote').textContent=r.note;$('timeline').value=Math.round(refT*1000);$('play').textContent=refPlaying?'Ⅱ Пауза':refT>=1?'↺ Повторить':'▶ Запуск';drawInfo('motionInfo','refPercent','refStep','refPrev','refNext',r,refT)}
function drawBuilder(){if(!buildModel)return;const r=renderMotion(buildModel,buildT,'builder');$('builderAnim').innerHTML=r.html;$('builderTimeline').value=Math.round(buildT*1000);$('builderStats').textContent=r.note;$('builderPlay').textContent=buildPlaying?'Ⅱ Пауза':buildT>=1?'↺ Повторить':'▶ Запуск';drawInfo('builderInfo','buildPercent','buildStep','buildPrev','buildNext',r,buildT)}
const ids=['stock','target','length','clamp','cutLength','depth','allowance','zAllowance','feed','rpm'];
function updateBuilder(){let v=Object.fromEntries(ids.map(x=>[x,Number($(x).value)])),error='';
 if(ids.some(x=>!Number.isFinite(v[x])||$(x).value===''))error='Заполни все поля числами.';
 else if(v.stock<=0||v.stock>500||v.target<=0||v.target>=v.stock)error='Конечный диаметр должен быть меньше исходного и больше нуля.';
 else if(v.length<=v.clamp||v.clamp<=0||v.cutLength<=0||v.cutLength>v.length-v.clamp-5)error='Оставь не менее 5 мм свободного участка до патрона.';
 else if(v.depth<=0||v.depth>10||v.allowance<0||v.allowance>=v.stock-v.target||v.zAllowance<0||v.zAllowance>=v.cutLength)error='Проверь глубину и припуски. Чистовой припуск меньше снимаемого материала.';
 else if(v.feed<=0||v.feed>1||v.rpm<50||v.rpm>3000)error='Для учебной модели выбери положительную подачу до 1 и обороты 50–3000.';
 const passes=Math.ceil((v.stock-v.target-v.allowance)/(2*v.depth));if(!error&&passes>100)error='Слишком много проходов для визуализатора. Увеличь учебную глубину.';
 $('validation').classList.toggle('error',!!error);$('validation').textContent=error||'Свободно '+fmt(v.length-v.clamp)+' мм · запас до кулачков '+fmt(v.length-v.clamp-v.cutLength)+' мм · '+passes+' черновых проходов + G70.';
 $('copyProgram').disabled=!!error;$('builderPlay').disabled=!!error;
 if(error){buildModel=null;buildPlaying=false;$('program').textContent='Исправь параметры заготовки.';$('builderAnim').innerHTML='<div class="anim-note" style="padding:18px">Невозможно построить учебную траекторию.</div>';$('builderStats').textContent='';$('builderInfo').innerHTML='';$('buildStep').textContent='Нет траектории';$('buildPercent').textContent='—';$('buildPrev').disabled=$('buildNext').disabled=true;return}
 v.free=v.length-v.clamp;v.d=v.stock;v.cut=v.cutLength;v.allow=v.allowance;v.zallow=v.zAllowance;buildModel=modelFor('rough',v);buildT=0;buildPlaying=false;
 $('program').textContent=['G21 G18 G40 G99','G54','T0101','G97 S'+fmt(v.rpm)+' M03','G00 X'+fmt(v.stock+2)+' Z2','G71 U'+fmt(v.depth)+' R0.3','G71 P100 Q110 U'+fmt(v.allowance)+' W'+fmt(v.zAllowance)+' F'+fmt(v.feed),'N100 G00 X'+fmt(v.target),'N110 G01 Z-'+fmt(v.cutLength)+' F'+fmt(Math.max(.01,v.feed/2)),'G70 P100 Q110','G00 X'+fmt(v.stock+10)+' Z5','M05','M30'].join('\n');drawBuilder()
}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
async function copy(s){try{await navigator.clipboard.writeText(s);toast('Скопировано')}catch{let t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();toast(ok?'Скопировано':'Выдели код вручную')}}
$('codeCount').textContent=CODE_DATA.length;renderFilters();
$('codes').addEventListener('click',e=>{const b=e.target.closest('[data-code]');if(b){choose(b.dataset.code);if(window.matchMedia('(orientation: landscape) and (min-width: 560px)').matches)document.querySelector('.details').scrollTop=0;else if(window.matchMedia('(max-width:760px)').matches)document.querySelector('.details').scrollIntoView({block:'start',behavior:'smooth'});}});
function selectGroup(value){if(value==='__search')return;group=value;search='';$('search').value='';renderFilters();const first=filteredCodes()[0];if(first&&!filteredCodes().some(x=>x.code===selected.code))choose(first.code);else renderList();$('codes').scrollTop=0;if(window.matchMedia('(orientation: landscape) and (min-width: 560px)').matches)document.querySelector('.details').scrollTop=0;}
$('filters').addEventListener('click',e=>{const b=e.target.closest('[data-group]');if(b)selectGroup(b.dataset.group)});
$('landscapeGroup').addEventListener('change',e=>selectGroup(e.target.value));
$('search').addEventListener('input',e=>{search=e.target.value.trim().toLowerCase();renderFilters();renderList();$('codes').scrollTop=0;});
$('unitsJump').onclick=()=>$('unitsSection').scrollIntoView({behavior:'smooth',block:'start'});
$('favorite').onclick=()=>{if(favorites.has(selected.code))favorites.delete(selected.code);else favorites.add(selected.code);try{localStorage.setItem('cnc-favorites',JSON.stringify([...favorites]))}catch{}$('favorite').textContent=favorites.has(selected.code)?'★':'☆';renderFilters();renderList()};
$('play').onclick=()=>{if(refT>=1)refT=0;refPlaying=!refPlaying;drawRef()};
$('reset').onclick=()=>{refT=0;refPlaying=false;drawRef()};
$('timeline').oninput=()=>{refT=Number($('timeline').value)/1000;refPlaying=false;drawRef()};
$('refPrev').onclick=()=>{refPlaying=false;refT=frameSeek(modelFor(selected.anim),refT,-1);drawRef()};
$('refNext').onclick=()=>{refPlaying=false;refT=frameSeek(modelFor(selected.anim),refT,1);drawRef()};
$('buildPrev').onclick=()=>{if(buildModel){buildPlaying=false;buildT=frameSeek(buildModel,buildT,-1);drawBuilder()}};
$('buildNext').onclick=()=>{if(buildModel){buildPlaying=false;buildT=frameSeek(buildModel,buildT,1);drawBuilder()}};
$('copyRef').onclick=()=>copy(selected.example);
$('builderPlay').onclick=()=>{if(!buildModel)return;if(buildT>=1)buildT=0;buildPlaying=!buildPlaying;drawBuilder()};
$('builderReset').onclick=()=>{buildT=0;buildPlaying=false;drawBuilder()};
$('builderTimeline').oninput=()=>{buildT=Number($('builderTimeline').value)/1000;buildPlaying=false;drawBuilder()};
$('copyProgram').onclick=()=>copy($('program').textContent);
ids.forEach(id=>$(id).addEventListener('input',updateBuilder));$('defaults').onclick=()=>{[40,30,120,20,95,1,.4,.1,.2,800].forEach((v,i)=>$(ids[i]).value=v);updateBuilder()};
document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.body.dataset.activeTab=activeTab;document.querySelectorAll('.nav button').forEach(n=>n.classList.toggle('on',n===b));document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('hidden',s.id!==activeTab));refPlaying=buildPlaying=false;drawRef();drawBuilder()});
$('theme').onclick=()=>{document.body.classList.toggle('light');try{localStorage.setItem('cnc-theme',document.body.classList.contains('light')?'light':'dark')}catch{}};try{document.body.classList.toggle('light',localStorage.getItem('cnc-theme')==='light')}catch{}
let quizAt=0,score=0,answered=false;
function showQuiz(){answered=false;$('quizNext').classList.add('hidden');$('quizFeedback').textContent='';if(quizAt>=QUIZ.length){$('quizProgress').textContent='Результат';$('quizQuestion').textContent=score+' из '+QUIZ.length+' верно';$('quizOptions').innerHTML='<button id="quizRestart">Повторить тренировку</button>';$('quizRestart').onclick=()=>{quizAt=0;score=0;showQuiz()};return}
 const q=QUIZ[quizAt];$('quizProgress').textContent='Вопрос '+(quizAt+1)+' / '+QUIZ.length;$('quizQuestion').textContent=q[0];$('quizOptions').innerHTML=q[1].map((x,i)=>'<button data-answer="'+i+'">'+esc(x)+'</button>').join('');$('quizOptions').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const i=Number(b.dataset.answer);if(i===q[2])score++;[...$('quizOptions').children].forEach((v,k)=>{v.disabled=true;v.classList.toggle('correct',k===q[2]);v.classList.toggle('wrong',k===i&&i!==q[2])});$('quizFeedback').className='tip';$('quizFeedback').textContent=(i===q[2]?'Верно! ':'Не совсем. ')+q[3];$('quizNext').classList.remove('hidden')})}
$('quizNext').onclick=()=>{quizAt++;showQuiz()};
let lastPaint=0;function tick(now){let dt=Math.min(.10,(now-(lastRef||now))/1000);lastRef=now;if(refPlaying&&activeTab==='reference'){refT=Math.min(1,refT+dt*Number($('speed').value)/9);if(refT>=1){refPlaying=false;drawRef()}else if(now-lastPaint>=33){lastPaint=now;drawRef()}}if(buildPlaying&&activeTab==='builder'){buildT=Math.min(1,buildT+dt/13);if(buildT>=1){buildPlaying=false;drawBuilder()}else if(now-lastPaint>=33){lastPaint=now;drawBuilder()}}requestAnimationFrame(tick)}
choose('G71');updateBuilder();showQuiz();requestAnimationFrame(tick);
