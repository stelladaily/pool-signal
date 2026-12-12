export const AMBER=50000, SURGE=3;
const num=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x);
export function normalize(records){
 const rows=new Map();
 for(const r of records??[]){
  const a=r?.attributes;if(!a||!r.id?.startsWith('solana_')||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a.address??''))continue;
  const t=a.transactions?.h24;
  const vol24=num(a.volume_usd?.h24),vol1=num(a.volume_usd?.h1),liq=num(a.reserve_in_usd);
  const buys=num(t?.buys),sells=num(t?.sells);
  rows.set(a.address,{address:a.address,name:typeof a.name==='string'?a.name:'Unnamed pool',
   dex:r.relationships?.dex?.data?.id??'unknown', mint:r.relationships?.base_token?.data?.id?.replace(/^solana_/,'')??null,
   liq,vol24,vol1,change:num(a.price_change_percentage?.h24),created:a.pool_created_at??null,
   trades:buys!==null&&sells!==null?buys+sells:null,
   turn:liq>0&&vol24!==null?vol24/liq:null,
   surge:vol1!==null&&vol1>=0&&vol24>vol1?vol1*23/(vol24-vol1):null});
 }
 return [...rows.values()];
}
export function summarize(rows){
 const known=rows.filter(p=>p.vol24!==null&&p.vol24>=0).sort((a,b)=>b.vol24-a.vol24);
 const total=known.reduce((a,p)=>a+p.vol24,0);
 const top3=total?100*known.slice(0,3).reduce((a,p)=>a+p.vol24,0)/total:null;
 const thin=rows.filter(p=>p.liq!==null&&p.liq<AMBER);
 const surge=rows.filter(p=>p.surge!==null&&p.surge>=SURGE);
 let thinVol=null;
 if(total)thinVol=100*thin.reduce((a,p)=>a+(p.vol24??0),0)/total;
 return {total:known.length?total:null,top3,thin:thin.length,thinVol,surge:surge.length,known:known.length,knownRes:rows.filter(p=>p.liq!==null).length};
}
