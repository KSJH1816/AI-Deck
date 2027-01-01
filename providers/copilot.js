const {execFile}=require('node:child_process')
const {promisify}=require('node:util')

const opt={windowsHide:true,timeout:12000}

function normalizeCopilotPlan(raw){
 if(typeof raw!=='string')return null
 const s=raw.trim().toLowerCase()
 if(!s)return null
 if(s==='free'||s==='copilot_free'||s==='free_limited')return '무료 계정'
 if(s==='individual'||s==='pro'||s==='copilot_pro')return 'Pro'
 if(s==='individual_pro'||s==='pro_plus'||s==='pro+'||s==='copilot_pro_plus')return 'Pro+'
 if(s==='business'||s==='copilot_business')return 'Business'
 if(s==='enterprise'||s==='copilot_enterprise')return 'Enterprise'
 return raw.trim().replace(/[_-]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
}

function parseCopilot(data,login=null){
 if(!data||typeof data!=='object')return null
 const plan=normalizeCopilotPlan(data.copilot_plan||data.plan)
 const reset=Date.parse(data.quota_reset_date_utc||data.quota_reset_date||'')||null
 const snaps=data.quota_snapshots||{}
 const limits=[]
 const prem=snaps.premium_interactions
 if(prem&&typeof prem==='object'){
  if(prem.unlimited===true){
   limits.push({label:'프리미엄',left:100,reset})
  }else if(Number.isFinite(prem.percent_remaining)){
   limits.push({label:'프리미엄',left:Math.max(0,Math.min(100,prem.percent_remaining)),reset})
  }else if(Number.isFinite(prem.remaining)&&Number.isFinite(prem.entitlement)&&prem.entitlement>0){
   limits.push({label:'프리미엄',left:Math.max(0,Math.min(100,(prem.remaining/prem.entitlement)*100)),reset})
  }
 }
 const chat=snaps.chat
 if(chat&&typeof chat==='object'&&chat.unlimited!==true){
  if(Number.isFinite(chat.percent_remaining)){
   limits.push({label:'채팅',left:Math.max(0,Math.min(100,chat.percent_remaining)),reset})
  }
 }
 return {
  id:'copilot',
  title:'GitHub Copilot',
  sub:'GitHub',
  account:login||null,
  plan,
  installed:true,
  limits
 }
}

async function readCopilot(){
 const exec=promisify(execFile)
 let userJson
 try{
  const {stdout}=await exec('gh',['api','copilot_internal/user'],opt)
  userJson=JSON.parse(stdout)
 }catch(err){
  if(err?.code==='ENOENT')return {installed:false}
  throw err
 }
 let login=null
 try{
  const {stdout}=await exec('gh',['api','user','--jq','.login'],{...opt,timeout:5000})
  const clean=stdout.trim()
  if(clean&&!clean.includes(' '))login='@'+clean
 }catch{}
 return parseCopilot(userJson,login)
}

module.exports={normalizeCopilotPlan,parseCopilot,readCopilot}
