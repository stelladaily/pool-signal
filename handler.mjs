import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {normalize} from './public/analytics.mjs';
const key=(process.env.COINGECKO_KEY??'').trim(),demo=process.env.COINGECKO_PLAN==='demo';
const upstream=key?{base:demo?'https://api.coingecko.com/api/v3/onchain':'https://pro-api.coingecko.com/api/v3/onchain',headers:{[demo?'x-cg-demo-api-key':'x-cg-pro-api-key']:key},source:'CoinGecko Onchain API'}:{base:'https://api.geckoterminal.com/api/v2',headers:{},source:'GeckoTerminal public API (CoinGecko)'};
const files=new Map([['/',['index.html','text/html; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']],['/app.mjs',['app.mjs','text/javascript; charset=utf-8']],['/analytics.mjs',['analytics.mjs','text/javascript; charset=utf-8']]]);
const cache=new Map(),pending=new Map();const TTL=90000,STALE=3600000,MIN_START_GAP=2500;let lastStart=-Infinity;
const send=(res,code,data)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(data));
async function getPools(query){
 const qs=new URLSearchParams({page:'1'});
 if(query) {qs.set('query',query);qs.set('network','solana');}
 const path=query?'/search/pools':'/networks/solana/trending_pools';
 const old=cache.get(query);
 if(old&&Date.now()-old.ts<TTL)return {...old.body,stale:false};
 if(pending.has(query))return pending.get(query);
 if(performance.now()-lastStart<MIN_START_GAP||pending.size>=4){
  if(old&&Date.now()-old.ts<STALE)return {...old.body,stale:true};
  throw Object.assign(new Error('Please wait a few seconds before starting a fresh query.'),{status:429});
 }
 lastStart=performance.now();
 const active=(async()=>{
  try{
   const result=await fetch(upstream.base+path+'?'+qs,{headers:{accept:'application/json',...upstream.headers},signal:AbortSignal.timeout(8500),redirect:'error'});
   if(!result.ok){
    const err=result.status===401||result.status===403?'Data provider rejected the configured key or plan. Check server configuration.':result.status===429?'Data provider is rate limiting requests. Try again shortly.':'Data provider is temporarily unavailable.';
    throw Object.assign(new Error(err),{status:result.status===429?429:502});
   }
   const parsed=await result.json(); if(!Array.isArray(parsed.data))throw new Error('Unexpected data-provider response.');
   const pools=normalize(parsed.data), ts=Date.now();
   const body={pools,source:upstream.source,fetchedAt:new Date(ts).toISOString(),stale:false};
   if(cache.size>=128)cache.delete(cache.keys().next().value);
   cache.set(query,{body,ts});return body;
  }catch(err){
   if(old&&Date.now()-old.ts<STALE)return {...old.body,stale:true};
   if(!err.status)throw Object.assign(new Error('Could not fetch pool data. Please retry.'),{status:502});
   throw err;
  }finally{pending.delete(query);}
 })();pending.set(query,active);return active;
}
export async function handler(req,res){
 try{
  const u=new URL(req.url,'http://localhost');
  if(!['GET','HEAD'].includes(req.method))return send(res,405,{error:'Read-only service.'});
  if(u.pathname==='/api/pools'){
   if(req.method!=='GET')return send(res,405,{error:'Use GET for data.'});
   const q=(u.searchParams.get('q')??'').trim();
   if(q&&(!/^[a-zA-Z0-9 ._/-]{2,64}$/.test(q)))return send(res,400,{error:'Enter a token symbol, pair, mint, or pool address (2–64 characters).'});
   return send(res,200,await getPools(q));
  }
  if(u.pathname==='/health')return send(res,200,{ok:true,source:upstream.source});
  if(!files.has(u.pathname))return send(res,404,{error:'Page not found.'});
  const [file,contentType]=files.get(u.pathname);
  const data=await readFile(new URL('./public/'+file,import.meta.url));
  res.writeHead(200,{'Content-Type':contentType,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'Referrer-Policy':'no-referrer'}).end(req.method==='HEAD'?undefined:data);
 }catch(e){send(res,e.status??500,{error:e.status?e.message:'Server error.'});}
}
