import {components,evaluate,forecast,DAYS} from './model.mjs';
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const num=n=>n.toLocaleString('en-US');
const baseline=evaluate(), presets={baseline:[0,0],demand:[30,0],delay:[0,5],combined:[30,5]};
let change=30,delay=5,expedited=new Set(),selected=components[0].id,result=evaluate(change,delay,expedited),toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function delta(id,value,base,formatter,higherBad=true){const n=value-base,element=$(id);element.replaceChildren();if(Math.abs(n)<.05){element.textContent='No change vs baseline';return}const span=document.createElement('span');span.className=(higherBad?n>0:n<0)?'bad':'good';span.textContent=(n>0?'+':'−')+formatter(Math.abs(n));element.append(span,document.createTextNode(' vs baseline'))}
function applyPreset(p){[change,delay]=presets[p];expedited.clear();render()}
function reset(){change=0;delay=0;expedited.clear();selected=components[0].id;render();toast('Baseline scenario restored')}
$('presets').addEventListener('click',event=>{const button=event.target.closest('[data-preset]');if(button)applyPreset(button.dataset.preset)});
$('reset').addEventListener('click',reset);
$('demand').addEventListener('input',e=>{change=+e.target.value;render()});
$('delay').addEventListener('input',e=>{delay=+e.target.value;render()});
$('search').addEventListener('input',renderTable);
$('filter').addEventListener('change',renderTable);
$('sku-select').innerHTML=components.map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('');
$('sku-select').addEventListener('change',e=>{selected=e.target.value;renderTable();renderForecast()});
function choose(id){selected=id;$('sku-select').value=id;renderTable();renderForecast()}
$('table-body').addEventListener('click',event=>{const row=event.target.closest('tr[data-id]');if(row)choose(row.dataset.id)});
$('table-body').addEventListener('keydown',event=>{const row=event.target.closest('tr[data-id]');if(row&&(event.key==='Enter'||event.key===' ')){event.preventDefault();choose(row.dataset.id);$('sku-select').focus()}});
$('priority-list').addEventListener('click',event=>{const b=event.target.closest('button[data-expedite]');if(!b)return;const id=b.dataset.expedite;const before=result.value;if(expedited.has(id)){expedited.delete(id);render();toast('Expedited shipment removed from scenario')}else{expedited.add(id);selected=id;render();toast('Expedited shipment simulated · '+money(before-result.value)+' estimated value protected')}});
function renderTable(){
 const search=$('search').value.trim().toLowerCase(),filter=$('filter').value;
 const rows=result.items.filter(x=>(!search||(x.name+' '+x.id+' '+x.category).toLowerCase().includes(search))&&(filter==='all'||(filter==='risk'&&x.missed>0)||(filter==='healthy'&&x.missed===0))).sort((a,b)=>b.riskValue-a.riskValue);
 $('table-body').innerHTML=rows.length?rows.map(x=>'<tr tabindex="0" data-id="'+x.id+'" class="'+(x.id===selected?'selected':'')+'" aria-label="Inspect '+x.name+'"><td><strong>'+x.name+'</strong><small>'+x.id+' · '+x.category+'</small></td><td>'+num(x.stock)+'</td><td>'+num(x.demand)+'</td><td>Day '+x.receiptDay+(x.expedited?' · expedited':'')+'</td><td>'+(x.first?'Day '+x.first:'—')+'</td><td>'+num(x.missed)+'</td><td>'+money(x.riskValue)+'</td><td><span class="status '+x.status+'">'+(x.status==='critical'?'Critical':x.status==='risk'?'At risk':'Healthy')+'</span></td></tr>').join(''):'<tr><td colspan="8" class="empty">No components match these filters.</td></tr>';
 $('table-footer').textContent='Showing '+rows.length+' of '+components.length+' components · Day 1 = tomorrow · Critical = shortage in first 7 days';
}
function renderPriorities(){
 const risk=result.items.filter(x=>x.missed>0).sort((a,b)=>b.riskValue-a.riskValue);
 $('priority-count').textContent=risk.length+' at risk';
 const top=risk.slice(0,3).map(x=>{
 const candidate=forecast(x,change,delay,true),saved=x.riskValue-candidate.riskValue;
 const action=x.expedited?'<button class="undo" data-expedite="'+x.id+'">Undo expedited receipt</button>':saved>0?'<button class="expedite" data-expedite="'+x.id+'">Simulate expedited receipt · protect '+money(saved)+'</button>':'<p>Review additional supply or reduced demand; earlier receipt alone does not eliminate the shortfall.</p>';
 return '<div class="priority-item"><div class="priority-line"><strong>'+x.name+'</strong><span class="priority-value">'+money(x.riskValue)+'</span></div><p>Shortage on day '+x.first+' · '+num(x.missed)+' units unfilled · receipt day '+x.receiptDay+'</p>'+action+'</div>';
 }).join('');
 const resolved=result.items.filter(x=>x.expedited&&!risk.slice(0,3).some(r=>r.id===x.id)).map(x=>'<div class="resolved"><div class="priority-line"><strong>'+x.name+' · expedited</strong></div><button class="undo" data-expedite="'+x.id+'">Undo expedited receipt</button></div>').join('');
 $('priority-list').innerHTML=(top||'<div class="empty">No forecast shortages under this scenario.</div>')+resolved;
 const unmitigated=evaluate(change,delay),protectedValue=unmitigated.value-result.value;
 $('insight-text').textContent=protectedValue>0?'Expedited receipts protect an estimated '+money(protectedValue)+' in modeled order value compared with this scenario without interventions.':risk.length?'Review the highest-value shortages first. Simulate an expedited delivery to estimate the potential benefit before taking action.':'The projected inventory plan fills all modeled demand across the forecast window.';
}
function renderForecast(){
 const item=result.items.find(x=>x.id===selected);
 $('sku-select').value=selected;$('forecast-stock').textContent=num(item.stock)+' units';$('forecast-demand').textContent=num(item.demand)+' units';
 $('forecast-shortage').textContent=item.first?'Day '+item.first:'None forecast';$('forecast-shortage').className=item.first?'bad':'';
 $('chart').setAttribute('aria-label',item.name+' inventory forecast; '+(item.first?'first shortage day '+item.first:'no shortages')+', '+item.missed+' unfilled units.');
 drawChart();
}
function drawChart(){
 const canvas=$('chart'),rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;const dpr=window.devicePixelRatio||1;canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
 const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const w=rect.width,h=rect.height,p={left:48,right:15,top:15,bottom:32},cw=w-p.left-p.right,ch=h-p.top-p.bottom;
 const a=baseline.items.find(x=>x.id===selected),b=result.items.find(x=>x.id===selected);
 const rawMax=Math.max(...a.days.map(x=>x.stock),...b.days.map(x=>x.stock),1);const step=Math.max(25,Math.ceil(rawMax/4/25)*25),max=step*4;
 const xp=d=>p.left+d/DAYS*cw,yp=v=>p.top+ch-v/max*ch;
 for(const d of b.days){if(d.short>0){ctx.fillStyle='#fce4e3';const start=xp(d.day-.5),end=xp(Math.min(DAYS,d.day+.5));ctx.fillRect(start,p.top,end-start,ch)}}
 ctx.font='11px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';ctx.fillStyle='#778995';ctx.strokeStyle='#e7edf0';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){const v=i*step,y=yp(v);ctx.beginPath();ctx.moveTo(p.left,y);ctx.lineTo(w-p.right,y);ctx.stroke();ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText(num(v),p.left-9,y)}
 ctx.textAlign='center';ctx.textBaseline='top';for(let i=0;i<=DAYS;i+=2)ctx.fillText(i===0?'Today':'D'+i,xp(i),h-p.bottom+12);
 const trace=(series,color,width,dashed)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dashed?[5,4]:[]);ctx.beginPath();series.forEach((d,i)=>i?ctx.lineTo(xp(d.day),yp(d.stock)):ctx.moveTo(xp(d.day),yp(d.stock)));ctx.stroke();ctx.setLineDash([])};
 trace(a.days,'#94a6b5',2,true);trace(b.days,'#0c938e',2.6,false);
 b.days.forEach(d=>{if(d.receipt>0||d.short>0){ctx.beginPath();ctx.arc(xp(d.day),yp(d.stock),3.6,0,Math.PI*2);ctx.fillStyle=d.short?'#c4534d':'#0c938e';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.2;ctx.stroke()}});
}
function render(){
 result=evaluate(change,delay,expedited);
 $('demand').value=change;$('delay').value=delay;$('demand-val').value=(change>=0?'+':'')+change+'%';$('delay-val').value=delay+' '+(delay===1?'day':'days');
 for(const button of document.querySelectorAll('[data-preset]')){const [d,l]=presets[button.dataset.preset];const active=change===d&&delay===l;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))}
 $('kpi-risk').textContent=result.risk+' / '+components.length;$('kpi-units').textContent=num(result.units);$('kpi-value').textContent=money(result.value);$('kpi-fill').textContent=result.fill.toFixed(1)+'%';
 delta('diff-risk',result.risk,baseline.risk,num);delta('diff-units',result.units,baseline.units,num);delta('diff-value',result.value,baseline.value,money);delta('diff-fill',result.fill,baseline.fill,v=>v.toFixed(1)+' pp',false);
 renderTable();renderForecast();renderPriorities();
}
function navigate(view){$('dashboard').hidden=view!=='dashboard';$('method').hidden=view!=='method';$('crumb').textContent=view==='dashboard'?'Inventory risk':'How it works';document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===view));window.scrollTo(0,0);if(view==='dashboard')requestAnimationFrame(drawChart)}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.view)));$('back').addEventListener('click',()=>navigate('dashboard'));
$('export').addEventListener('click',()=>{
 const header=['SKU','Component','Category','Demand change (%)','Supplier delay (days)','Expedited','Opening inventory','Daily scenario demand','Receipt units','Receipt day','First shortage day','Unfilled units','Illustrative value at risk ($)','Status'];
 const data=result.items.map(x=>[x.id,x.name,x.category,change,delay,x.expedited?'Yes':'No',x.stock,x.demand,x.receipt,x.receiptDay,x.first??'',x.missed,x.riskValue,x.status]);
 const csv=[header,...data].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='gridops-scenario-analysis.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Scenario analysis exported as CSV');
});
new ResizeObserver(()=>drawChart()).observe($('chart').parentElement);
render();
