import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,summarize} from '../public/analytics.mjs';
const pool=(address,vol,liq,h1)=>({id:'solana_'+address,attributes:{address,volume_usd:{h24:vol,h1},reserve_in_usd:liq,transactions:{h24:{buys:4,sells:2}}}});
test('deduplicates, filters other chains, and computes measures',()=>{
 const a=pool('A'.repeat(32),'2400','10000','600'),b=pool('B'.repeat(32),'600','100000','0');
 const rows=normalize([a,a,b,{...a,id:'eth_wrong'}]);
 assert.equal(rows.length,2);assert.equal(rows[0].surge,23/3);assert.equal(rows[0].turn,.24);assert.equal(rows[0].trades,6);
 assert.deepEqual(summarize(rows),{total:3000,top3:100,thin:1,thinVol:80,surge:1,known:2,knownRes:2});
});
test('preserves missing data',()=>{
 const [a]=normalize([pool('A'.repeat(32),'100',null,'100')]);assert.equal(a.surge,null);assert.equal(a.turn,null);assert.equal(summarize([]).top3,null);
});
