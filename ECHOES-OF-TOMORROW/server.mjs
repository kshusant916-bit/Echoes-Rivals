// Node 24. Only serve the built game and the room API.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {simulate,duel,rest} from './src/game/Duel.ts'
const html=readFileSync(new URL('./Play.html',import.meta.url))
const rooms=new Map()
const token=()=>randomBytes(18).toString('hex')
setInterval(()=>{
  const now=Date.now()
  for(const [code,r] of rooms){
    if(now-r.created>360000||r.seen.some(t=>now-t>18000)){rooms.delete(code);continue}
    if(r.keys.length===2){
      for(let i=0;i<2;i++)if(now-r.seen[i]>450)r.moves[i]=rest()
      simulate(r.match,r.moves,1/50)
      for(const move of r.moves)move.jump=false
    }
  }
},20).unref()
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  const pathname = new URL(req.url, 'http://localhost').pathname;

if (
  (req.method === 'GET' || req.method === 'HEAD') &&
  ['/', '/Play.html', '/index.html'].includes(pathname)
) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.end(req.method === 'HEAD' ? undefined : html);
}
  function reply(data,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  if(req.url!=='/room'||req.method!=='POST'||req.headers['content-type']!=='application/json')return reply({error:'Room endpoint unavailable'},404)
  try{
    let body=''
    for await(const part of req){body+=part;if(body.length>800)return reply({error:'Request too large'},413)}
    const {op,code,key,id,move}=JSON.parse(body)
    const avatar=[0,1,2].includes(id)?id:0
    if(op==='create'){
      if(rooms.size>=80)return reply({error:'Server full'},503)
      let name
      do{name=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(name))
      const auth=token()
      rooms.set(name,{created:Date.now(),keys:[auth],seen:[Date.now()],match:duel(avatar,0),moves:[rest(),rest()]})
      return reply({key:auth,code:name,side:0})
    }
    const r=rooms.get(code)
    if(!r)return reply({error:'Room closed or code not found'},404)
    if(op==='join'){
      if(r.keys.length===2)return reply({error:'Room full'},409)
      r.keys.push(token());r.seen.push(Date.now());r.match.players[1].id=avatar
      return reply({key:r.keys[1],code,side:1})
    }
    const side=r.keys.indexOf(key)
    if(side<0)return reply({error:'Invalid room key'},403)
    if(op==='leave'){if(r.match.winner===-1)rooms.delete(code);return reply({})}
    r.seen[side]=Date.now()
    r.moves[side]={axis:[-1,1].includes(move?.axis)?move.axis:0,fire:move?.fire===true,jump:r.moves[side].jump||move?.jump===true}
    reply({match:r.keys.length===2?r.match:null})
  }catch{reply({error:'Invalid input'},400)}
}).listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Open http://localhost:'+(process.env.PORT||8080)))
