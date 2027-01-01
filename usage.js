const {spawn}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const codexProvider=require('./providers/codex')
const agyProvider=require('./providers/antigravity')
const claudeProvider=require('./providers/claude-code')
const copilotProvider=require('./providers/copilot')
const cursorProvider=require('./providers/cursor')
const localTools=require('./providers/local-tools')

const REFRESH_OPTIONS=[30,60,180,300,600,1800]
let refreshSec=300

const PLATFORM_CATALOG=[
 {id:'claude',title:'Claude',sub:'Anthropic',icon:'claude',plans:['미확인','무료 계정','Pro','Max 5x','Max 20x','Team','Enterprise'],quotaHint:'Claude Code 상태줄 훅 연동 시 잔여량 표시'},
 {id:'copilot',title:'GitHub Copilot',sub:'GitHub',icon:'copilot',plans:['미확인','무료 계정','Pro','Pro+','Business','Enterprise'],quotaHint:'GitHub CLI(gh) 로그인 시 프리미엄 잔여량 자동 표시'},
 {id:'cursor',title:'Cursor',sub:'Anysphere',icon:'cursor',plans:['미확인','무료 계정','Pro','Pro+','Ultra','Business','Enterprise'],quotaHint:'로컬 설치에서 요금제 자동 감지 · 잔여량 API 미제공'},
 {id:'gemini-cli',title:'Gemini CLI',sub:'Google',icon:'gemini',plans:['미확인','무료 계정','Google AI Pro','Google AI Ultra','API / Paid','Workspace'],quotaHint:'로컬 설치 감지 · CLI 잔여율 API 미제공'},
 {id:'chatgpt',title:'ChatGPT',sub:'OpenAI',icon:'chat',plans:['미확인','무료 계정','Go','Plus','Pro','Team','Enterprise'],quotaHint:'웹 구독 별도 표시 · Codex CLI와 구분'},
 {id:'perplexity',title:'Perplexity',sub:'Perplexity',icon:'perplexity',plans:['미확인','무료 계정','Pro','Max','Enterprise'],quotaHint:'웹 구독 표시 · 잔여량 API 미제공'},
 {id:'windsurf',title:'Windsurf',sub:'Codeium',icon:'windsurf',plans:['미확인','무료 계정','Pro','Teams','Enterprise'],quotaHint:'로컬 설치 감지 · 잔여량 API 미제공'},
 {id:'grok',title:'Grok',sub:'xAI',icon:'grok',plans:['미확인','무료 계정','SuperGrok','SuperGrok Heavy','X Premium+'],quotaHint:'웹 구독 표시 · 잔여량 API 미제공'}
]
const PLATFORM_MAP=Object.fromEntries(PLATFORM_CATALOG.map(p=>[p.id,p]))

function planName(value){
 if(typeof value!=='string')return null
 const plan=value.trim().replace(/[_-]+/g,' ')
 if(!plan||/^(unknown|none|null|undefined|미확인)$/i.test(plan)||plan.length>64)return null
 if(/^(free|free tier|google ai free|free plan|free trial|copilot free|무료|무료 계정)$/i.test(plan))return '무료 계정'
 return plan.replace(/\b[a-z]/g,c=>c.toUpperCase())
}
function planTier(plan){
 if(typeof plan!=='string'||!plan.trim())return 'unknown'
 const p=plan.trim().toLowerCase()
 if(/^(미확인|unknown|none|null|undefined)$/.test(p))return 'unknown'
 if(/^(무료|무료 계정|free|free tier|google ai free|free plan|free trial|copilot free|starter|unpaid)$/.test(p)||p.includes('무료')||/\bfree\b/.test(p))return 'free'
 return 'paid'
}
function cleanLabel(value){
 return typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,24):''
}
function email(value){
 return typeof value==='string'&&/^[^\s@<>]+@[^\s@<>]+$/.test(value)?value:null
}
function accountLabel(address,local){
 if(typeof address==='string'&&address.startsWith('@')&&address.length>1){
  if(local)return address
  const u=address.slice(1)
  return '@'+u.slice(0,Math.min(3,Math.max(1,u.length-2)))+'•••'
 }
 if(!email(address))return null
 if(local)return address
 const [user,domain]=address.split('@')
 const prefix=user.slice(0,Math.min(4,Math.max(0,user.length-2)))
 return prefix+'•••'+(user.length>5?user.slice(-2):'')+'@'+domain
}

