const {execFile}=require('node:child_process')
const path=require('node:path')
const crypto=require('node:crypto')
const {promisify}=require('node:util')

const opt={windowsHide:true,timeout:25000}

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
function agyAccount(status){
 return email(status.match(/Signed in as\s+(\S+)/i)?.[1])
}
function agyId(address){
 return 'agy:'+crypto.createHash('sha256').update(address.trim().toLowerCase()).digest('hex').slice(0,12)
}

function readTier(account){
 // The normal agy usage output contains no tier. Only accept a status line for the same login.
 const hash=crypto.createHash('sha256').update(account.trim().toLowerCase()).digest('hex')
 return new Promise(resolve=>{
  const command='"%DECK_NODE%" "%DECK_TIER_SCRIPT%"'
  const settings=JSON.stringify({statusLine:{enabled:true,type:'command',command}})
  let child,buf='',finished=false
  const timer=setTimeout(()=>end(null),14000)
  function end(plan){
   if(finished)return
   finished=true;clearTimeout(timer)
   try{child?.kill()}catch{}
   resolve(plan)
  }
  try{
   const rootDir=path.resolve(__dirname,'..')
   child=require('node-pty').spawn('agy.exe',['--settings',settings],{
    cwd:rootDir,cols:200,rows:30,
    env:{...process.env,DECK_NODE:process.execPath,DECK_TIER_SCRIPT:path.join(rootDir,'agy-tier.js')}
   })
   child.onExit(()=>end(null))
   child.onData(chunk=>{
    buf=(buf+chunk).slice(-4096)
    const m=buf.match(/DECK_([a-f0-9]{64})_([\w-]+)\./)
    if(m)end(m[1]===hash?planName(Buffer.from(m[2],'base64url').toString()):null)
   })
  }catch{end(null)}
 })
}

const tierCache=new Map()
function agyTier(account){
 const key=account.trim().toLowerCase()
 const cached=tierCache.get(key)
 if(cached&&Date.now()<cached.expires)return cached.result
 const item={account:key,expires:Date.now()+300000}
 item.result=readTier(account).then(plan=>{
  if(plan)item.expires=Date.now()+6*3600000
  return plan
 })
 tierCache.set(key,item)
 return item.result
}

function parseAgy(groups){
 return groups.map(g=>({
  title:g.name.replace(/ models$/i,'').replace(' and ',' + '),
  sub:'Antigravity',
  limits:g.buckets.filter(x=>Number.isFinite(x.remaining_fraction)).map(x=>({
   label:({weekly:'주간','5h':'5시간'})[x.window]||x.window,
   left:x.remaining_fraction*100,
   reset:Date.parse(x.reset_time)||null
  })).sort((a,b)=>Number(a.label==='주간')-Number(b.label==='주간'))
 }))
}

async function readAgy(){
 const status=async()=>promisify(execFile)('agy.exe',['login','--status'],{...opt,timeout:5000})
  .then(({stdout,stderr})=>agyAccount(stdout+'\n'+stderr)).catch(()=>null)
 const account=await status()
 const tier=account?agyTier(account):null
 const {stdout}=await promisify(execFile)('agy.exe',['usage','--json'],opt)
 const current=await status()
 if(account&&current&&account!==current)throw Error('Account switched during usage lookup')
 const plan=account===current?await tier:null
 return {
  account:account===current?account:null,
  plan,
  cards:parseAgy(JSON.parse(stdout).command.data.groups)
 }
}

module.exports={agyAccount,agyId,parseAgy,readAgy}
