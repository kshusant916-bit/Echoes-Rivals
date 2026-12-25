import {build} from 'vite'
import fs from 'node:fs'
await build({base:'./',build:{outDir:'offline',rolldownOptions:{output:{codeSplitting:false}}}})
let html=fs.readFileSync('offline/index.html','utf8')
function read(src){return fs.readFileSync('offline/'+src,'utf8')}
html=html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+read(src).replaceAll('./pulse.mp3','data:audio/mpeg;base64,'+fs.readFileSync('public/pulse.mp3').toString('base64')).replaceAll('</script','<\\/script')+'</script>').replace(/<link[^>]*href="([^"]+.css)"[^>]*>/,(_,src)=>'<style>'+read(src)+'</style>')
for(const name of ['campaign','rush','ghost','mirror','battle','versus'])html=html.replaceAll('./'+name+'.mp3','data:audio/mpeg;base64,'+fs.readFileSync('public/'+name+'.mp3').toString('base64'))
fs.writeFileSync('Play.html',html)
const notices=['three','rapier'].map(name=>fs.readFileSync('licenses/'+name+'.txt','utf8')).join('\n')
fs.appendFileSync('Play.html','\n<!--\n'+notices.replaceAll('--','- -')+'\n-->')
