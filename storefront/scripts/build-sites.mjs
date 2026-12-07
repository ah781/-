import { build } from 'esbuild';
import { readdir, readFile, mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
await rm('dist',{recursive:true,force:true});
await mkdir('dist/server',{recursive:true});
await build({entryPoints:['.output/server/index.mjs'],outfile:'dist/server/app.js',bundle:true,format:'esm',platform:'neutral',conditions:['workerd'],external:['node:*'],logLevel:'warning'});
const files={};
async function collect(dir,base='') {for(const d of await readdir(dir,{withFileTypes:true})){let name=path.posix.join(base,d.name),p=path.join(dir,d.name);if(d.isDirectory())await collect(p,name);else files['/'+name]=(await readFile(p)).toString('base64');}}
await collect('.output/public');
const wrapper=`import app from './app.js';\nconst assets=${JSON.stringify(files)};\nexport default {async fetch(request,env,ctx){const url=new URL(request.url);const value=assets[url.pathname];if(value){const ext=url.pathname.split('.').pop();const types={js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',ico:'image/x-icon',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'};const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));return new Response(bytes,{headers:{'Content-Type':types[ext]||'application/octet-stream','Cache-Control':'public,max-age=3600'}})}return app.fetch(request,env,ctx)}};`;
await writeFile('dist/server/wrapper.js',wrapper);
await build({entryPoints:['dist/server/wrapper.js'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'neutral',external:['node:*'],logLevel:'warning'});
await mkdir('dist/.openai',{recursive:true});await cp('.openai/hosting.json','dist/.openai/hosting.json');