let storeDir=null
function writeJsonAtomic(file,data){
 if(!storeDir)return
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const tmp=file+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(data,null,2))
 fs.renameSync(tmp,file)
}
function profilesFile(){return storeDir?path.join(storeDir,'codex-profiles.json'):null}
function profilesRoot(){return storeDir?path.join(storeDir,'codex-profiles'):null}
function agyCacheFile(){return storeDir?path.join(storeDir,'agy-cache.json'):null}
function settingsFile(){return storeDir?path.join(storeDir,'settings.json'):null}
function plansFile(){return storeDir?path.join(storeDir,'ai-plans.json'):null}
function historyFile(){return storeDir?path.join(storeDir,'usage-history.json'):null}
function legacyClaudeFile(){return storeDir?path.join(storeDir,'claude-plan.json'):null}

function setRefreshInterval(sec){
 const n=Number(sec)
 if(!REFRESH_OPTIONS.includes(n))return false
 refreshSec=n
 const file=settingsFile()
 if(file)writeJsonAtomic(file,{refreshSec})
 return true
}
function getRefreshInterval(){return refreshSec}
function manualCooldownMs(){return refreshSec<=30?15000:30000}

let codexSources=[codexProvider.makeSource()]
let agyCache={accounts:{},order:[],labels:{}}
let agyState={activeKey:null,start:0,busy:false,error:false,time:undefined,fallbackCards:[{title:'Antigravity',sub:'Google',limits:[]}]}
let manualPlans={}
let copilotState={start:0,busy:false,error:false,time:undefined,data:null,installed:false}
let localScan={start:0,cursor:null,geminiCli:null,windsurf:null}
let usageHistory={}
let updateCb=null
function onUpdate(fn){updateCb=typeof fn==='function'?fn:null}
function notifyChange(){try{if(updateCb)updateCb()}catch{}}

function saveHistory(){
 const file=historyFile()
 if(file)writeJsonAtomic(file,usageHistory)
}
function recordHistoryPoint(key,left,now=Date.now()){
 if(typeof key!=='string'||!Number.isFinite(left))return false
 const val=Math.max(0,Math.min(100,Math.round(left*10)/10))
 const list=Array.isArray(usageHistory[key])?usageHistory[key]:[]
 const cutoff=now-7*86400000
 const pruned=list.filter(pt=>Array.isArray(pt)&&pt.length===2&&pt[0]>=cutoff&&Number.isFinite(pt[1]))
 const last=pruned[pruned.length-1]
 if(last&&now-last[0]<120000&&Math.abs(last[1]-val)<1)return false
 pruned.push([now,val])
 usageHistory[key]=pruned.slice(-168)
 saveHistory()
 return true
}
function analyzeHistory(key,currentLeft,resetMs=null,now=Date.now()){
 const list=Array.isArray(usageHistory[key])?usageHistory[key]:[]
 const spark=list.slice(-20).map(pt=>Math.round(pt[1]))
 if(!Number.isFinite(currentLeft)||currentLeft<=0||list.length<2)return {spark,burnPerHour:null,etaMs:null}
 const minTime=now-6*3600000
 let earliest=list[list.length-1]
 let prevVal=earliest[1]
 for(let i=list.length-2;i>=0;i--){
  const [t,v]=list[i]
  if(t<minTime)break
  if(v<prevVal-5)break
  earliest=list[i]
  prevVal=v
 }
 const latest=list[list.length-1]
 const dtMs=latest[0]-earliest[0]
 const drop=earliest[1]-currentLeft
 if(dtMs<180000||drop<2)return {spark,burnPerHour:null,etaMs:null}
 const burnPerHour=Number((drop/(dtMs/3600000)).toFixed(1))
 if(burnPerHour<=0.2)return {spark,burnPerHour:null,etaMs:null}
 const etaMs=Math.round((currentLeft/burnPerHour)*3600000)
 if(Number.isFinite(resetMs)&&resetMs>now&&now+etaMs>=resetMs){
  return {spark,burnPerHour,etaMs:null}
 }
 return {spark,burnPerHour,etaMs:Math.min(etaMs,7*86400000)}
}

