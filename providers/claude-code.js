const fs=require('node:fs')
const path=require('node:path')

function num(v){
 const n=Number(v)
 return Number.isFinite(n)?n:null
}
function toMs(ts){
 if(ts===null||ts===undefined)return null
 if(typeof ts==='number'&&Number.isFinite(ts))return ts<1e12?ts*1000:ts
 if(typeof ts==='string'){
  const parsed=Date.parse(ts)
  if(Number.isFinite(parsed))return parsed
  const asNum=Number(ts)
  if(Number.isFinite(asNum))return asNum<1e12?asNum*1000:asNum
 }
 return null
}
function parseLimit(obj,label){
 if(!obj||typeof obj!=='object')return null
 const used=num(obj.used_percentage??obj.usedPercent??obj.utilization)
 const remaining=num(obj.remaining_percentage??obj.remainingPercent)
 let left=null
 if(used!==null)left=Math.max(0,Math.min(100,100-used))
 else if(remaining!==null)left=Math.max(0,Math.min(100,remaining<=1&&remaining>=0?remaining*100:remaining))
 if(left===null)return null
 return {
  label,
  left,
  reset:toMs(obj.resets_at??obj.resetsAt??obj.reset_time)
 }
}
function parseClaudeCode(payload){
 if(!payload||typeof payload!=='object')return null
 const rl=payload.rate_limits||payload.rateLimits||payload
 const five=parseLimit(rl.five_hour||rl.fiveHour||rl.primary,'5시간')
 const week=parseLimit(rl.seven_day||rl.sevenDay||rl.weekly||rl.secondary,'주간')
 const limits=[five,week].filter(Boolean)
 if(!limits.length)return null
 const account=typeof payload.email==='string'?payload.email:(typeof payload.account==='string'?payload.account:null)
 const plan=typeof payload.plan==='string'?payload.plan:(typeof payload.subscription_type==='string'?payload.subscription_type:null)
 return {
  title:'Claude Code',
  sub:'Anthropic',
  account,
  plan,
  time:toMs(payload.updated_at??payload.time)||Date.now(),
  limits
 }
}
function readClaudeCodeSnapshot(homeDir){
 if(!homeDir)return null
 const file=path.join(homeDir,'claude-code-usage.json')
 try{
  if(!fs.existsSync(file))return null
  const raw=JSON.parse(fs.readFileSync(file,'utf8'))
  return parseClaudeCode(raw)
 }catch{return null}
}
module.exports={parseClaudeCode,readClaudeCodeSnapshot}
