#!/usr/bin/env node
// Optional Claude Code statusLine hook that feeds rate_limits into AI Deck without altering existing output.
// Configure in ~/.claude/settings.json:
//   "statusLine": { "type": "command", "command": "node \"<path-to-ai-deck>/claude-statusline.js\"" }
// Set AI_DECK_CHAIN_STATUSLINE to forward stdin to your previous statusLine command.
const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')

let input=''
process.stdin.setEncoding('utf8')
process.stdin.on('data',chunk=>{if(input.length<65536)input+=chunk})
process.stdin.on('end',()=>{
 try{
  const data=JSON.parse(input)
  const rl=data?.rate_limits||data?.rateLimits
  if(rl&&(rl.five_hour||rl.seven_day||rl.fiveHour||rl.sevenDay)){
   const home=process.env.AI_DECK_TEST_HOME||path.join(process.env.LOCALAPPDATA||process.env.HOME||'.','AI-Deck')
   fs.mkdirSync(home,{recursive:true})
   const outFile=path.join(home,'claude-code-usage.json')
   const payload={
    rate_limits:rl,
    account:data.email||data.account?.email||null,
    plan:data.plan||data.subscription_type||null,
    model:data.model?.display_name||data.model?.id||null,
    updated_at:Date.now()
   }
   fs.writeFileSync(outFile+'.tmp',JSON.stringify(payload))
   fs.renameSync(outFile+'.tmp',outFile)
  }
 }catch{}
 const chain=process.env.AI_DECK_CHAIN_STATUSLINE
 if(chain){
  const res=spawnSync(chain,{input,shell:true,stdio:['pipe','inherit','inherit']})
  process.exit(res.status||0)
 }
})
