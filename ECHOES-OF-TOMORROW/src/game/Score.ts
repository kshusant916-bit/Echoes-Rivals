const urls={campaign:'./campaign.mp3',rush:'./rush.mp3',ghost:'./ghost.mp3',mirror:'./mirror.mp3',battle:'./battle.mp3',versus:'./versus.mp3'}
export type Track=keyof typeof urls
export class Score{
  current:Track|null=null
  audio=new Audio()
  enabled=true
  quiet=false
  constructor(){
    this.audio.loop=true
    this.audio.volume=0
    document.addEventListener('visibilitychange',()=>this.sync())
    window.setInterval(()=>{
      const target=this.quiet?.065:.27
      this.audio.volume+=.12*(target-this.audio.volume)
    },70)
  }
  sync(){
    if(this.enabled&&this.current&&!document.hidden)void this.audio.play().catch(()=>{})
    else this.audio.pause()
  }
  play(track:Track|null){
    if(track!==this.current){
      this.audio.pause();this.current=track
      if(track){this.audio.src=urls[track];this.audio.volume=.005}
    }
    this.sync()
  }
}