function saveCodexProfiles(){
 const file=profilesFile()
 if(!file)return
 const def=codexSources.find(s=>s.isDefault)
 const profiles=codexSources.filter(s=>!s.isDefault).map(s=>({
  id:s.profileId,
  label:s.label,
  account:s.savedAccount||s.cards[0]?.account||null
 }))
 writeJsonAtomic(file,{defaultLabel:def?.label||'',profiles})
}
function saveAgyCache(){
 const file=agyCacheFile()
 if(!file)return
 writeJsonAtomic(file,agyCache)
}
function saveManualPlans(){
 const file=plansFile()
 if(!file)return
 writeJsonAtomic(file,manualPlans)
}
function setPlatformPlan(id,plan){
 const meta=PLATFORM_MAP[id]
 if(!meta||!meta.plans.includes(plan))return false
 if(plan==='미확인')delete manualPlans[id]
 else manualPlans[id]=plan
 saveManualPlans()
 return true
}
function getPlatformPlans(){return {...manualPlans}}

function sanitizeCachedCards(cards){
 if(!Array.isArray(cards))return []
 return cards.filter(c=>c&&typeof c.title==='string'&&typeof c.sub==='string'&&Array.isArray(c.limits)).map(c=>({
  title:c.title,
  sub:c.sub,
  limits:c.limits.filter(x=>x&&typeof x.label==='string'&&Number.isFinite(x.left)).map(x=>({
   label:x.label,
   left:x.left,
   reset:Number.isFinite(x.reset)?x.reset:null
  }))
 }))
}
function init(homeDir){
 storeDir=homeDir||null
 refreshSec=300
 codexSources=[codexProvider.makeSource()]
 agyCache={accounts:{},order:[],labels:{}}
 agyState={activeKey:null,start:0,busy:false,error:false,time:undefined,fallbackCards:[{title:'Antigravity',sub:'Google',limits:[]}]}
 manualPlans={}
 copilotState={start:0,busy:false,error:false,time:undefined,data:null,installed:false}
 localScan={start:0,cursor:null,geminiCli:null,windsurf:null}
 usageHistory={}
 if(!storeDir)return
 try{
  const saved=JSON.parse(fs.readFileSync(historyFile(),'utf8'))
  if(saved&&typeof saved==='object')usageHistory=saved
 }catch{}
 try{
  const saved=JSON.parse(fs.readFileSync(settingsFile(),'utf8'))
  if(REFRESH_OPTIONS.includes(Number(saved?.refreshSec)))refreshSec=Number(saved.refreshSec)
 }catch{}
 try{
  const saved=JSON.parse(fs.readFileSync(plansFile(),'utf8'))
  if(saved&&typeof saved==='object'){
   for(const [id,p] of Object.entries(saved)){
    if(PLATFORM_MAP[id]&&PLATFORM_MAP[id].plans.includes(p)&&p!=='미확인')manualPlans[id]=p
   }
  }
 }catch{}
 // Migrate legacy claude-plan.json seamlessly if claude not already in ai-plans.json
 if(!manualPlans.claude){
  try{
   const leg=JSON.parse(fs.readFileSync(legacyClaudeFile(),'utf8'))
   if(PLATFORM_MAP.claude.plans.includes(leg?.plan)&&leg.plan!=='미확인')manualPlans.claude=leg.plan
  }catch{}
 }
 try{
  const saved=JSON.parse(fs.readFileSync(profilesFile(),'utf8'))
  if(saved&&typeof saved==='object'){
   codexSources[0].label=cleanLabel(saved.defaultLabel)
   if(Array.isArray(saved.profiles)){
    const seenIds=new Set()
    for(const p of saved.profiles){
     if(!p||typeof p.id!=='string'||!codexProvider.PROFILE_ID.test(p.id)||seenIds.has(p.id))continue
     seenIds.add(p.id)
     const dir=path.join(profilesRoot(),p.id)
     if(!fs.existsSync(dir))continue
     codexSources.push(codexProvider.makeSource({profileId:p.id,codexHome:dir,label:p.label,savedAccount:p.account}))
    }
   }
  }
 }catch{}
 try{
  const saved=JSON.parse(fs.readFileSync(agyCacheFile(),'utf8'))
  if(saved&&typeof saved==='object'&&saved.accounts&&typeof saved.accounts==='object'){
   const accounts={},order=[],labels={}
   const rawOrder=Array.isArray(saved.order)?saved.order:Object.keys(saved.accounts)
   for(const rawKey of [...rawOrder,...Object.keys(saved.accounts)]){
    const entry=saved.accounts[rawKey]
    const addr=email(entry?.account)
    if(!addr)continue
    const key=addr.toLowerCase()
    if(accounts[key])continue
    const cards=sanitizeCachedCards(entry.cards)
    if(!cards.length)continue
    accounts[key]={
     account:addr,
     plan:planName(entry.plan),
     time:Number.isFinite(entry.time)?entry.time:undefined,
     cards
    }
    order.push(key)
   }
   if(saved.labels&&typeof saved.labels==='object'){
    for(const [k,v] of Object.entries(saved.labels)){
     const key=k.toLowerCase()
     const clean=cleanLabel(v)
     if(accounts[key]&&clean)labels[key]=clean
    }
   }
   agyCache={accounts,order,labels}
  }
 }catch{}
}

