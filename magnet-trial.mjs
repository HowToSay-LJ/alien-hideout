import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./dist/',import.meta.url));
http.createServer((req,res)=>{
 let file;
 try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}
 catch{res.writeHead(400).end();return;}
 if(file===path.resolve(root))file=path.join(root,'index.html');
 if(!file.startsWith(root)){res.writeHead(403).end();return;}
 fs.readFile(file,(err,bytes)=>{
  if(err){res.writeHead(404).end();return;}
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.mp3':'audio/mpeg','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
  res.end(bytes);
 });
}).listen(4294,'127.0.0.1');