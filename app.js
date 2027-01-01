'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(Number(n).toFixed(3)).toString(), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const S={bg:'#19130f',grid:'#3a2f28',text:'#c9bcb0',white:'#fff2e8',cyan:'#ff9b54',yellow:'#ffd083',stock:'#67666b',stockEdge:'#a4a1a4',green:'#8ce5a6',red:'#ff7777'};
const svg=(body,label)=>'<svg viewBox="0 0 640 320" role="img" aria-label="'+esc(label)+'" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#3a2f28" stroke-width=".7"/></pattern><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#a2a0a0" stroke-opacity=".25" stroke-width="1"/></pattern></defs><rect width="640" height="320" fill="'+S.bg+'"/><rect x="20" y="35" width="600" height="244" fill="url(#grid)"/>'+body+'</svg>';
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
 else if(a==='roughSimple'){finish=34;s=roughPasses(40,34,55,1,0,0,false)}
 else if(a==='rapid'){s=[seg([12,50],[2,44],'rapid','none','Быстрое перемещение'),seg([2,44],[15,50],'rapid','none','Отвод')]}
 else if(a==='linear'){s=single(30,55)}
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
 else if(a.startsWith('thread')){const targets=a==='threadSingle'||a==='threadVariable'?[37.8]:[39.4,38.9,38.5,38.2,38];finish=38;for(const x of targets)s.push(seg(home,[2,x],'rapid','none','Подвод резьбового резца'),seg([2,x],[-45,x],'cut',a==='threadVariable'?'threadVariable':'thread','Резьбовой проход'),seg([-45,x],[-45,44],'rapid','none','Отвод'),seg([-45,44],home,'rapid','none','Возврат'))}
 return s.length?{d,len,cut,finish,s}:null
}
function renderMotion(m,t,a){
 const dmax=Math.max(m.d+10,...m.s.flatMap(q=>[q.a[1],q.b[1]])),len=Math.max(m.len,...m.s.flatMap(q=>[-q.a[0],-q.b[0]])),origin=548,axis=190,xscale=430/Math.max(100,len),yscale=105/dmax;
 const X=z=>origin+z*xscale,Y=x=>axis-x*yscale;
 const steps=m.s.map(q=>q.kind==='cut'?Math.max(0.6,Math.hypot((q.b[0]-q.a[0])*.07,(q.b[1]-q.a[1])*.13)):Math.max(.28,Math.hypot((q.b[0]-q.a[0])*.018,(q.b[1]-q.a[1])*.055)));
 const duration=steps.reduce((a,b)=>a+b,0);let remaining=clamp(t,0,1)*duration,profile=new Array(161).fill(m.d),face=0,hole=0,faceGroove=0,thread=0,threadVar=false,tool=m.s[0].a,active=m.s[0],done=[];
 const sampleZ=i=>-len+len*i/(profile.length-1);
 function apply(q,f){const z=q.a[0]+(q.b[0]-q.a[0])*f,x=q.a[1]+(q.b[1]-q.a[1])*f;tool=[z,x];if(q.kind!=='cut')return;let lo=Math.min(z,q.a[0]),hi=Math.max(z,q.a[0]);
 if(q.action==='outer'){for(let i=0;i<profile.length;i++){let zz=sampleZ(i);if(zz>=lo-.2&&zz<=hi+.2){let u=Math.abs(z-q.a[0])<1e-6?f:clamp((zz-q.a[0])/(q.b[0]-q.a[0]),0,f);let xx=q.a[1]+(q.b[1]-q.a[1])*u;profile[i]=Math.min(profile[i],Math.max(0,xx))}}}
 else if(q.action==='groove'){for(let i=0;i<profile.length;i++)if(Math.abs(sampleZ(i)-q.a[0])<2.6)profile[i]=Math.min(profile[i],x)}
 else if(q.action==='face'){if(f>.9)face=Math.min(face,z);else face=Math.min(face,z*f);}
 else if(q.action==='drill')hole=Math.min(hole,z);
 else if(q.action==='facegroove')faceGroove=Math.min(faceGroove,z);
 else if(q.action==='thread'||q.action==='threadVariable'){thread=Math.min(thread,z);threadVar=q.action==='threadVariable'}
 }
 for(let i=0;i<m.s.length;i++){let q=m.s[i],f=clamp(remaining/steps[i],0,1);if(remaining>0||i===0){apply(q,f);active=q;done.push({q,f});}remaining-=steps[i];if(remaining<=0)break}
 const stockX=X(-len), stockRight=X(face);let body='';
 body+=text(24,23,'X / Z · траектория резца',S.text,13, 'start',700)+text(615,23,a==='builder'?'УЧЕБНЫЙ РАСЧЁТ':a.toUpperCase(),S.cyan,11,'end',700);
 body+=rect(28,64,stockX-25,211,'#403a37','#706965',2);
 for(let j=0;j<3;j++)body+=rect(stockX-35,94+j*56,40,19,'#595453','#817775',2);
 body+=text(39,289,'ПАТРОН',S.text,11)+line(24,axis,616,axis,'#8e8179',1.4,'7 5')+line(origin,48,origin,276,S.cyan,1,'4 5')+text(origin+4,289,'Z0',S.cyan,12);
 body+=text(35,49,'X (Ø)',S.cyan,12)+text(613,axis-7,'Z +',S.cyan,12,'end');
 // Untouched-stock outline and actual remaining metal.
 let origTop=Y(m.d),origBottom=2*axis-origTop;
 body+=rect(stockX,origTop,origin-stockX,origBottom-origTop,'none','#84756a66',0);
 const indices=profile.map((_,i)=>i).filter(i=>sampleZ(i)<=face+.2);
 let top=indices.map(i=>[X(sampleZ(i)),Y(profile[i])]),bot=indices.slice().reverse().map(i=>[X(sampleZ(i)),2*axis-Y(profile[i])]);
 if(top.length)body+='<polygon points="'+[...top,...bot].map(p=>p.join(',')).join(' ')+'" fill="'+S.stock+'" stroke="'+S.stockEdge+'" stroke-width="1.4"/><polygon points="'+[...top,...bot].map(p=>p.join(',')).join(' ')+'" fill="url(#hatch)"/>';
 if(hole<0){body+=rect(X(hole),axis-9,origin-X(hole),18,S.bg,S.cyan,0)}
 if(faceGroove<0){const y=Y(26);body+=rect(X(faceGroove),y-5,origin-X(faceGroove),10,S.bg,S.yellow,1)}
 if(thread<0){let z=0,k=0;while(z>thread&&k++<100){let xx=X(z);body+=line(xx,Y(m.d)+1,xx-7,Y(m.d)+7,S.green,1.6);body+=line(xx,2*axis-Y(m.d)-1,xx-7,2*axis-Y(m.d)-7,S.green,1.6);z-=threadVar?2.8+k*.1:3.2}}
 // Planned path, then progress segments; rapid dotted, working path solid.
 for(const q of m.s)body+=line(X(q.a[0]),Y(q.a[1]),X(q.b[0]),Y(q.b[1]),'#9c8d8038',1.3,q.kind==='rapid'?'5 5':'');
 for(const {q,f} of done){let z=q.a[0]+(q.b[0]-q.a[0])*f,x=q.a[1]+(q.b[1]-q.a[1])*f;body+=line(X(q.a[0]),Y(q.a[1]),X(z),Y(x),q.kind==='cut'?S.green:S.cyan,q.kind==='cut'?2.2:1.5,q.kind==='rapid'?'5 4':'')}
 if(m.finish&&a!=='rapid'&&a!=='home'&&!a.includes('face')&&!a.includes('thread')&&a!=='drill'&&a!=='groove'&&a!=='arcCW'&&a!=='arcCCW'){body+=line(X(-m.cut),Y(m.finish),origin,Y(m.finish),S.yellow,1.3,'4 4');body+=text(X(-m.cut)+5,Y(m.finish)-8,'цель Ø'+fmt(m.finish),S.yellow,11)}
 const tx=X(tool[0]),ty=Y(tool[1]);
 body+=rect(tx+6,ty-34,17,26,'#999092','#c6b8ad',2)+'<polygon points="'+[ [tx,ty],[tx+16,ty-8],[tx+8,ty-19] ].map(p=>p.join(',')).join(' ')+'" fill="'+S.yellow+'" stroke="#fff0b9" stroke-width="1"/>'+circle(tx,ty,2.7,S.yellow);
 const read='X '+fmt(tool[1])+'   Z '+fmt(tool[0]);body+=rect(350,42,263,27,'#30231b','#5b3a25',4)+text(605,60,read,S.white,13,'end',600);
 body+=line(120,300,146,300,S.cyan,2,'5 4')+text(151,304,'G00 · быстрый',S.text,11)+line(284,300,310,300,S.green,2)+text(315,304,'Рабочий ход',S.text,11)+text(612,304,Math.round(t*100)+'%',S.cyan,12,'end',700);
 return{html:svg(body,active.label||'Движение резца'),note:active.label||'Перемещение резца'}
}
function modeVisual(a,t){
 let body=text(24,23,'РЕЖИМ СТАНКА',S.text,12,'start',700)+text(615,23,Math.round(t*100)+'%',S.cyan,12,'end',700),note='';
 const state=t<.28?0:t<.62?1:2,phase=t*Math.PI*2;
 const label=(title,sub,val)=>{body+=text(320,100,title,S.white,26,'middle',750)+text(320,130,sub,S.text,14,'middle')+rect(145,155,350,66,'#37251a','#805033',9)+text(320,196,val,S.cyan,25,'middle',800)};
 if(a==='inch'||a==='mm'){const inch=a==='inch';const w=330;body+=line(130,180,460,180,S.cyan,3);for(let i=0;i<=10;i++){let x=130+i*w/10;body+=line(x,170,x,190,S.text,i%5===0?2:1);if(i%5===0)body+=text(x,212,inch?fmt(i*.1):fmt(i*2.54),S.text,12,'middle')}
 const pos=130+w*t;body+=line(pos,130,pos,195,S.yellow,2)+circle(pos,180,5,S.yellow);body+=text(320,79,inch?'G20 · ДЮЙМЫ':'G21 · МИЛЛИМЕТРЫ',S.white,25,'middle',750)+text(320,109,'Одна физическая длина — разные единицы',S.text,14,'middle')+text(320,251,inch?fmt(t)+' in':fmt(t*25.4)+' мм',S.cyan,24,'middle',700);note=inch?'Одна единица in равна 25,4 мм.':'Координаты отображаются в миллиметрах.'}
 else if(a==='plane'||a.startsWith('offset')||a==='local'||a==='machine'){
 const ix=a.startsWith('offset')?Number(a.slice(6)):0, origin=a==='plane'?450:a==='machine'?100+350*(1-t):a==='local'?450-80*t:450-(ix+1)*12*t;
 body+=rect(110,150,340,72,'#656064','#a8a0a0',1)+rect(110,150,340,72,'url(#hatch)')+rect(78,135,38,103,'#463c34','#8b7d73');
 body+=line(70,186,575,186,S.text,1,'5 4')+line(origin,65,origin,252,S.cyan,2,'5 4')+line(origin-18,186,origin+18,186,S.cyan,2)+circle(origin,186,5,S.cyan);
 body+=text(origin+8,80,a==='machine'?'Машинный Z0':'Z0',S.cyan,13)+text(450,240,'Торец',S.text,12,'middle')+text(320,104,a==='plane'?'Плоскость XZ':a==='machine'?'Машинная система':a==='local'?'Локальное смещение':a==='limit'?'G50 · система / ограничение':'Рабочая система №'+(ix+1),S.white,20,'middle',750);
 if(a==='plane'){body+=line(origin,186,origin,186-111*t,S.yellow,3)+line(origin,186,origin+120*t,186,S.yellow,3)+text(origin+12,75,'X +',S.yellow,14)+text(573,204,'Z +',S.yellow,14);note='Для токарной обработки используются оси X и Z.'}
 else note=a==='machine'?'Машинный ноль постоянен; G53 не использует смещение G54.':a==='limit'?'G50 с S ограничивает обороты; адреса X/Z относятся к координатам.':'Ноль смещается, но физическая заготовка остаётся на месте.';
 }
 else if(a==='css'||a==='rpm'||a==='limit'||a.startsWith('spin')||a.startsWith('feed')||a.startsWith('cool')){
 let diam=a==='css'?40-22*t:40, rpm=a==='css'?Math.min(2500,1000*150/(Math.PI*diam)):a==='limit'?Math.min(2500,800+3200*t):a==='spinStop'?Math.round(800*(1-t)):800;
 let angle=(a==='spinCCW'?-1:1)*phase*(a==='spinStop'?2*(1-t*.5):a==='css'?2+2*t:a==='limit'?1+2*t:2);
 const cx=215,cy=165,rad=66*(diam/40);
 body+=circle(cx,cy,rad+12,'#352921','#806451',3)+circle(cx,cy,rad,'#665d59','#c3b7ad',2);
 for(let i=0;i<8;i++){let z=angle+i*Math.PI/4;body+=line(cx+rad*.35*Math.cos(z),cy+rad*.35*Math.sin(z),cx+rad*.92*Math.cos(z),cy+rad*.92*Math.sin(z),S.yellow,3)}
 body+=circle(cx,cy,8,'#2d231c',S.text,1)+text(215,261,'Ø '+fmt(diam)+' мм',S.text,14,'middle');
 if(a==='feedMin'||a==='feedRev'){let pos=345+180*t;body+=line(345,195,555,195,S.text,2)+circle(pos,195,6,S.cyan)+text(450,100,a==='feedMin'?'G98 · мм/мин':'G99 · мм/об',S.white,22,'middle',700)+text(450,130,a==='feedMin'?'F160 = 160 мм/мин':'F0.2 = 0,2 мм/об',S.cyan,16,'middle')+text(450,250,fmt(16*t)+' мм · условное время',S.text,12,'middle');note=a==='feedRev'?'За каждый полный оборот резец смещается на F.':'Подача задаётся линейной скоростью за минуту.'}
 else if(a.startsWith('cool')){let on=a==='coolOn'?t>.16:t<.62;body+=path([[365,80],[365,110],[320,145]],S.text,7);if(on)for(let i=0;i<12;i++){let f=(t*3+i/12)%1;body+=circle(320-80*f+Math.sin(i)*10,145+55*f,3,S.cyan)}body+=text(455,135,on?'СОЖ ВКЛ':'СОЖ ВЫКЛ',on?S.cyan:S.text,24,'middle',800);note=on?'Жидкость условно поступает к зоне резания.':'Подача жидкости отключена.'}
 else{body+=text(445,112,a==='css'?'G96 · Vc=150 м/мин':a==='rpm'?'G97 · постоянные':a==='limit'?'G50 · ПРЕДЕЛ 2500':a==='spinCW'?'M03 · CW':a==='spinCCW'?'M04 · CCW':'M05 · остановка',S.text,14,'middle',700)+text(445,175,fmt(rpm),S.white,49,'middle',800)+text(445,202,'об/мин',S.cyan,15,'middle',700);note=a==='css'?'Диаметр уменьшается — обороты растут до ограничения G50.':a==='rpm'?'Обороты остаются 800 об/мин.':a==='limit'?'Обороты растут, но не выше заданного ограничения S2500.':a==='spinStop'?'Шпиндель плавно замедляется.':a==='spinCCW'?'Вращение против часовой стрелки.':'Вращение по часовой стрелке.'}
 }
 else if(a.startsWith('comp')){const side=a==='compLeft'?-1:a==='compRight'?1:0;let px=150+350*t,py=160+Math.sin(t*Math.PI)*30;body+=path([[120,160],[250,160],[370,190],[520,190]],S.text,3);body+=path([[120,160+side*16],[250,160+side*16],[370,190+side*16],[520,190+side*16]],S.cyan,2,'6 4');body+=circle(px,py+side*16,12,S.yellow,S.white,1.5)+text(320,90,a==='comp0'?'G40 · по контуру':a==='compLeft'?'G41 · слева':'G42 · справа',S.white,24,'middle',750)+text(320,250,'Радиус вершины компенсируется относительно контура',S.text,13,'middle');note='Сплошная линия — заданный контур; пунктир — траектория с компенсацией.'}
 else if(a==='dwell'){label('G04 · ВЫДЕРЖКА','Движение инструмента приостановлено',fmt((1-t))+' с');body+=rect(145,239,350,5,'#574337')+rect(145,239,350*t,5,S.cyan);note='Таймер идёт, координаты резца стоят на месте.'}
 else if(a==='tool'){const cx=320,cy=158;for(let i=0;i<12;i++){let z=i*Math.PI/6+Math.PI/6*Math.floor(t*6);let x=cx+78*Math.cos(z),y=cy+78*Math.sin(z);body+=circle(x,y,17,i===0&&t>.6?S.yellow:'#4f3c2e',S.text,1)+text(x,y+5,i+1,i===0&&t>.6?'#27190f':S.text,13,'middle',700)}body+=circle(cx,cy,39,'#38271d',S.cyan,2)+text(cx,cy+5,'T01',S.cyan,16,'middle',750);note='Револьверная головка поворачивается к инструменту №1, выбирается корректор №1.'}
 else if(a==='cancelDrill'){label('G80 · ОТМЕНА','Активный цикл сверления',t<.55?'G83 АКТИВЕН':'G83 ОТМЕНЁН');note='После отмены автоматические повторения сверления прекращаются.'}
 else{let rows=['N010 G00 X42 Z2','N020 '+(a==='macro'?'G65 P1000':a==='subInner'?'M97 P100':a==='subOuter'?'M98 P1000':a==='subReturn'?'M99':a==='optStop'?'M01':a==='stop'?'M00':a==='rewind'?'M30':'M02'),'N030 G01 Z-20','N040 M30'];for(let i=0;i<rows.length;i++){const y=65+i*43;body+=rect(80,y,480,35,(t<.3?0:t<.65?1:(a==='stop'||a==='optStop'||a==='end'?1:a==='rewind'?0:2))===i?'#6b351d':'#30231c','#593d2a',5)+text(95,y+23,rows[i],S.white,15)}
 if(a==='macro'||a.startsWith('sub')){body+=text(320,255,t<.35?'ВЫЗОВ':t<.75?(a==='subReturn'?'ВОЗВРАТ':'ВЫПОЛНЕНИЕ ПОДПРОГРАММЫ'):'ВОЗВРАТ В ОСНОВНУЮ',S.cyan,14,'middle',750);note='Указатель исполнения переходит между основной и подпрограммой.'}else{body+=text(320,255,t<.3?'ВЫПОЛНЕНИЕ':a==='stop'||a==='optStop'?'ПАУЗА':a==='rewind'?'КОНЕЦ · ВОЗВРАТ К НАЧАЛУ':'ПРОГРАММА ЗАВЕРШЕНА',S.yellow,14,'middle',750);note=a==='optStop'?'Пауза только при разрешённом опциональном останове.':'Команда управляет ходом исполнения программы.'}}
 return{html:svg(body,'Демонстрация режима '+a),note}
}
let selected=CODE_DATA.find(x=>x.code==='G71'),group='Точение',search='',favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('cnc-favorites')||'[]'))}catch{}
let refT=0,buildT=0,refPlaying=false,buildPlaying=false,buildModel=null,activeTab='reference',lastRef=0,lastBuild=0;
function renderFilters(){
 const button=(name)=>{const count=name==='Все'?CODE_DATA.length:name==='Избранное'?favorites.size:CODE_DATA.filter(x=>x.group===name).length;
 return '<button type="button" data-group="'+esc(name)+'" aria-pressed="'+(!search&&name===group)+'" class="'+(!search&&name===group?'on':'')+'"><span>'+esc(name)+'</span><small>'+count+'</small></button>'};
 $('filters').innerHTML='<div class="filter-fast">'+['Все','Избранное'].map(button).join('')+'</div><div class="filter-label">Циклы обработки</div><div class="filter-grid">'+CYCLE_GROUPS.map(button).join('')+'</div><div class="filter-label">Остальные команды</div><div class="filter-grid">'+OTHER_GROUPS.map(button).join('')+'</div>';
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
function choose(code){const row=CODE_DATA.find(x=>x.code===code);if(!row)return;selected=row;refT=0;refPlaying=false;$('selectedCode').textContent=row.code;$('selectedGroup').textContent=row.group;$('selectedTitle').textContent=row.title;$('selectedDesc').textContent=row.desc;$('syntax').textContent=row.example;$('params').innerHTML=row.params.map(([a,b])=>'<div class="param"><code>'+esc(a)+'</code><span>'+esc(b)+'</span></div>').join('');$('tip').textContent=row.tip;$('favorite').textContent=favorites.has(code)?'★':'☆';$('timeline').value=0;renderList();drawRef()}
function drawRef(){const model=modelFor(selected.anim),r=model?renderMotion(model,refT,selected.anim):modeVisual(selected.anim,refT);$('animation').innerHTML=r.html;$('animNote').textContent=r.note;$('timeline').value=Math.round(refT*1000);$('play').textContent=refPlaying?'Ⅱ Пауза':refT>=1?'↺ Повторить':'▶ Запуск'}
function drawBuilder(){if(!buildModel)return;const r=renderMotion(buildModel,buildT,'builder');$('builderAnim').innerHTML=r.html;$('builderTimeline').value=Math.round(buildT*1000);$('builderStats').textContent=r.note+' · '+(Math.round(buildT*100))+'%';$('builderPlay').textContent=buildPlaying?'Ⅱ Пауза':buildT>=1?'↺ Повторить':'▶ Запуск'}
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
 if(error){buildModel=null;buildPlaying=false;$('program').textContent='Исправь параметры заготовки.';$('builderAnim').innerHTML='<div class="anim-note" style="padding:18px">Невозможно построить учебную траекторию.</div>';$('builderStats').textContent='';return}
 v.free=v.length-v.clamp;v.d=v.stock;v.cut=v.cutLength;v.allow=v.allowance;v.zallow=v.zAllowance;buildModel=modelFor('rough',v);buildT=0;buildPlaying=false;
 $('program').textContent=['G21 G18 G40 G99','G54','T0101','G97 S'+fmt(v.rpm)+' M03','G00 X'+fmt(v.stock+2)+' Z2','G71 U'+fmt(v.depth)+' R0.3','G71 P100 Q110 U'+fmt(v.allowance)+' W'+fmt(v.zAllowance)+' F'+fmt(v.feed),'N100 G00 X'+fmt(v.target),'N110 G01 Z-'+fmt(v.cutLength)+' F'+fmt(Math.max(.01,v.feed/2)),'G70 P100 Q110','G00 X'+fmt(v.stock+10)+' Z5','M05','M30'].join('\n');drawBuilder()
}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
async function copy(s){try{await navigator.clipboard.writeText(s);toast('Скопировано')}catch{let t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();toast(ok?'Скопировано':'Выдели код вручную')}}
$('codeCount').textContent=CODE_DATA.length;renderFilters();
$('codes').addEventListener('click',e=>{const b=e.target.closest('[data-code]');if(b){choose(b.dataset.code);if(window.matchMedia('(max-width:760px)').matches)document.querySelector('.details').scrollIntoView({block:'start',behavior:'smooth'});}});
$('filters').addEventListener('click',e=>{const b=e.target.closest('[data-group]');if(!b)return;group=b.dataset.group;search='';$('search').value='';renderFilters();const first=filteredCodes()[0];if(first&&!filteredCodes().some(x=>x.code===selected.code))choose(first.code);else renderList();$('codes').scrollTop=0;});
$('search').addEventListener('input',e=>{search=e.target.value.trim().toLowerCase();renderFilters();renderList();$('codes').scrollTop=0;});
$('favorite').onclick=()=>{if(favorites.has(selected.code))favorites.delete(selected.code);else favorites.add(selected.code);try{localStorage.setItem('cnc-favorites',JSON.stringify([...favorites]))}catch{}$('favorite').textContent=favorites.has(selected.code)?'★':'☆';renderFilters();renderList()};
$('play').onclick=()=>{if(refT>=1)refT=0;refPlaying=!refPlaying;drawRef()};
$('reset').onclick=()=>{refT=0;refPlaying=false;drawRef()};
$('timeline').oninput=()=>{refT=Number($('timeline').value)/1000;refPlaying=false;drawRef()};
$('copyRef').onclick=()=>copy(selected.example);
$('builderPlay').onclick=()=>{if(!buildModel)return;if(buildT>=1)buildT=0;buildPlaying=!buildPlaying;drawBuilder()};
$('builderReset').onclick=()=>{buildT=0;buildPlaying=false;drawBuilder()};
$('builderTimeline').oninput=()=>{buildT=Number($('builderTimeline').value)/1000;buildPlaying=false;drawBuilder()};
$('copyProgram').onclick=()=>copy($('program').textContent);
ids.forEach(id=>$(id).addEventListener('input',updateBuilder));$('defaults').onclick=()=>{[40,30,120,20,95,1,.4,.1,.2,800].forEach((v,i)=>$(ids[i]).value=v);updateBuilder()};
document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.querySelectorAll('.nav button').forEach(n=>n.classList.toggle('on',n===b));document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('hidden',s.id!==activeTab));refPlaying=buildPlaying=false;drawRef();drawBuilder()});
$('theme').onclick=()=>{document.body.classList.toggle('light');try{localStorage.setItem('cnc-theme',document.body.classList.contains('light')?'light':'dark')}catch{}};try{document.body.classList.toggle('light',localStorage.getItem('cnc-theme')==='light')}catch{}
let quizAt=0,score=0,answered=false;
function showQuiz(){answered=false;$('quizNext').classList.add('hidden');$('quizFeedback').textContent='';if(quizAt>=QUIZ.length){$('quizProgress').textContent='Результат';$('quizQuestion').textContent=score+' из '+QUIZ.length+' верно';$('quizOptions').innerHTML='<button id="quizRestart">Повторить тренировку</button>';$('quizRestart').onclick=()=>{quizAt=0;score=0;showQuiz()};return}
 const q=QUIZ[quizAt];$('quizProgress').textContent='Вопрос '+(quizAt+1)+' / '+QUIZ.length;$('quizQuestion').textContent=q[0];$('quizOptions').innerHTML=q[1].map((x,i)=>'<button data-answer="'+i+'">'+esc(x)+'</button>').join('');$('quizOptions').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const i=Number(b.dataset.answer);if(i===q[2])score++;[...$('quizOptions').children].forEach((v,k)=>{v.disabled=true;v.classList.toggle('correct',k===q[2]);v.classList.toggle('wrong',k===i&&i!==q[2])});$('quizFeedback').className='tip';$('quizFeedback').textContent=(i===q[2]?'Верно! ':'Не совсем. ')+q[3];$('quizNext').classList.remove('hidden')})}
$('quizNext').onclick=()=>{quizAt++;showQuiz()};
function tick(now){let dt=Math.min(.10,(now-(lastRef||now))/1000);lastRef=now;if(refPlaying&&activeTab==='reference'){refT=Math.min(1,refT+dt*Number($('speed').value)/9);if(refT>=1)refPlaying=false;drawRef()}if(buildPlaying&&activeTab==='builder'){buildT=Math.min(1,buildT+dt/13);if(buildT>=1)buildPlaying=false;drawBuilder()}requestAnimationFrame(tick)}
choose('G71');updateBuilder();showQuiz();requestAnimationFrame(tick);
