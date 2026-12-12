import {readFile,writeFile,mkdir} from 'node:fs/promises';
const assets={};
for(const [route,file,type] of [
  ['/','index.html','text/html'],
  ['/style.css','style.css','text/css'],
  ['/app.mjs','app.mjs','text/javascript'],
  ['/analytics.mjs','analytics.mjs','text/javascript'],
]){
 assets[route]=[await readFile('public/'+file,'utf8'),type+'; charset=utf-8'];
}
const snapshot=JSON.parse(await readFile('public/trending-snapshot.json','utf8'));
const analytics=assets['/analytics.mjs'][0].replace(/^export /gm,'');
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js','const snapshot='+JSON.stringify(snapshot)+'; const assets='+JSON.stringify(assets)+';\n'+analytics+'\n'+await readFile('worker-template.mjs','utf8'));
