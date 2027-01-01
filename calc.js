'use strict';
// Metric educational calculator; does not prescribe cutting data.
function calculateTurning(i){
 const {mode,d,vc,rpm,limit,feedMode,feed,length}=i;
 const relevant=mode==='rpm'?vc:rpm;
 if(![d,relevant,limit,feed,length].every(Number.isFinite))return{error:'Заполни все поля числами.'};
 if(d<.1||d>10000)return{error:'Диаметр должен быть от 0,1 до 10 000 мм.'};
 if(relevant<=0||(mode==='rpm'?relevant>10000:relevant>100000))return{error:'Укажи положительную скорость резания или обороты.'};
 if(!Number.isInteger(limit)||limit<1||limit>100000)return{error:'Предел оборотов — целое число от 1 до 100 000.'};
 if(feed<.000001||feed>100000||length<=0||length>100000)return{error:'Подача и длина прохода должны быть положительными.'};
 const rawN=mode==='rpm'?vc*1000/(Math.PI*d):rpm;
 const usedN=Math.floor(Math.min(rawN,limit)+1e-10);
 if(usedN<1)return{error:'Расчёт даёт менее одного оборота в минуту. Проверь диаметр и скорость.'};
 const requestedVc=mode==='rpm'?vc:Math.PI*d*rpm/1000;
 const actualVc=Math.PI*d*usedN/1000;
 const perRev=feedMode==='G99'?feed:feed/usedN;
 const perMin=feedMode==='G98'?feed:feed*usedN;
 const minutes=length/perMin;
 return{rawN,usedN,requestedVc,actualVc,perRev,perMin,minutes,limited:rawN>limit,mode,d,limit,feedMode,feed,length};
}
function calculateDepth(d0,d1,ap,allow){
 if(![d0,d1,ap,allow].every(Number.isFinite))return{error:'Заполни все размеры.'};
 if(d0<=0||d0>10000||d1<=0||d1>=d0)return{error:'Конечный диаметр должен быть меньше исходного и больше нуля.'};
 if(ap<=0||ap>1000)return{error:'Глубина прохода должна быть положительной.'};
 if(allow<0||allow>d0-d1)return{error:'Припуск по диаметру должен быть от 0 до разницы диаметров.'};
 const radial=(d0-d1)/2,finish=allow/2,rough=Math.max(0,radial-finish);
 const passes=Math.max(0,Math.ceil(rough/ap-1e-10));
 const last=passes?Math.max(0,rough-(passes-1)*ap):0;
 return{radial,finish,rough,passes,last};
}
const calcGet=id=>{const s=$(id).value;return s.trim()===''?NaN:Number(s)};
const cFmt=(v,d=3)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d,useGrouping:false}):'—';
const cCode=(v,d=6)=>Number(v.toFixed(d)).toString();
const cTime=m=>{const sec=Math.round(m*60);if(sec>360000)return cFmt(m,2)+' мин';return Math.floor(sec/60)+' мин '+(sec%60)+' с'};
const card=(label,value,unit,detail='')=>'<div class="calc-value"><span>'+esc(label)+'</span><strong>'+esc(value)+' <small>'+esc(unit)+'</small></strong>'+(detail?'<em>'+esc(detail)+'</em>':'')+'</div>';
let calcMode='rpm',calcLast=null,calcDepthLast=null;
function renderRpmChart(c){
 if(!c)return '<p class="calc-hint" style="padding:12px">Введи корректные значения для графика.</p>';
 const left=55,right=460,top=18,bottom=166,maxD=Math.max(c.d*1.8,c.d+1),minD=Math.max(.01,c.d*.15),cap=c.limit,ceiling=Math.max(1,Math.min(cap*1.15,Math.max(c.rawN,c.requestedVc*1000/(Math.PI*minD))*1.1));
 const X=d=>left+(d-minD)/(maxD-minD)*(right-left);
 const Y=n=>bottom-Math.min(ceiling,n)/ceiling*(bottom-top);
 const n=d=>c.requestedVc*1000/(Math.PI*d);
 let html='<svg viewBox="0 0 480 200" role="img" aria-label="Зависимость оборотов от диаметра" xmlns="http://www.w3.org/2000/svg"><rect width="480" height="200" rx="9" fill="#101216"/>';
 for(let j=0;j<=3;j++){const v=ceiling*j/3,y=Y(v);html+='<line x1="'+left+'" y1="'+y+'" x2="'+right+'" y2="'+y+'" stroke="#343a44"/><text x="47" y="'+(y+4)+'" text-anchor="end" fill="#aeb6c0" font-size="11" font-family="system-ui">'+esc(cFmt(v,0))+'</text>'}
 for(let j=0;j<=4;j++){const d=minD+(maxD-minD)*j/4,x=X(d);html+='<line x1="'+x+'" y1="'+top+'" x2="'+x+'" y2="'+bottom+'" stroke="#292d34"/><text x="'+x+'" y="183" text-anchor="middle" fill="#aeb6c0" font-size="11">'+esc(cFmt(d,1))+'</text>'}
 const pts=Array.from({length:81},(_,j)=>{const d=minD+(maxD-minD)*j/80;return [X(d),Y(Math.min(n(d),cap))].join(',')}).join(' ');
 const mx=X(c.d),my=Y(Math.min(n(c.d),cap));
 if(cap<=ceiling)html+='<line x1="'+left+'" y1="'+Y(cap)+'" x2="'+right+'" y2="'+Y(cap)+'" stroke="#f9b66f" stroke-dasharray="5 4"/><text x="'+right+'" y="'+(Y(cap)-5)+'" fill="#f9b66f" font-size="11" text-anchor="end">G50</text>';html+='<polyline points="'+pts+'" fill="none" stroke="#ff974d" stroke-width="3" stroke-linejoin="round"/><line x1="'+mx+'" y1="'+top+'" x2="'+mx+'" y2="'+bottom+'" stroke="#c3c8cf" stroke-dasharray="4 4"/><circle cx="'+mx+'" cy="'+my+'" r="4.5" fill="#ffb578"/><text x="10" y="12" fill="#aeb6c0" font-size="10">об/мин</text><text x="470" y="197" text-anchor="end" fill="#aeb6c0" font-size="11">Ø, мм</text></svg>';
 return html;
}
function renderCalculator(){
 const i={mode:calcMode,d:calcGet('calcDiameter'),vc:calcGet('calcVc'),rpm:calcGet('calcRpm'),limit:calcGet('calcLimit'),feedMode:$('calcFeedMode').value,feed:calcGet('calcFeed'),length:calcGet('calcLength')};
 const result=calculateTurning(i);calcLast=result.error?null:result;
 const error=result.error||'';
 $('calcError').textContent=error;$('calcError').classList.toggle('error',!!error);
 const isReverse=calcMode==='vc';$('calcHeroLabel').textContent=isReverse?'Фактическая скорость резания Vc':'Обороты для G97';$('calcHeroUnit').textContent=isReverse?'м/мин':'об/мин';$('calcQuickLabel').textContent=isReverse?'Скорость резания Vc':'Обороты для G97';$('calcQuickValue').textContent=error?'Проверь ввод':(isReverse?cFmt(result.actualVc,2)+' м/мин':cFmt(result.usedN,0)+' об/мин');
 $('calcFormula').textContent=isReverse?'Vc = π × D × n / 1000':'n = 1000 × Vc / (π × D)';
 $('calcState').textContent=error?'ПРОВЕРЬ ВВОД':result.limited?'G50 ОГРАНИЧИЛ':'РАСЧЁТ';
 for(const id of ['calcCopyG97','calcCopyG96','calcApply'])$(id).disabled=!!error;
 if(error){$('calcHero').textContent='—';$('calcValues').innerHTML='';$('calcCapNotice').textContent='';$('calcCodeG97').textContent='Исправь ввод';$('calcCodeG96').textContent='Исправь ввод';$('calcChart').innerHTML=renderRpmChart(null);$('calcApplyNotice').textContent='';renderDepthCalc();return}
 $('calcHero').textContent=isReverse?cFmt(result.actualVc,2):cFmt(result.usedN,0);
 $('calcValues').innerHTML=card('Расчётные обороты',cFmt(result.rawN,1),'об/мин','до округления и G50')+card('Скорость при выставленных оборотах',cFmt(result.actualVc,2),'м/мин')+card('Подача на оборот',cFmt(result.perRev,5),'мм/об','G99')+card('Линейная подача',cFmt(result.perMin,2),'мм/мин','G98')+card('Время рабочего прохода',cTime(result.minutes),'',cFmt(result.minutes,3)+' мин без отводов')+card('Обороты после ограничения',cFmt(result.usedN,0),'об/мин');
 $('calcCapNotice').textContent=result.limited?'Расчёт выше заданного предела: использовано '+result.usedN+' об/мин. Фактическая Vc ниже заданной.':'Обороты округлены вниз до целого значения и не превышают заданный предел.';
 const feedLine=result.feedMode+' F'+cCode(result.feed);
 $('calcCodeG97').textContent='G21\nG97 S'+result.usedN+'\n'+feedLine;
 $('calcCodeG96').textContent='G21\nG50 S'+result.limit+'\nG96 S'+cCode(result.requestedVc,6)+'\n'+feedLine;
 const canApply=result.usedN>=50&&result.usedN<=3000&&result.perRev>=.01&&result.perRev<=1;
 $('calcApply').disabled=!canApply;
 $('calcApplyNotice').textContent=canApply?'«В конструктор» переносит рассчитанные S и F в существующую учебную программу G71/G70.': 'Результат за пределами диапазона параметров учебного конструктора (50–3000 об/мин, 0,01–1 мм/об).';
 $('calcChart').innerHTML=renderRpmChart(result);renderDepthCalc();
}
function renderDepthCalc(){
 const d=calculateDepth(calcGet('calcD0'),calcGet('calcD1'),calcGet('calcAP'),calcGet('calcAllow'));calcDepthLast=d.error?null:d;
 $('calcDepthError').textContent=d.error||'';$('calcDepthError').classList.toggle('error',!!d.error);
 if(d.error){$('calcDepthValues').innerHTML='';return}
 $('calcDepthValues').innerHTML=card('Всего снять на сторону',cFmt(d.radial),'мм')+card('Черновых проходов',String(d.passes),'шт.')+card('Последний черновой проход',cFmt(d.last),'мм/сторона')+card('Чистовой припуск',cFmt(d.finish),'мм/сторона');
 if(calcLast){const q=calcLast.actualVc*calcGet('calcAP')*calcLast.perRev;const total=calcLast.minutes*(d.passes+(d.finish>0?1:0));$('calcDepthValues').innerHTML+=card('Съём металла (оценка)',cFmt(q,3),'см³/мин','Vc × aₚ × f на полном проходе')+card('Время всех прямых ходов',cTime(total),'','Одинаковые подача и длина; без подводов')}
}
function setCalcMode(mode){calcMode=mode;const reverse=mode==='vc';$('calcVcLabel').classList.toggle('hidden',reverse);$('calcRpmLabel').classList.toggle('hidden',!reverse);$('calculator').querySelectorAll('[data-calc-mode]').forEach(b=>{b.classList.toggle('on',b.dataset.calcMode===mode);b.setAttribute('aria-pressed',b.dataset.calcMode===mode?'true':'false')});renderCalculator()}
$('calculator').querySelectorAll('[data-calc-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.calcMode===calcMode)return;if(calcLast){if(b.dataset.calcMode==='vc')$('calcRpm').value=calcLast.usedN;else $('calcVc').value=cCode(calcLast.actualVc,3)}setCalcMode(b.dataset.calcMode)});
['calcDiameter','calcVc','calcRpm','calcLimit','calcFeed','calcLength'].forEach(id=>$(id).addEventListener('input',renderCalculator));
$('calcFeedMode').onchange=()=>{const mode=$('calcFeedMode').value;if(calcLast)$('calcFeed').value=cCode(mode==='G99'?calcLast.perRev:calcLast.perMin,6);$('calcFeedLabel').textContent='Подача F, '+(mode==='G99'?'мм/об':'мм/мин');renderCalculator()};
['calcD0','calcD1','calcAP','calcAllow'].forEach(id=>$(id).addEventListener('input',renderDepthCalc));
$('calcCopyG97').onclick=()=>{if(calcLast)copy($('calcCodeG97').textContent)};
$('calcCopyG96').onclick=()=>{if(calcLast)copy($('calcCodeG96').textContent)};
$('calcApply').onclick=()=>{if(!calcLast||$('calcApply').disabled)return;$('rpm').value=calcLast.usedN;$('feed').value=cCode(calcLast.perRev,6);updateBuilder();document.querySelector('[data-tab=builder]').click();toast('S и F перенесены в конструктор')};
function convertUnit(from,to,factor){
 const v=calcGet(from);const out=v*factor;
 const valid=Number.isFinite(v)&&Number.isFinite(out);
 $(to).value=valid?String(Number(out.toPrecision(12))):'';$('calcUnitError').textContent=valid?'':'Введи корректное число.';$('calcUnitError').classList.toggle('error',!valid);
}
$('calcMM').addEventListener('input',()=>convertUnit('calcMM','calcUM',1000));$('calcUM').addEventListener('input',()=>convertUnit('calcUM','calcMM',.001));
$('calcDefaults').onclick=()=>{const defaults={calcDiameter:40,calcVc:100,calcRpm:800,calcLimit:2500,calcFeed:0.2,calcLength:95,calcD0:40,calcD1:30,calcAP:1,calcAllow:0.4,calcMM:1,calcUM:1000};for(const [k,v] of Object.entries(defaults))$(k).value=v;$('calcFeedMode').value='G99';$('calcFeedLabel').textContent='Подача F, мм/об';$('calcUnitError').textContent='';setCalcMode('rpm')};
renderCalculator();
