const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')

const MAX_DEVICES=6

function protect(mode,data){
 const input=data.toString('base64')
 const output=execFileSync(path.join(__dirname,'DeckAction.exe'),[mode],{
  input,encoding:'ascii',windowsHide:true,timeout:5000
 })
 return Buffer.from(output,'base64')
}
function normalizeRecord(raw){
 if(!raw||typeof raw!=='object'||!raw.ip||!raw.tls)return null
 let devices=[]
 if(Array.isArray(raw.devices)){
  devices=raw.devices
   .filter(d=>d&&typeof d.id==='string'&&typeof d.hash==='string'&&/^[a-f0-9]{64}$/.test(d.hash))
   .slice(0,MAX_DEVICES)
   .map(d=>({
    id:d.id,
    name:typeof d.name==='string'&&d.name.trim()?d.name.trim().slice(0,24):'모바일 기기',
    hash:d.hash,
    createdAt:Number.isFinite(d.createdAt)?d.createdAt:Date.now(),
    allowControl:d.allowControl!==false
   }))
 }else if(typeof raw.hash==='string'&&/^[a-f0-9]{64}$/.test(raw.hash)){
  devices=[{id:'dev_primary',name:'등록된 폰',hash:raw.hash,createdAt:Date.now(),allowControl:true}]
 }
 if(!devices.length)return null
 return {ip:raw.ip,tls:raw.tls,until:raw.until,devices}
}
function store(home){
 const file=path.join(home,'phone.dat')
 return {
  save(record){
   const clean=normalizeRecord(record)
   if(!clean){fs.rmSync(file,{force:true});return}
   const bytes=protect('protect',Buffer.from(JSON.stringify(clean)))
   fs.writeFileSync(file+'.tmp',bytes)
   fs.renameSync(file+'.tmp',file)
  },
  load(){
   if(!fs.existsSync(file))return null
   return normalizeRecord(JSON.parse(protect('unprotect',fs.readFileSync(file)).toString()))
  },
  clear(){fs.rmSync(file,{force:true})}
 }
}
function digest(token){
 return crypto.createHash('sha256').update(token).digest('hex')
}
function safeHashEqual(a,b){
 if(typeof a!=='string'||typeof b!=='string'||a.length!==64||b.length!==64)return false
 return crypto.timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
}
function accepts(target,cookies=''){
 const token=cookies.match(/(?:^|;\s*)__Host-deck=([a-f0-9]{48})(?:;|$)/)?.[1]
 if(!token)return Array.isArray(target)?null:false
 const h=digest(token)
 if(Array.isArray(target)){
  let matched=null
  for(const d of target){
   if(d&&safeHashEqual(d.hash,h))matched=d
  }
  return matched
 }
 return !!(target&&safeHashEqual(target,h))
}
module.exports={store,digest,accepts,normalizeRecord,MAX_DEVICES}