function recordAgySnapshot({account,plan,cards,time=Date.now(),live=true}){
 const addr=email(account)
 const cleanCards=sanitizeCachedCards(cards)
 if(!cleanCards.length||cleanCards.some(c=>!c.limits.length))return false
 if(addr){
  const key=addr.toLowerCase()
  if(live)agyState.activeKey=key
  agyCache.accounts[key]={account:addr,plan:planName(plan),time,cards:cleanCards}
  if(!agyCache.order.includes(key))agyCache.order.push(key)
  if(planTier(plan)!=='free'){
   for(const c of cleanCards){
    if(c.limits[0])recordHistoryPoint('agy:'+key+':'+c.title,c.limits[0].left,time)
   }
  }
  saveAgyCache()
 }else if(live){
  agyState.fallbackCards=cleanCards.map(c=>({...c,plan:planName(plan),account:null}))
 }
 if(live){agyState.time=time;agyState.error=false;notifyChange()}
 return true
}

function refreshCodexSource(s,force=false){
 const wait=force?manualCooldownMs():refreshSec*1000
 if(s.busy||Date.now()-(s.start||0)<wait)return
 s.start=Date.now();s.busy=true
 codexProvider.readCodex(s.codexHome).then(cards=>{
  if(!cards.length||cards.some(c=>!c.limits.length))throw Error('empty')
  const discovered=email(cards[0]?.account)
  const changed=!s.isDefault&&discovered&&discovered!==s.savedAccount
  Object.assign(s,{cards,time:Date.now(),error:false,authRequired:false})
  if(discovered)s.savedAccount=discovered
  if(changed)saveCodexProfiles()
  if(planTier(cards[0]?.plan)!=='free'&&cards[0]?.limits?.[0]){
   recordHistoryPoint('codex:'+s.id,cards[0].limits[0].left,s.time)
  }
  notifyChange()
 }).catch(err=>{
  s.error=true
  s.authRequired=!!err?.authRequired
 }).finally(()=>{s.busy=false})
}
function refreshAgy(force=false){
 const wait=force?manualCooldownMs():refreshSec*1000
 if(agyState.busy||Date.now()-(agyState.start||0)<wait)return
 agyState.start=Date.now();agyState.busy=true
 agyProvider.readAgy().then(({account,plan,cards})=>{
  if(!cards.length||cards.some(c=>!c.limits.length))throw Error('empty')
  recordAgySnapshot({account,plan,cards,time:Date.now(),live:true})
 }).catch(()=>{agyState.error=true}).finally(()=>{agyState.busy=false})
}
function refreshCopilot(force=false){
 const wait=force?manualCooldownMs():refreshSec*1000
 if(copilotState.busy||Date.now()-(copilotState.start||0)<wait)return
 copilotState.start=Date.now();copilotState.busy=true
 copilotProvider.readCopilot().then(res=>{
  if(!res||res.installed===false){copilotState.installed=false;copilotState.error=false;return}
  copilotState.installed=true
  copilotState.data=res
  copilotState.time=Date.now()
  copilotState.error=false
  if(planTier(res.plan)!=='free'&&res.limits?.[0]){
   recordHistoryPoint('platform:copilot',res.limits[0].left,copilotState.time)
  }
  notifyChange()
 }).catch(()=>{copilotState.error=true}).finally(()=>{copilotState.busy=false})
}
function refreshLocalTools(force=false){
 if(!force&&Date.now()-localScan.start<60000)return
 localScan.start=Date.now()
 try{localScan.cursor=cursorProvider.readCursor()}catch{localScan.cursor={installed:false}}
 try{localScan.geminiCli=localTools.readGeminiCli()}catch{localScan.geminiCli={installed:false}}
 try{localScan.windsurf=localTools.readWindsurf()}catch{localScan.windsurf={installed:false}}
}
function refresh(force=false){
 for(const s of codexSources)refreshCodexSource(s,force)
 refreshAgy(force)
 refreshCopilot(force)
 refreshLocalTools(force)
}

