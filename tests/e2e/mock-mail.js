const http=require('http');const log=[];
http.createServer((req,res)=>{const ch=[];req.on('data',c=>ch.push(c));req.on('end',async()=>{
 if(req.url==='/__log'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(log))}
 if(req.url==='/__reset'){log.length=0;return res.end('ok')}
 const fd=await new Request('http://x',{method:'POST',headers:{'content-type':req.headers['content-type']||''},body:Buffer.concat(ch)}).formData();
 log.push(Object.fromEntries(fd.entries()));res.setHeader('content-type','application/json');res.end(JSON.stringify({success:true}))})}).listen(54399,'127.0.0.1');
