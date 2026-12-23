export const seed = () => ({
 orders:[
  {id:'SO-1042',product:'Compression connectors',sku:'CC-210',qty:120,price:48,customer:'Utility A'},
  {id:'SO-1043',product:'Grounding clamps',sku:'GC-105',qty:80,price:34,customer:'Utility B'},
  {id:'SO-1044',product:'Polymer insulators',sku:'PI-330',qty:60,price:92,customer:'Distributor A'},
  {id:'SO-1045',product:'Surge arresters',sku:'SA-420',qty:24,price:186,customer:'Utility C'},
  {id:'SO-1046',product:'Electrical enclosures',sku:'EE-510',qty:40,price:128,customer:'Industrial A'},
  {id:'SO-1047',product:'Wiring devices',sku:'WD-620',qty:200,price:31,customer:'Distributor B'},
  {id:'SO-1048',product:'Fuse cutouts',sku:'FC-700',qty:45,price:148,customer:'Utility D'},
  {id:'SO-1049',product:'Crossarm brackets',sku:'CB-810',qty:90,price:53,customer:'Utility E'}
 ],
 factory:[
  {id:'SO-1042',sku:'CC-210',qty:120,complete:true},
  {id:'SO-1043',sku:'GC-150',qty:80,complete:true},
  {id:'SO-1044',sku:'PI-330',qty:60,complete:true},
  {id:'SO-1045',sku:'SA-420',qty:24,complete:true},
  {id:'SO-1046',sku:'EE-510',qty:40,complete:true},
  {id:'SO-1047',sku:'WD-620',qty:200,complete:true},
  {id:'SO-1048',sku:'FC-700',qty:45,complete:true},
  {id:'SO-1049',sku:'CB-810',qty:90,complete:true}
 ],
 warehouse:[
  {id:'SO-1042',qty:120,confirmed:true},
  {id:'SO-1043',qty:80,confirmed:true},
  {id:'SO-1044',qty:60,confirmed:false},
  {id:'SO-1045',qty:24,confirmed:true},
  {id:'SO-1046',qty:40,confirmed:true},
  {id:'SO-1047',qty:200,confirmed:true},
  {id:'SO-1048',qty:45,confirmed:true},
  {id:'SO-1049',qty:90,confirmed:true}
 ],
 billing:[
  {id:'SO-1042',qty:12,amount:576},
  {id:'SO-1043',qty:80,amount:2720},
  {id:'SO-1044',qty:60,amount:5520},
  {id:'SO-1045',qty:24,amount:4464},
  {id:'SO-1046',qty:40,amount:5120},
  {id:'SO-1046',qty:40,amount:5120},
  {id:'SO-1047',qty:200,amount:6200},
  {id:'SO-1048',qty:45,amount:6660},
  {id:'SO-1049',qty:90,amount:4770}
 ]
});
export function reconcile(data){
 return data.orders.map(order=>{
  const factory=data.factory.find(x=>x.id===order.id);
  const warehouse=data.warehouse.find(x=>x.id===order.id);
  const invoices=data.billing.filter(x=>x.id===order.id);
  const billed=invoices.reduce((a,b)=>a+b.qty,0);
  const amount=invoices.reduce((a,b)=>a+b.amount,0);
  const issues=[];
  if(!factory)issues.push({type:'Missing factory record',stage:'Factory',owner:'Manufacturing IT',description:'No factory record matches the sales order ID.'});
  else{
   if(factory.sku!==order.sku)issues.push({type:'Different product code',stage:'Factory',owner:'Master data team',description:'Sales requested '+order.sku+' but the factory record uses '+factory.sku+'. Verify the product identity against approved master data.'});
   if(factory.complete&&factory.qty!==order.qty)issues.push({type:'Production quantity mismatch',stage:'Factory',owner:'Manufacturing team',description:'The completed production quantity differs from the ordered quantity.'});
  }
  if(!warehouse)issues.push({type:'Missing warehouse record',stage:'Warehouse',owner:'Warehouse IT',description:'No warehouse record matches the order.'});
  else if(!warehouse.confirmed&&invoices.length)issues.push({type:'Shipment not confirmed',stage:'Warehouse',owner:'Warehouse team',description:'Billing recorded an invoice although the warehouse has not confirmed shipment. Verify dispatch evidence before updating the status.'});
  if(factory&&warehouse&&warehouse.qty>factory.qty)issues.push({type:'Shipment exceeds production',stage:'Warehouse',owner:'Operations team',description:'Warehouse quantity exceeds the factory quantity.'});
  if(invoices.length>1)issues.push({type:'Possible duplicate invoice',stage:'Billing',owner:'Finance team',description:'More than one invoice is recorded for this sample single-invoice order. Verify whether it is a duplicate or a legitimate split.'});
  else if(warehouse?.confirmed&&!invoices.length)issues.push({type:'Missing invoice',stage:'Billing',owner:'Finance team',description:'Shipment is confirmed but no invoice exists for this sample order.'});
  else if(warehouse?.confirmed&&invoices.length===1&&(billed!==warehouse.qty||amount!==warehouse.qty*order.price))issues.push({type:'Invoice quantity mismatch',stage:'Billing',owner:'Finance team',description:'The warehouse shipped '+warehouse.qty+' units, but billing recorded '+billed+'. Review the invoice quantity and amount.'});
  return {order,factory,warehouse,invoices,billed,amount,issues,reviewValue:issues.length?order.qty*order.price:0};
 });
}
export const summary = rows=>({total:rows.length,flagged:rows.filter(r=>r.issues.length).length,issues:rows.reduce((sum,r)=>sum+r.issues.length,0),value:rows.reduce((sum,r)=>sum+r.reviewValue,0)});
export const fixes={
 'SO-1042':{text:'Correct invoice from 12 to 120 units after verifying the dispatch and billing records.',apply:d=>{const b=d.billing.find(x=>x.id==='SO-1042');b.qty=120;b.amount=5760}},
 'SO-1043':{text:'Correct the factory product code from GC-150 to GC-105 after verifying the approved master data.',apply:d=>{d.factory.find(x=>x.id==='SO-1043').sku='GC-105'}},
 'SO-1044':{text:'Confirm dispatch in the warehouse after reviewing the shipment documentation.',apply:d=>{d.warehouse.find(x=>x.id==='SO-1044').confirmed=true}},
 'SO-1046':{text:'Remove the confirmed duplicate invoice from the simulated record.',apply:d=>{const index=d.billing.findLastIndex(x=>x.id==='SO-1046');d.billing.splice(index,1)}}
};
export function datasetWithFixes(reviewed){const d=seed();for(const id of reviewed)fixes[id]?.apply(d);return d}
