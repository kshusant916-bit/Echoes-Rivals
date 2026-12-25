import {rest,type Move,type Match} from './Duel.ts'
type Ticket={key:string,code:string,side:number}
async function request(data:object){
  const response=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)})
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Open the room server URL to play online.')
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Server unavailable')
  return result
}
export class Rooms{
  session?:Ticket
  move:Move=rest()
  generation=0
  leave(){
    this.generation++
    if(this.session)void request({...this.session,op:'leave'}).catch(()=>{})
    this.session=undefined;this.move=rest()
  }
  async connect(code:string,id:number,status:(msg:string)=>void,update:(m:Match,side:number)=>void,failed:(msg:string)=>void){
    this.leave()
    const g=this.generation
    try{
      const session:Ticket=await request({op:code?'join':'create',code,id})
      if(g!==this.generation){void request({...session,op:'leave'}).catch(()=>{});return}
      this.session=session
      status('ROOM  '+session.code+'   •   Waiting for your opponent')
      while(this.generation===g){
        const pending=request({...session,op:'input',move:this.move})
        this.move.jump=false
        const {match}=await pending
        if(g!==this.generation)return
        if(match)update(match,session.side)
        if(match&&match.winner!==-1)return
        await new Promise(r=>setTimeout(r,match?40:350))
      }
    }catch(e){
      if(g===this.generation){this.leave();failed(e instanceof Error?e.message:'Connection lost')}
    }
  }
}
