const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const port=Number(process.env.PORT||4178);
const types={html:'text/html',js:'text/javascript',css:'text/css'};
const files=['index.html','vendor/three.min.js','style.css','data.js','models.js','city.js','simulation.js','game.js'];
http.createServer((req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html';
  if(!files.includes(file))return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(file).slice(1)]+'; charset=utf-8');
  res.end(fs.readFileSync(path.join(__dirname,file)));
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
