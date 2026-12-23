export const DAYS=14;
export const components=[
  {id:"EL-104",name:"Surge arrester",category:"Utility protection",stock:160,daily:24,receipt:240,day:5,value:186},
  {id:"UT-207",name:"Polymer insulator",category:"Grid components",stock:260,daily:33,receipt:350,day:6,value:92},
  {id:"EL-312",name:"Compression connector",category:"Electrical connections",stock:640,daily:55,receipt:520,day:8,value:24},
  {id:"UT-420",name:"Load break switch",category:"Utility protection",stock:120,daily:11,receipt:105,day:11,value:425},
  {id:"EL-518",name:"Industrial enclosure",category:"Electrical equipment",stock:310,daily:19,receipt:185,day:10,value:128},
  {id:"EL-609",name:"Grounding clamp",category:"Electrical connections",stock:790,daily:41,receipt:560,day:8,value:18},
  {id:"UT-721",name:"Crossarm bracket",category:"Grid components",stock:435,daily:29,receipt:290,day:7,value:53},
  {id:"EL-835",name:"Wiring device",category:"Electrical equipment",stock:1050,daily:64,receipt:700,day:6,value:31},
  {id:"UT-940",name:"Fuse cutout",category:"Utility protection",stock:285,daily:22,receipt:250,day:8,value:148}
];

export function forecast(c,change=0,delay=0,expedited=false){
 const demand=Math.max(0,Math.round(c.daily*(1+change/100)));
 const receiptDay=Math.max(1,c.day+delay-(expedited?5:0));
 let stock=c.stock,missed=0,filled=0,first=null;
 const days=[{day:0,stock,short:0,receipt:0}];
 for(let day=1;day<=DAYS;day++){
  const receipt=day===receiptDay?c.receipt:0;
  stock+=receipt;
  const served=Math.min(stock,demand);
  const short=demand-served;
  stock-=served;filled+=served;missed+=short;
  if(short>0&&first===null)first=day;
  days.push({day,stock,short,receipt});
 }
 return {...c,demand,receiptDay,days,missed,filled,first,riskValue:missed*c.value,expedited,status:first===null?'healthy':first<=7?'critical':'risk'};
}
export function evaluate(change=0,delay=0,expedited=new Set()){
 const items=components.map(c=>forecast(c,change,delay,expedited.has(c.id)));
 const risk=items.filter(x=>x.missed>0).length;
 const units=items.reduce((sum,x)=>sum+x.missed,0);
 const value=items.reduce((sum,x)=>sum+x.riskValue,0);
 const demand=items.reduce((sum,x)=>sum+x.demand*DAYS,0);
 const filled=items.reduce((sum,x)=>sum+x.filled,0);
 return {items,risk,units,value,fill:demand?100*filled/demand:100,demand,filled};
}
