// Tiny in-memory stand-in for Upstash Redis REST, used only by the end-to-end tests.
/* eslint-disable @typescript-eslint/no-require-imports */
const http=require('http'); const m=new Map();
http.createServer((q,s)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{const c=JSON.parse(b);let r=null;const [op,k,...a]=c;
 if(op==='GET')r=m.get(k)??null; else if(op==='SET'){m.set(k,a[0]);r='OK'} else if(op==='DEL'){r=m.delete(k)?1:0} else if(op==='INCR'){const n=Number(m.get(k)??0)+1;m.set(k,String(n));r=n} else if(op==='EXPIRE')r=1;
 s.setHeader('content-type','application/json');s.end(JSON.stringify({result:r}));});}).listen(3200);
