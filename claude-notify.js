#!/usr/bin/env node
// AI Deck local agent notification helper (for Claude Code hooks, scripts, or CLI wrappers).
// Example in ~/.claude/settings.json:
//   "hooks": {
//     "Notification": [{ "hooks": [{ "type": "command", "command": "node \"<path>/claude-notify.js\" --status approval --agent \"Claude Code\" --app code" }] }],
//     "Stop":         [{ "hooks": [{ "type": "command", "command": "node \"<path>/claude-notify.js\" --status done --agent \"Claude Code\" --app code" }] }]
//   }
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')

function argVal(flag,fallback=''){
 const i=process.argv.indexOf(flag)
 return i>=0&&process.argv[i+1]?process.argv[i+1]:fallback
}

let stdinData=''
if(!process.stdin.isTTY){
 process.stdin.setEncoding('utf8')
 process.stdin.on('data',c=>{if(stdinData.length<16384)stdinData+=c})
 process.stdin.on('end',send)
 setTimeout(send,350).unref()
}else{
 send()
}

let sent=false
function send(){
 if(sent)return
 sent=true
 const home=process.env.AI_DECK_TEST_HOME||path.join(process.env.LOCALAPPDATA||process.env.HOME||'.','AI-Deck')
 const port=process.env.AI_DECK_TEST_HOME?43832:43820
 let token=''
 try{token=fs.readFileSync(path.join(home,'hook-token.txt'),'utf8').trim()}catch{return}
 if(!token)return

 let parsed=null
 try{if(stdinData.trim())parsed=JSON.parse(stdinData)}catch{}
 const hookEvent=String(parsed?.hook_event_name||parsed?.event||'').toLowerCase()
 let status=argVal('--status')
 if(!status){
  if(hookEvent.includes('permission')||hookEvent.includes('notif'))status='approval'
  else if(hookEvent.includes('stop')||hookEvent.includes('complete'))status='done'
  else if(hookEvent.includes('error')||hookEvent.includes('fail'))status='error'
  else status='info'
 }
 const agent=argVal('--agent','Claude Code').slice(0,28)
 const app=argVal('--app','code')
 const rawMsg=argVal('--message')||(typeof parsed?.message==='string'?parsed.message:status==='approval'?'승인 대기가 필요합니다':status==='done'?'작업이 완료되었습니다':status==='error'?'작업 중 오류가 발생했습니다':'새 알림이 도착했습니다')
 const message=rawMsg.replace(/[\r\n\t]+/g,' ').trim().slice(0,80)

 const body=JSON.stringify({agent,status,message,app})
 const req=http.request({
  hostname:'127.0.0.1',
  port,
  path:'/agent-event',
  method:'POST',
  timeout:2500,
  headers:{
   'Content-Type':'application/json',
   'Content-Length':Buffer.byteLength(body),
   'Origin':'http://127.0.0.1:'+port,
   'X-AI-Deck-Hook':token
  }
 },res=>{res.resume()})
 req.on('error',()=>{})
 req.write(body)
 req.end()
}
