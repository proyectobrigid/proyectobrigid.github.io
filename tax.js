const taxMode=()=>location.hash==='#tributario'
const fmt=(x,n=1)=>Number(x.toFixed(10)).toLocaleString('es-CL',{minimumFractionDigits:n,maximumFractionDigits:n})
const sign=(x,n=2)=>(x>=0.5*10**(-n)?'+':'')+fmt(x,n)
const legal=[27,25.5,24,23,23,23,23]
const params=[
['Tasa objetivo',12,27,.5,20,'%'],
['Duración de la rebaja',1,6,1,5,'años'],
['Inversión por punto de rebaja',-1,2,.1,.6,'%'],
['Empleo por cada 1 % más de inversión',0,1,.05,.2,'%'],
['Utilidades gravables por punto de rebaja',-1,6,.1,1,'%']]
const control=i=>{let [l,min,max,step,v]=params[i];return `<div class="slider"><label for="tx${i}">${l}</label><output id="out${i}" for="tx${i}"></output><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" id="tx${i}"></div>`}
const docs=`<h3>Calendario aprobado · Ley 21.850</h3><p>El Impuesto de Primera Categoría (IDPC) del régimen general baja de 27 % en 2026 a 25,5 % en 2027, 24 % en 2028 y 23 % en 2029. Son años comerciales. El año tributario de la declaración es el siguiente. Para los años posteriores se mantiene la tasa final en el ejercicio.</p>
<p><a href="https://www.sii.cl/noticias/2026/191026noti01pcr.htm" target="_blank" rel="noopener">SII · Calendario de tasas</a> · <a href="https://www.bcn.cl/leychile/navegar?idNorma=1229250&tipoVersion=0" target="_blank" rel="noopener">Biblioteca del Congreso · Ley 21.850</a></p>
<h3>Referencia fiscal · Estimación oficial</h3><p>En abril de 2026, Dipres presentó una estimación del SII para el proyecto de ley. Cada punto de rebaja implicaría una pérdida directa de 0,15 % del PIB en el régimen semiintegrado. Usamos solo esa sensibilidad como aproximación lineal. La incertidumbre crece cuanto más se aleja la tasa del intervalo de la reforma.</p>
<p><a target="_blank" rel="noopener" href="https://www.dipres.gob.cl/604/articles-416537_doc_pdf.pdf#page=26">Dipres · Informe financiero 84, páginas 26–28</a></p>
<h3>Supuestos del simulador</h3><p>Tu tasa baja en pasos anuales iguales desde 2027. La rebaja acumulada d es 27 menos la tasa de cada año, en puntos porcentuales. La pérdida directa es −0,15 × d en puntos del PIB de referencia. El cálculo con respuesta suma 0,15 × tasa del año × cambio porcentual de la base / 100. Es una comparación anual contra mantener 27 %, con el mismo PIB de referencia.</p>
<p>La inversión y la base imponible varían por separado según d multiplicada por sus respectivos supuestos. El empleo varía según el cambio porcentual de inversión multiplicado por el coeficiente elegido. Son diferencias de nivel frente al escenario sin reforma, aplicadas el mismo año, sin capitalización. La base recoge utilidades gravables, que pueden evolucionar de forma distinta a la inversión.</p>
<p>Los parámetros iniciales son ejemplos editables, sin calibración econométrica. Puedes probar una reacción nula o una caída. El empleo puede responder menos si predomina la automatización. Las empresas también podrían distribuir utilidades o reducir deuda.</p>
<h3>Alcance y límites</h3><p>Se estima el IDPC bruto del régimen general. Quedan fuera Pro Pyme, restituciones, créditos de los propietarios, pagos provisionales, otros impuestos, financiamiento del déficit, rezagos y cambios del ciclo económico. Por ello, el resultado no representa la recaudación fiscal total ni una proyección oficial. Los índices de políticas del otro simulador son independientes.</p>`
function taxHelp(){modal('Cómo se calcula el efecto tributario',docs)}
$('tributario').innerHTML=`<section class="taxhero"><div id="taxart" aria-hidden="true"></div><div class="wrap"><b>CHILE  ·  2026–2032</b><h1>Simulador tributario</h1><p>Compara tu propuesta con la rebaja aprobada por ley<br class="wide"> y con mantener el impuesto corporativo en 27 %.</p></div></section>
<div class="wrap body"><div class="grid"><section class="card"><div class="flex"><h2>Tu rebaja gradual</h2><button id="restart">${icon('reset')}Reiniciar</button></div>
<p class="hint">Elige la tasa final y en cuántos años quieres alcanzarla, a partir de 2027.</p>${control(0)+control(1)}<div id="taxPath"></div><div class="flex assumptions"><h3>¿Cómo reaccionan las empresas?</h3><button id="zero">Poner en cero</button></div>
<p class="muted">Modifica estos supuestos para explorar distintos resultados. Ponerlos en cero aísla el efecto de la tasa.</p>${control(2)+control(3)+control(4)}</section>
<section class="card"><div class="flex"><h2 id="yearTitle"></h2><button class="tag" onclick="taxHelp()">${icon('info')}Ejercicio ilustrativo</button></div>
<p class="muted">Cambios frente al 27 % fijo en el régimen general</p><div id="kpis" aria-live="polite"></div><div class="flex"><h3>Trayectoria anual</h3>${choose('metric','Indicador del gráfico',['Tasa de IDPC','Recaudación de IDPC','Inversión','Empleo'],1)}</div>
<div class="keys"><span>Tu escenario</span><span>Ley 21.850</span><span>27 % fijo</span></div><div id="graph"></div><div id="years" aria-label="Año de comparación"></div><p class="muted" id="units"></p><div id="taxRead" class="take" aria-live="polite"></div></section></div>
<section class="card lower"><div class="flex"><h2 id="compareYear"></h2><button id="downloadTax">${icon('download')}Descargar CSV</button></div><p>Elige un año bajo el gráfico para actualizar la tabla y los indicadores.</p><div class="scroll" id="taxTable"></div><div id="fiscalText"></div><button onclick="taxHelp()">Ver fórmulas y límites</button></section>
<section class="card lower taxdocs"><h2>Fuentes y metodología</h2>${docs}<small>Fuentes consultadas el 22 de diciembre de 2026.</small></section><footer>Proyecto BRIGID · Chile <a href="#simulador">Simulador de políticas</a></footer></div>`
$('taxart').innerHTML=$('art').innerHTML;let year=3
function project(rate,inv,jobs,base){
const d=27-rate,b=d*base,i=d*inv,staticLoss=-.15*d
return [rate,staticLoss+.15*rate*b/100,i,i*jobs,staticLoss,b]}
function pathsTax([target,duration,inv,jobs,base]){
return [legal.map((_,t)=>27-(27-target)*Math.min(t/duration,1)),legal,legal.map(()=>27)].map(r=>r.map(rate=>project(rate,inv,jobs,base)))}
const names=['Tu escenario','Ley 21.850','27 % fijo'],cols=['Tasa','Cambio en IDPC¹','Cambio en inversión','Cambio en empleo','IDPC solo por tasa¹','Cambio en utilidades gravables']
function taxRender(){
const values=params.map((p,i)=>{const v=+$('tx'+i).value;$('out'+i).textContent=fmt(v,i===1?0:i===3?2:1)+' '+(i===1&&v===1?'año':p[5]);return v})
const series=pathsTax(values),m=+$('metric').value,[rate,fisc,inv,job,loss,base]=series[0][year],y=2026+year
$('yearTitle').textContent='Efectos en '+y
$('taxPath').textContent='En '+(2026+values[1])+', tu tasa sería '+fmt(values[0])+' %. La ley contempla '+fmt(legal[values[1]])+' % ese año.'
const moving=Math.abs(fisc)<.00001?'se mantendría':(fisc<0?'bajaría ':'subiría ')+fmt(Math.abs(fisc),2)+' puntos del PIB'
$('taxRead').textContent='En '+y+', con una tasa de '+fmt(rate,2)+' %, la recaudación bruta del impuesto de primera categoría (IDPC) '+moving+'. '+(rate===27?'La tasa coincide con la referencia.':'Para mantener la recaudación del 27 %, las utilidades gravables tendrían que crecer '+fmt((27/rate-1)*100,2)+' %. Tu supuesto es '+sign(base)+' %.')
$('kpis').innerHTML=['Recaudación','Inversión','Empleo'].map((l,i)=>'<div><small>'+l+'</small><b>'+sign([fisc,inv,job][i])+(i?' %':'')+'</b><small>'+(i?'vs. tasa fija':'puntos del PIB')+'</small></div>').join('')
const vals=series.flat().map(x=>x[m]),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1
const X=t=>t*100/6,Y=n=>10+80*(hi-n)/span
let chart='<div class="mesh"><svg width="100%" height="100%" viewBox="0 0 600 100" preserveAspectRatio="none">'
for(let j of [2,1,0])chart+='<polyline fill="none" vector-effect="non-scaling-stroke" stroke="'+['#006955','#b25d25','#69788e'][j]+'" stroke-width="3" stroke-dasharray="'+['none','8 5','3 5'][j]+'" points="'+series[j].map((r,t)=>t*100+','+Y(r[m])).join(' ')+'"/>'
chart+='</svg><div class="cursor" style="left:'+X(year)+'%"></div>'
for(let k=0;k<3;k++)chart+='<span class="tick" style="top:'+(10+40*k)+'%">'+fmt(hi-k*span/2,2)+'</span>'
series.forEach((s,j)=>s.forEach((r,t)=>chart+='<i class="dot d'+j+'" style="left:'+X(t)+'%;top:'+Y(r[m])+'%"></i>'))
$('graph').innerHTML=chart+'</div>'
$('years').innerHTML=legal.map((_,t)=>'<button aria-pressed="'+(t===year)+'" onclick="pickYear('+t+')">'+(2026+t)+'</button>').join('')
$('units').textContent=['Tasa anual del régimen general (%)','Variación del IDPC bruto en puntos del PIB de referencia','Variación de la inversión (%) frente al 27 % fijo','Variación del empleo (%) frente al 27 % fijo'][m]+'. Las líneas coinciden cuando los valores son iguales.'
$('compareYear').textContent='Comparación en '+y
$('taxTable').innerHTML='<table><tr><th>Escenario</th>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+series.map((s,j)=>'<tr class="'+(j?'':'current')+'"><td>'+names[j]+'</td>'+s[year].map((v,k)=>'<td>'+(k?sign(v):fmt(v,2))+([1,4].includes(k)?'':' %')+'</td>').join('')+'</tr>').join('')+'</table>'
$('fiscalText').innerHTML='<p>¹ Diferencias anuales en puntos del PIB de referencia frente a mantener 27 %. Solo se modela el impuesto bruto de las empresas del régimen general. La recaudación total del Estado también depende de otros impuestos y créditos.</p><p>'+(rate===27?'Con la misma tasa de referencia, el modelo no genera diferencias.':'Para recaudar lo mismo con una tasa de <b>'+fmt(rate,2)+' %</b>, la base imponible tendría que aumentar <b>'+fmt((27/rate-1)*100,2)+' %</b>. Tu supuesto para '+y+' es '+sign(base)+' %. '+(fisc< -1e-8?'La rebaja dejaría una brecha de recaudación.':fisc>1e-8?'El aumento de la base superaría el costo directo.':'La base compensaría la rebaja.'))+'</p>'
$('downloadTax').onclick=()=>{let lines=[['Simulación ilustrativa','Año comercial',...cols.map(c=>c.replace('¹',' (puntos PIB)')),...params.map(p=>p[0]+' ('+p[5]+')')],...series.flatMap((s,j)=>s.map((r,t)=>[names[j],2026+t,...r.map(n=>fmt(n,4)),...values.map(v=>fmt(v,2))]))];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='IDPC-Chile-2026-2032.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
}
function pickYear(t){year=t;taxRender();$('years').children[t].focus({preventScroll:true})}
$('graph').onclick=e=>{let rect=$('graph').firstChild.getBoundingClientRect();pickYear(Math.max(0,Math.min(6,Math.round((e.clientX-rect.left)*6/rect.width))))}
$('restart').onclick=()=>{params.forEach((p,i)=>$('tx'+i).value=p[4]);year=3;$('metric').value=1;taxRender()}
$('zero').onclick=()=>{for(let i=2;i<5;i++)$('tx'+i).value=0;taxRender()}
params.forEach((p,i)=>$('tx'+i).oninput=taxRender);$('metric').onchange=taxRender
function route(){let on=taxMode();$('simulador').hidden=on;$('tributario').hidden=!on;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===location.hash));if(on)scrollTo({top:0,behavior:'instant'});else{let dest=$(location.hash.slice(1));if(dest&&['simulador','comparar','datos'].includes(dest.id))dest.scrollIntoView();mark()}}
taxRender();addEventListener('hashchange',route);route()
