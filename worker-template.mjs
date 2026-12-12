const common={
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
 'Referrer-Policy':'no-referrer',
};
const cache=new Map(),pending=new Map();let lastStart=-Infinity;
function json(body,status=200){return Response.json(body,{status,headers:common});}
async function getPools(q,env){
 const now=Date.now(),prev=cache.get(q);
 if(prev&&now-prev.at<90000)return prev.body;
 if(pending.has(q))return pending.get(q);
 if(now-lastStart<2500||pending.size>=4){
  if(prev&&now-prev.at<3600000)return {...prev.body,stale:true};
  throw Object.assign(new Error('Please wait a few seconds before a fresh query.'),{status:429});
 }
 lastStart=now;
 const task=(async()=>{
  try{
   const key=String(env.COINGECKO_KEY??'').trim(), demo=env.COINGECKO_PLAN==='demo';
   const base=key?(demo?'https://api.coingecko.com/api/v3/onchain':'https://pro-api.coingecko.com/api/v3/onchain'):'https://api.geckoterminal.com/api/v2';
   const headers={accept:'application/json'};
   if(key)headers[demo?'x-cg-demo-api-key':'x-cg-pro-api-key']=key;
   const params=new URLSearchParams({page:'1'});
   if(q){params.set('query',q);params.set('network','solana');}
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),8000);
   let res;
   try{res=await fetch(base+(q?'/search/pools':'/networks/solana/trending_pools')+'?'+params.toString(),{headers,redirect:'manual',signal:controller.signal});}
   finally{clearTimeout(timeout);}
   if(!res.ok)throw Object.assign(new Error(res.status===429?'Data source is rate limiting requests. Try again shortly.':res.status===401||res.status===403?'Data source rejected the configured key or plan.':'Data source is temporarily unavailable.'),{status:res.status===429?429:502});
   const data=await res.json();if(!Array.isArray(data.data))throw Error('Unexpected API response');
   const body={pools:normalize(data.data),source:key?'CoinGecko Onchain API':'GeckoTerminal public API (CoinGecko)',fetchedAt:new Date().toISOString(),stale:false};
   if(cache.size>=128)cache.delete(cache.keys().next().value);
   cache.set(q,{body,at:Date.now()});return body;
  }catch(e){
   if(prev&&now-prev.at<3600000)return {...prev.body,stale:true};
   if(!q&&!env.COINGECKO_KEY)return {...snapshot,stale:true,source:snapshot.source+' • captured sample'};
   console.warn('pool_fetch_failed',e.status??'network',e.name??'Error',String(e.message??'').slice(0,180).replace(/(?:CG-|Bearer\s)[A-Za-z0-9_\-]+/gi,'[redacted]'));
   if(e.status)throw e;
   throw Object.assign(new Error('Could not fetch pool data. Please retry.'),{status:502});
  }finally{pending.delete(q);}
 })();
 pending.set(q,task);return task;
}
export default {async fetch(req,env={}){
 const {pathname,searchParams}=new URL(req.url);
 if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Read-only service.'},405);
 if(pathname==='/api/pools'){
  if(req.method!=='GET')return json({error:'Use GET for data.'},405);
  const q=(searchParams.get('q')??'').trim();
  if(q&&!/^[a-zA-Z0-9 ._/-]{2,64}$/.test(q))return json({error:'Enter a token symbol, pair, mint, or pool address (2–64 characters).'},400);
  try{return json(await getPools(q,env));}catch(e){return json({error:e.status?e.message:'Server error.'},e.status??500);}
 }
 if(pathname==='/health')return json({ok:true});
 if(!Object.hasOwn(assets,pathname))return json({error:'Page not found.'},404);
 const [body,type]=assets[pathname];
 return new Response(req.method==='HEAD'?null:body,{headers:{...common,'Content-Type':type}});
}};
