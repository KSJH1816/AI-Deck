const {spawn,execFileSync}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {createInterface}=require('node:readline')

const opt={windowsHide:true,timeout:25000}
const PROFILE_ID=/^[a-z0-9_-]{4,32}$/

function planName(value){
 if(typeof value!=='string')return null
 const plan=value.trim().replace(/[_-]+/g,' ')
 if(!plan||/^(unknown|none|null|undefined)$/i.test(plan)||plan.length>64)return null
 if(/^(free|free tier|google ai free|free plan)$/i.test(plan))return '무료 계정'
 return plan.replace(/\b[a-z]/g,c=>c.toUpperCase())
}
function email(value){
 return typeof value==='string'&&/^[^\s@<>]+@[^\s@<>]+$/.test(value)?value:null
}
function cleanLabel(value){
 return typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,24):''
}

let cachedCli=null
function resolveCodexCommand(){
 if(cachedCli&&fs.existsSync(cachedCli.cmd))return cachedCli
 const envPath=process.env.CODEX_CLI_PATH
 if(envPath&&fs.existsSync(envPath)){
  cachedCli=envPath.endsWith('.js')?{cmd:process.execPath,prefix:[envPath]}:{cmd:envPath,prefix:[]}
  return cachedCli
 }
 const npmJs=path.join(process.env.APPDATA||'','npm/node_modules/@openai/codex/bin/codex.js')
 if(fs.existsSync(npmJs)){
  cachedCli={cmd:process.execPath,prefix:[npmJs]}
  return cachedCli
 }
 try{
  const out=execFileSync('where.exe',['codex'],{encoding:'utf8',windowsHide:true,timeout:3000})
  const hits=out.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const exe=hits.find(h=>/\.(exe|com)$/i.test(h))
  if(exe){cachedCli={cmd:exe,prefix:[]};return cachedCli}
  const cmdHit=hits.find(h=>/\.(cmd|bat)$/i.test(h))
  if(cmdHit){
   const dir=path.dirname(cmdHit)
   const siblingJs=path.join(dir,'node_modules/@openai/codex/bin/codex.js')
   if(fs.existsSync(siblingJs)){cachedCli={cmd:process.execPath,prefix:[siblingJs]};return cachedCli}
   cachedCli={cmd:process.env.ComSpec||'cmd.exe',prefix:['/d','/s','/c',cmdHit]}
   return cachedCli
  }
 }catch{}
 return null
}

function parseCodex(q){
 return [{title:'Codex',sub:'OpenAI',limits:[q.primary,q.secondary].filter(x=>Number.isFinite(x?.usedPercent)).map(x=>({
  label:x.windowDurationMins===10080?'주간':x.windowDurationMins%60?x.windowDurationMins+'분':x.windowDurationMins/60+'시간',
  left:100-x.usedPercent,reset:x.resetsAt*1000||null
 }))}]
}

function readCodex(codexHome=null){
 return new Promise((resolve,reject)=>{
  const resolved=resolveCodexCommand()
  if(!resolved)return reject(Error('Codex CLI not found'))
  const env=codexHome?{...process.env,CODEX_HOME:codexHome}:process.env
  const p=spawn(resolved.cmd,[...resolved.prefix,'app-server'],{...opt,env,stdio:['pipe','pipe','ignore']})
  let settled=false
  const done=(err,val)=>{
   if(settled)return
   settled=true
   clearTimeout(timer)
   try{p.stdin.end()}catch{}
   if(err){try{p.kill()}catch{};reject(err)}else resolve(val)
  }
  const timer=setTimeout(()=>done(Error('Codex timeout')),25000)
  p.on('error',err=>done(err)).on('exit',()=>done(Error('CLI closed')))
  p.stdin.on('error',err=>done(err))
  const send=(method,id,params)=>p.stdin.write(JSON.stringify({method,id,params})+'\n')
  let account=null,plan=null
  createInterface({input:p.stdout}).on('line',line=>{
   try{
    const {id,error,result}=JSON.parse(line)
    if(id===3){
     if(error||!result?.account){
      const e=Error('Auth required')
      e.authRequired=true
      return done(e)
     }
     account=email(result?.account?.email)
     plan=planName(result?.account?.planType)
     send('account/rateLimits/read',2)
     return
    }
    if(error)throw Error('API')
    if(id===1){send('initialized');send('account/read',3,{refreshToken:false})}
    if(id===2){done(null,parseCodex(result.rateLimits).map(c=>({...c,account,plan:planName(result.rateLimits.planType)||plan})))}
   }catch(e){done(e)}
  })
  send('initialize',1,{clientInfo:{name:'ai_deck',version:'0.2.0'}})
 })
}

function makeSource({profileId=null,codexHome=null,label='',savedAccount=null}={}){
 const isDefault=!profileId
 return {
  id:isDefault?'codex:default':'codex:'+profileId,
  profileId,
  codexHome,
  isDefault,
  label:cleanLabel(label),
  savedAccount:email(savedAccount),
  cards:[{title:'Codex',sub:'OpenAI',limits:[],account:email(savedAccount)}],
  time:undefined,
  start:0,
  error:false,
  authRequired:false,
  busy:false
 }
}

function extractUrl(text){
 const clean=text.replace(/\x1b\[[0-9;]*[a-zA-Z]/g,'')
 const m=clean.match(/https:\/\/[^\s"'<>]+/)
 return m?m[0]:null
}
function ensureIsolatedConfig(dir){
 fs.mkdirSync(dir,{recursive:true})
 const cfg=path.join(dir,'config.toml')
 if(!fs.existsSync(cfg))fs.writeFileSync(cfg,'cli_auth_credentials_store = "file"\n')
}
function copyProfileAuth(fromDir,toDir){
 ensureIsolatedConfig(toDir)
 for(const name of ['auth.json','config.toml']){
  const src=path.join(fromDir,name)
  if(fs.existsSync(src))fs.copyFileSync(src,path.join(toDir,name))
 }
}

module.exports={
 PROFILE_ID,
 resolveCodexCommand,
 parseCodex,
 readCodex,
 makeSource,
 extractUrl,
 ensureIsolatedConfig,
 copyProfileAuth,
 randomProfileId:()=>'p_'+crypto.randomBytes(6).toString('hex')
}