function applyTierPolicy(card){
 const tier=planTier(card.plan)
 const isFree=tier==='free'
 return {
  ...card,
  planTier:tier,
  isFree,
  limits:isFree?[]:(card.limits||[])
 }
}

function buildCodexEntry(s,local){
 const rawAccount=s.cards[0]?.account||s.savedAccount||null
 const masked=accountLabel(rawAccount,local)
 const plan=s.cards[0]?.plan||null
 const tier=planTier(plan)
 return {
  id:s.id,
  profileId:local?s.profileId:undefined,
  label:s.label,
  account:masked,
  plan,
  planTier:tier,
  isFree:tier==='free',
  isDefault:s.isDefault,
  live:true,
  cached:false,
  authRequired:s.authRequired,
  time:s.time,
  error:s.error,
  busy:s.busy,
  cards:s.cards.map(c=>{
   const enriched=applyTierPolicy({
    ...c,
    icon:'chatapp',
    account:accountLabel(c.account||s.savedAccount,local),
    label:s.label,
    time:s.time,
    error:s.error,
    busy:s.busy,
    authRequired:s.authRequired,
    cached:false
   })
   const stats=!enriched.isFree&&enriched.limits[0]?analyzeHistory('codex:'+s.id,enriched.limits[0].left,enriched.limits[0].reset):{spark:[],burnPerHour:null,etaMs:null}
   return {...enriched,...stats}
  })
 }
}
function buildAgyEntries(local){
 const keys=agyCache.order.filter(k=>agyCache.accounts[k])
 if(!keys.length){
  return [{
   id:'agy:current',
   label:'',
   account:null,
   plan:null,
   planTier:'unknown',
   isFree:false,
   live:true,
   cached:false,
   time:agyState.time,
   error:agyState.error,
   busy:agyState.busy,
   cards:agyState.fallbackCards.map(c=>applyTierPolicy({
    ...c,
    icon:'agy',
    account:accountLabel(c.account,local),
    label:'',
    time:agyState.time,
    error:agyState.error,
    busy:agyState.busy,
    cached:false
   }))
  }]
 }
 return keys.map((key,idx)=>{
  const entry=agyCache.accounts[key]
  const isLive=agyState.activeKey===key
  const pendingFirst=agyState.activeKey===null
  const masked=accountLabel(entry.account,local)
  const label=agyCache.labels[key]||''
  const busy=isLive?agyState.busy:(pendingFirst&&idx===0&&agyState.busy)
  const error=isLive?agyState.error:(pendingFirst&&idx===0&&agyState.error)
  const cached=!isLive
  const tier=planTier(entry.plan)
  return {
   id:agyProvider.agyId(entry.account),
   label,
   account:masked,
   plan:entry.plan||null,
   planTier:tier,
   isFree:tier==='free',
   live:isLive,
   cached,
   time:entry.time,
   error,
   busy,
   cards:entry.cards.map(c=>{
    const enriched=applyTierPolicy({
     ...c,
     icon:c.title==='Gemini'?'gemini':'claude',
     account:masked,
     plan:entry.plan||null,
     label,
     time:entry.time,
     error,
     busy,
     cached
    })
    const stats=!enriched.isFree&&enriched.limits[0]?analyzeHistory('agy:'+key+':'+c.title,enriched.limits[0].left,enriched.limits[0].reset):{spark:[],burnPerHour:null,etaMs:null}
    return {...enriched,...stats}
   })
  }
 })
}
function buildClaudeCodeCard(local){
 const snap=claudeProvider.readClaudeCodeSnapshot(storeDir)
 if(!snap)return null
 const plan=planName(snap.plan)||manualPlans.claude||null
 return applyTierPolicy({
  ...snap,
  icon:'claude',
  account:accountLabel(snap.account,local),
  plan,
  error:false,
  busy:false,
  cached:false
 })
}
function buildPlatforms(local){
 const ccSnap=claudeProvider.readClaudeCodeSnapshot(storeDir)
 return PLATFORM_CATALOG.map(meta=>{
  const manual=manualPlans[meta.id]||null
  let detectedPlan=null,account=null,limits=[],time=undefined,installed=false,autoDetected=false,busy=false,error=false,title=meta.title
  if(meta.id==='claude'&&ccSnap){
   title='Claude Code'
   installed=true;autoDetected=true
   detectedPlan=planName(ccSnap.plan)
   account=ccSnap.account
   limits=ccSnap.limits||[]
   time=ccSnap.time
  }else if(meta.id==='copilot'&&copilotState.installed){
   installed=true;busy=copilotState.busy;error=copilotState.error;time=copilotState.time
   if(copilotState.data){
    autoDetected=true
    detectedPlan=copilotState.data.plan
    account=copilotState.data.account
    limits=copilotState.data.limits||[]
   }
  }else if(meta.id==='cursor'&&localScan.cursor?.installed){
   installed=true
   if(localScan.cursor.plan||localScan.cursor.account){
    autoDetected=true
    detectedPlan=localScan.cursor.plan
    account=localScan.cursor.account
   }
  }else if(meta.id==='gemini-cli'&&localScan.geminiCli?.installed){
   installed=true
   if(localScan.geminiCli.plan){autoDetected=true;detectedPlan=localScan.geminiCli.plan}
  }else if(meta.id==='windsurf'&&localScan.windsurf?.installed){
   installed=true
  }
  const effectivePlan=detectedPlan||manual||null
  const card=applyTierPolicy({
   id:meta.id,
   platformId:meta.id,
   title,
   sub:meta.sub,
   icon:meta.icon,
   account:accountLabel(account,local),
   plan:effectivePlan,
   detectedPlan,
   manualPlan:manual||'미확인',
   plans:local?meta.plans:undefined,
   installed,
   autoDetected,
   hasLiveQuota:limits.length>0,
   quotaHint:meta.quotaHint,
   time,
   error,
   busy,
   cached:false,
   limits
  })
  if(!card.isFree&&card.limits[0]&&meta.id==='claude'){
   recordHistoryPoint('platform:claude',card.limits[0].left,time||Date.now())
  }
  const stats=!card.isFree&&card.limits[0]?analyzeHistory('platform:'+meta.id,card.limits[0].left,card.limits[0].reset):{spark:[],burnPerHour:null,etaMs:null}
  return {...card,...stats}
 })
}
function accountGroups(local=false){
 const cc=buildClaudeCodeCard(local)
 return {
  codex:codexSources.map(s=>buildCodexEntry(s,local)),
  agy:buildAgyEntries(local),
  claudeCode:cc,
  platforms:buildPlatforms(local)
 }
}
function cards(local=false){
 const groups=accountGroups(local)
 const codexCards=groups.codex[0]?.cards||[]
 const activeAgy=groups.agy.find(a=>a.live)||groups.agy[0]
 return [...codexCards,...(activeAgy?.cards||[]),...(groups.claudeCode?[groups.claudeCode]:[])]
}

