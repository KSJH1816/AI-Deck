const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')

function protect(mode,data){
 const input=data.toString('base64')
 const output=execFileSync(path.join(__dirname,'DeckAction.exe'),[mode],{
  input,encoding:'ascii',windowsHide:true,timeout:5000
 })
 return Buffer.from(output,'base64')
}
function store(home){
 const file=path.join(home,'phone.dat')
 return {
  save(record){
   const bytes=protect('protect',Buffer.from(JSON.stringify(record)))
   fs.writeFileSync(file+'.tmp',bytes)
   fs.renameSync(file+'.tmp',file)
  },
  load(){
   if(!fs.existsSync(file))return null
   return JSON.parse(protect('unprotect',fs.readFileSync(file)).toString())
  },
  clear(){fs.rmSync(file,{force:true})}
 }
}
function digest(token){
 return crypto.createHash('sha256').update(token).digest('hex')
}
function accepts(hash,cookies=''){
 const token=cookies.match(/(?:^|;\s*)__Host-deck=([a-f0-9]{48})(?:;|$)/)?.[1]
 return !!(hash&&token&&crypto.timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(digest(token),'hex')))
}
module.exports={store,digest,accepts}
