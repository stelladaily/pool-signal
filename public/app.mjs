import {summarize,AMBER,SURGE} from './analytics.mjs';
const el=id=>document.getElementById(id); const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2});
const usd=x=>x===null?'—':fmt.format(x);
const pct=x=>x===null?'—':x.toFixed(1)+'%';
const mult=x=>x===null?'—':x.toFixed(1)+'×';
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let result=null,gen=0,abort=null;
function render(){
 const rows=result?.pools??[],s=summarize(rows), order=el('sort').value;
 const sorted=rows.slice().sort((a,b)=>(b[order]??-Infinity)-(a[order]??-Infinity));
 el('stats').replaceChildren(...[
   ['24h sampled volume',usd(s.total),s.known+' pools with volume data'],
   ['Top-3 volume share',pct(s.top3),'of sampled volume'],
   ['Thin-reserve pools',s.thin+' / '+s.knownRes,pct(s.thinVol)+' of sampled volume'],
   ['Accelerating pools',String(s.surge),'3× or more vs prior hourly pace']
 ].map(([a,b,c])=>{const n=make('article',undefined,'metric');n.append(make('span',a),make('strong',b),make('span',c));return n;}));
 el('rows').replaceChildren(...sorted.map(p=>{
  const tr=make('tr'),td=make('td'),a=make('a',p.name);a.href='https://www.geckoterminal.com/solana/pools/'+p.address;a.target='_blank';a.rel='noopener noreferrer';
  td.append(a,make('small',p.dex+' · '+p.address.slice(0,5)+'…'+p.address.slice(-4)));
  tr.append(td,make('td',usd(p.vol24)),make('td',usd(p.liq),p.liq!==null&&p.liq<AMBER?'thin':null),make('td',mult(p.turn)),make('td',mult(p.surge),p.surge>=SURGE?'surge':null),make('td',p.change>0?'+'+pct(p.change):pct(p.change),p.change>0?'gain':p.change<0?'loss':null));return tr;
 }));
 if(!sorted.length){const tr=make('tr'),td=make('td',result?'No Solana pools matched. Try a mint or pool address.':'No data loaded.','empty');td.colSpan=6;tr.append(td);el('rows').append(tr);}
 el('export').disabled=!sorted.length;
}
async function load(q=''){
 const run=++gen;abort?.abort();abort=new AbortController(); result=null;render();
 el('status').className='status';el('status').textContent=q?'Searching Solana pools…':'Loading trending Solana pools…';
 try {
  const r=await fetch('/api/pools'+(q?'?'+new URLSearchParams({q}):''),{signal:abort.signal});const b=await r.json();if(run!==gen)return;
  if(!r.ok)throw new Error(b.error??'Unable to load.');
  result=b;render();
  const credit=el('data-credit');const publicMode=b.source.startsWith('GeckoTerminal');credit.href=publicMode?'https://www.geckoterminal.com/':'https://www.coingecko.com/en/api';credit.textContent=publicMode?'Powered by GeckoTerminal (CoinGecko)':'Powered by CoinGecko API';
  el('status').className=b.stale?'status warning':'status';
  el('status').textContent=(q?'Search: '+q:'Trending')+' · '+b.pools.length+' pools · '+b.source+' · '+(b.stale?'STALE CACHE @ ':'')+b.fetchedAt.replace('T',' ').slice(0,19)+' UTC';
 }catch(e){if(run===gen&&e.name!=='AbortError'){el('status').className='status warning';el('status').textContent=e.message;}}
}
el('sort').onchange=render;
el('search').onsubmit=e=>{e.preventDefault();const q=el('q').value.trim();if(!q)return;load(q);};
el('reset').onclick=()=>{el('q').value='';load();};
el('export').onclick=()=>{
 if(!result)return;
 const e=x=>{const s=String(x??'');return '"'+((typeof x==='string'&&/^[=+\-@\t\r]/.test(s)?"'":'')+s).replaceAll('"','""')+'"';};
 const entries=[['pool','dex','pool_address','base_mint','liquidity_usd','volume_24h_usd','volume_1h_usd','volume_to_liquidity_x','hourly_pace_x','price_change_24h_pct','source','fetched_at_utc','stale_cache'],...result.pools.map(p=>[p.name,p.dex,p.address,p.mint,p.liq,p.vol24,p.vol1,p.turn,p.surge,p.change,result.source,result.fetchedAt,result.stale])];
 const url=URL.createObjectURL(new Blob([entries.map(r=>r.map(e).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=make('a');a.href=url;a.download='pool-signal-solana.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
};
load();