// Codex isolated login management (PC local only)
let loginProc=null,loginTimer=null,loginCanceled=false,loginTempDir=null
let loginState={active:false,status:'idle',message:'',url:null,addedId:null}

function startCodexLogin({label='',profileId=null}={}){
 if(!storeDir)throw Error('Storage not initialized')
 if(loginProc)throw Object.assign(Error('이미 로그인을 진행 중입니다'),{status:409})
 const resolved=codexProvider.resolveCodexCommand()
 if(!resolved)throw Object.assign(Error('Codex CLI를 찾을 수 없습니다'),{status:500})
 let targetSource=null,dir=null,newId=null
 if(profileId){
  const rawId=typeof profileId==='string'&&profileId.startsWith('codex:')?profileId.slice(6):profileId
  targetSource=codexSources.find(s=>!s.isDefault&&s.profileId===rawId)
  if(!targetSource)throw Object.assign(Error('계정을 찾을 수 없습니다'),{status:404})
  dir=targetSource.codexHome
  codexProvider.ensureIsolatedConfig(dir)
 }else{
  newId=codexProvider.randomProfileId()
  dir=path.join(profilesRoot(),newId)
  codexProvider.ensureIsolatedConfig(dir)
  loginTempDir=dir
 }
 loginCanceled=false
 loginState={
  active:true,
  status:'running',
  message:targetSource?'브라우저에서 다시 로그인을 완료하세요.':'브라우저에서 추가할 GPT/Codex 계정으로 로그인하세요. 기존 계정으로 자동 로그인되면 링크를 복사해 시크릿 창에서 열어 주세요.',
  url:null,
  addedId:null
 }
 const child=spawn(resolved.cmd,[...resolved.prefix,'login'],{
  env:{...process.env,CODEX_HOME:dir},
  windowsHide:true,
  stdio:['ignore','pipe','pipe']
 })
 loginProc=child
 const onOutput=chunk=>{
  const u=codexProvider.extractUrl(String(chunk))
  if(u&&!loginState.url)loginState={...loginState,url:u}
 }
 child.stdout?.on('data',onOutput)
 child.stderr?.on('data',onOutput)
 loginTimer=setTimeout(()=>{
  if(loginProc!==child)return
  loginCanceled=true
  try{child.kill()}catch{}
  if(loginTempDir){fs.rmSync(loginTempDir,{recursive:true,force:true});loginTempDir=null}
  loginProc=null;loginTimer=null
  loginState={active:false,status:'error',message:'로그인 시간이 초과되었습니다. 다시 시도하세요.',url:null,addedId:null}
 },180000)
 child.on('error',()=>{
  if(loginProc!==child)return
  clearTimeout(loginTimer);loginTimer=null;loginProc=null
  if(loginTempDir){fs.rmSync(loginTempDir,{recursive:true,force:true});loginTempDir=null}
  loginState={active:false,status:'error',message:'Codex 로그인을 시작하지 못했습니다.',url:null,addedId:null}
 })
 child.on('exit',async code=>{
  if(loginProc!==child)return
  clearTimeout(loginTimer);loginTimer=null;loginProc=null
  const tempDir=loginTempDir;loginTempDir=null
  if(loginCanceled)return
  if(code!==0){
   if(tempDir)fs.rmSync(tempDir,{recursive:true,force:true})
   loginState={active:false,status:'error',message:'로그인이 완료되지 않았습니다.',url:null,addedId:null}
   return
  }
  loginState={...loginState,active:true,status:'verifying',message:'로그인한 계정의 사용량을 확인하는 중…'}
  try{
   const fetched=await codexProvider.readCodex(dir)
   if(!fetched.length||fetched.some(c=>!c.limits.length))throw Error('empty')
   const addr=email(fetched[0]?.account)
   const norm=addr?.toLowerCase()
   const defaultAddr=(codexSources[0]?.cards[0]?.account||codexSources[0]?.savedAccount||'').toLowerCase()
   if(!targetSource){
    if(norm&&defaultAddr&&norm===defaultAddr){
     fs.rmSync(dir,{recursive:true,force:true})
     loginState={active:false,status:'error',message:'PC 기본 Codex 계정('+addr+')과 같은 계정입니다. 시크릿 창이나 다른 브라우저 프로필로 두 번째 계정에 로그인해 주세요.',url:null,addedId:null}
     return
    }
    const duplicate=norm?codexSources.find(s=>!s.isDefault&&(s.cards[0]?.account||s.savedAccount||'').toLowerCase()===norm):null
    if(duplicate){
     codexProvider.copyProfileAuth(dir,duplicate.codexHome)
     fs.rmSync(dir,{recursive:true,force:true})
     if(cleanLabel(label))duplicate.label=cleanLabel(label)
     Object.assign(duplicate,{cards:fetched,savedAccount:addr,time:Date.now(),start:Date.now(),error:false,authRequired:false,busy:false})
     saveCodexProfiles()
     loginState={active:false,status:'done',message:'이미 등록된 추가 계정('+addr+')의 로그인을 갱신했습니다.',url:null,addedId:duplicate.id}
     return
    }
    const added=codexProvider.makeSource({profileId:newId,codexHome:dir,label,savedAccount:addr})
    Object.assign(added,{cards:fetched,time:Date.now(),start:Date.now(),error:false,authRequired:false,busy:false})
    codexSources.push(added)
    saveCodexProfiles()
    loginState={active:false,status:'done',message:'Codex 계정('+(addr||newId)+')을 등록했습니다.',url:null,addedId:added.id}
   }else{
    if(cleanLabel(label))targetSource.label=cleanLabel(label)
    Object.assign(targetSource,{cards:fetched,savedAccount:addr||targetSource.savedAccount,time:Date.now(),start:Date.now(),error:false,authRequired:false,busy:false})
    saveCodexProfiles()
    loginState={active:false,status:'done',message:'계정('+(addr||targetSource.profileId)+') 로그인을 갱신했습니다.',url:null,addedId:targetSource.id}
   }
  }catch{
   if(tempDir)fs.rmSync(tempDir,{recursive:true,force:true})
   loginState={active:false,status:'error',message:'로그인 후 계정 한도를 확인하지 못했습니다. 다시 시도하세요.',url:null,addedId:null}
  }
 })
 return {...loginState}
}
function cancelCodexLogin(){
 if(loginProc){
  loginCanceled=true
  clearTimeout(loginTimer);loginTimer=null
  try{loginProc.kill()}catch{}
  loginProc=null
  if(loginTempDir){fs.rmSync(loginTempDir,{recursive:true,force:true});loginTempDir=null}
 }
 loginState={active:false,status:'idle',message:'로그인을 취소했습니다.',url:null,addedId:null}
 return {...loginState}
}
function removeCodexProfile(id){
 const index=codexSources.findIndex(s=>!s.isDefault&&s.id===id)
 if(index<0)return false
 const [removed]=codexSources.splice(index,1)
 if(removed.codexHome)fs.rmSync(removed.codexHome,{recursive:true,force:true})
 saveCodexProfiles()
 return true
}
function removeAgyAccount(id){
 const key=agyCache.order.find(k=>agyCache.accounts[k]&&agyProvider.agyId(agyCache.accounts[k].account)===id)
 if(!key)return false
 delete agyCache.accounts[key]
 delete agyCache.labels[key]
 agyCache.order=agyCache.order.filter(k=>k!==key)
 if(agyState.activeKey===key)agyState.activeKey=null
 saveAgyCache()
 return true
}
function setAccountLabel(service,id,label){
 const cleaned=cleanLabel(label)
 if(service==='codex'){
  const src=codexSources.find(s=>s.id===id)
  if(!src)return false
  src.label=cleaned
  saveCodexProfiles()
  return true
 }
 if(service==='agy'){
  const key=agyCache.order.find(k=>agyCache.accounts[k]&&agyProvider.agyId(agyCache.accounts[k].account)===id)
  if(!key)return false
  if(cleaned)agyCache.labels[key]=cleaned
  else delete agyCache.labels[key]
  saveAgyCache()
  return true
 }
 return false
}

module.exports={
 init,
 parseAgy:agyProvider.parseAgy,
 parseCodex:codexProvider.parseCodex,
 parseClaudeCode:claudeProvider.parseClaudeCode,
 parseCopilot:copilotProvider.parseCopilot,
 parseCursorRows:cursorProvider.parseCursorRows,
 resolveCodexCommand:codexProvider.resolveCodexCommand,
 refresh,
 accountLabel,
 agyAccount:agyProvider.agyAccount,
 agyId:agyProvider.agyId,
 planName,
 planTier,
 PLATFORM_CATALOG,
 setPlatformPlan,
 getPlatformPlans,
 cards,
 accountGroups,
 recordAgySnapshot,
 startCodexLogin,
 cancelCodexLogin,
 removeCodexProfile,
 removeAgyAccount,
 setAccountLabel,
 refreshOptions:REFRESH_OPTIONS,
 getRefreshInterval,
 setRefreshInterval,
 recordHistoryPoint,
 analyzeHistory,
 onUpdate,
 codexLoginState:()=>({...loginState})
}
