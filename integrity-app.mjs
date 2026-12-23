import {datasetWithFixes,reconcile,summary,fixes} from './integrity.mjs';
const $=id=>document.getElementById(id),money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
let reviewed=new Set(),selected='SO-1042',rows=[],toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function render(){
 rows=reconcile(datasetWithFixes(reviewed));const s=summary(rows);
 $('total').textContent=s.total;$('flagged').textContent=s.flagged;$('passed').textContent=s.total-s.flagged;
 const filter=$('filter').value;
 let shown=rows.filter(r=>filter==='all'||(filter==='flagged'?r.issues.length:r.issues.length===0));
 shown.sort((a,b)=>b.issues.length-a.issues.length||a.order.id.localeCompare(b.order.id));
 if(shown.length&&!shown.some(r=>r.order.id===selected))selected=shown[0].order.id;
 $('orders').innerHTML=shown.length?shown.map(r=>'<button class="order '+(r.order.id===selected?'selected':'')+'" data-id="'+r.order.id+'" aria-pressed="'+(r.order.id===selected)+'"><span class="order-top"><b>'+r.order.id+'</b><span class="pill '+(r.issues.length?'issue':'')+'">'+(r.issues.length?'Needs review':'Passed')+'</span></span><small>'+r.order.product+'</small><small>'+(r.issues[0]?.type??'Records agree')+'</small></button>').join(''):'<div class="empty">No orders match this filter.</div>';
 renderDetail();renderAudit();
}
function renderDetail(){
 const r=rows.find(x=>x.order.id===selected);if(!r)return;
 const o=r.order,issue=r.issues[0],f=r.factory,w=r.warehouse;
 const stage=s=>r.issues.some(x=>x.stage===s)?' problem':'';
 const correction=fixes[o.id];
 const records='<div class="data-grid"><article class="record"><h4>Sales / ERP</h4><dl><dt>Ordered units</dt><dd><strong class="big">'+o.qty+'</strong></dd><dt>Product code</dt><dd>'+o.sku+'</dd><dt>Order value</dt><dd>'+money(o.qty*o.price)+'</dd></dl></article><article class="record'+stage('Factory')+'"><h4>Factory / MES</h4><dl><dt>Produced units</dt><dd><strong class="big">'+(f?.qty??'—')+'</strong></dd><dt>Product code</dt><dd class="emphasis">'+(f?.sku??'Missing')+'</dd><dt>Production</dt><dd>'+ (f?.complete?'Complete':'Unconfirmed')+'</dd></dl></article><article class="record'+stage('Warehouse')+'"><h4>Warehouse</h4><dl><dt>Shipped units</dt><dd><strong class="big">'+(w?.qty??'—')+'</strong></dd><dt>Dispatch status</dt><dd class="emphasis">'+(w?.confirmed?'Confirmed':'Not confirmed')+'</dd></dl></article><article class="record'+stage('Billing')+'"><h4>Billing</h4><dl><dt>Invoiced units</dt><dd class="emphasis"><strong class="big">'+r.billed+'</strong></dd><dt>Invoice count</dt><dd class="emphasis">'+r.invoices.length+'</dd><dt>Invoice total</dt><dd>'+money(r.amount)+'</dd></dl></article></div>';
 const header='<div class="detail-title"><div><h2>'+o.id+' · '+o.product+'</h2><p>Same order ID across four sample systems</p></div><span class="pill '+(issue?'issue':'')+'">'+(issue?'Needs review':'Passed')+'</span></div>';
 const banner=issue?'<div class="issue-callout"><h3>'+issue.type+'</h3><p>'+r.issues.map(x=>x.description).join(' ')+'</p></div>':'<div class="issue-callout clean"><h3>All sample checks passed</h3><p>The linked records agree under the simplified rules. This does not guarantee the real-world order is correct.</p></div>';
 const action=issue&&correction?'<div class="review"><h3>Suggested review · '+issue.owner+'</h3><p>'+correction.text+'</p><div class="review-actions"><button class="primary" data-fix="'+o.id+'">Simulate verified correction</button><small>Demo only. No live system changes.</small></div></div>':reviewed.has(o.id)?'<div class="review"><h3>Example correction applied</h3><p>'+correction.text+' The local sample was rechecked.</p><button class="quiet" data-undo="'+o.id+'">Undo example correction</button></div>':'';
 $('detail').innerHTML=header+banner+records+action;
}
function renderAudit(){
 $('audit-list').innerHTML=reviewed.size?[...reviewed].map(id=>'<div class="audit-row"><b>'+id+'</b><span>'+fixes[id].text+'</span><span class="pill">Rechecked</span><button class="quiet" data-undo="'+id+'">Undo</button></div>').join(''):'<div class="empty">No corrections simulated yet.</div>';
}
$('orders').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){selected=b.dataset.id;render()}});
$('filter').addEventListener('change',render);
function actions(e){const b=e.target.closest('button[data-fix],button[data-undo]');if(!b)return;if(b.dataset.fix){reviewed.add(b.dataset.fix);$('filter').value='all';selected=b.dataset.fix;render();toast('Example correction applied. Order rechecked.')}else{reviewed.delete(b.dataset.undo);$('filter').value='all';selected=b.dataset.undo;render();toast('Example correction undone.')}}
$('detail').addEventListener('click',actions);$('audit-list').addEventListener('click',actions);
$('scan').addEventListener('click',()=>{render();const s=summary(rows);$('scan-text').textContent=s.total+' checked · '+s.flagged+' need review';toast('Checks complete: '+s.flagged+' of '+s.total+' orders need review.')});
$('reset').addEventListener('click',()=>{reviewed.clear();selected='SO-1042';$('filter').value='all';$('scan-text').textContent='Compare records by sales order ID.';render();toast('Original sample restored.')});
$('export').addEventListener('click',()=>{
 const matrix=[['Order ID','Component','Sales quantity','Factory SKU','Produced units','Warehouse quantity','Shipment confirmed','Invoice count','Invoiced units','Invoiced amount','Review status','Finding','Sample correction']];
 for(const r of rows)matrix.push([r.order.id,r.order.product,r.order.qty,r.factory?.sku??'',r.factory?.qty??'',r.warehouse?.qty??'',r.warehouse?.confirmed?'Yes':'No',r.invoices.length,r.billed,r.amount,r.issues.length?'Needs review':'Passed',r.issues.map(x=>x.type).join('; '),reviewed.has(r.order.id)?fixes[r.order.id].text:'']);
 const csv=matrix.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='gridops-order-integrity.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Review exported to CSV.')
});
render();
