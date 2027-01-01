const http=require('node:http'),https=require('node:https'),os=require('node:os'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {execFile,execFileSync}=require('node:child_process'),qr=require('qrcode'),usage=require('./usage'),sysmon=require('./sysmon')
const {BRAND_SVGS,brandForUrl,customTileSvg,emojiTileSvg}=require('./brand-icons')
const testMode=process.env.AI_DECK_TEST_HOME
const port=testMode?43832:43820,addr='127.0.0.1:'+port
const home=testMode||path.join(process.env.LOCALAPPDATA,'AI-Deck')
fs.mkdirSync(home,{recursive:true})
usage.init(home)
const config=path.join(home,'keys.json')
const claudeFile=path.join(home,'claude-plan.json')
const claudePlans=['미확인','무료 계정','Pro','Max 5x','Max 20x','Team','Enterprise','Ultra']
let claudePlan='미확인'
try{
 const saved=JSON.parse(fs.readFileSync(claudeFile))
 if(claudePlans.includes(saved.plan))claudePlan=saved.plan
}catch{}
const {store,digest,accepts}=require('./pairing')
const registration=store(home)
const {actions,names:defaultNames,valid,restoreDeck,defaults,CUSTOM_ICONS,KEY_COLORS,mergeActions,validateCustomShortcut,loadCustomShortcuts}=require('./shortcuts')
const customFile=path.join(home,'custom-shortcuts.json')
let customShortcuts=loadCustomShortcuts(customFile)
const customMap=()=>Object.fromEntries(customShortcuts.map(c=>[c.id,c]))
let deck={names:defaultNames.slice(),pages:defaults.slice()}
try{deck=restoreDeck(JSON.parse(fs.readFileSync(config)),customMap())}catch{}
function saveDeck(){fs.writeFileSync(config,JSON.stringify({names:deck.names,pages:deck.pages}))}
function saveCustom(){fs.writeFileSync(customFile,JSON.stringify(customShortcuts,null,2))}
const PNG_MAGIC=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])
function saveCustomIconPng(id,dataUrl){
 if(typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/png;base64,'))return {error:'PNG 이미지만 업로드할 수 있습니다'}
 const buf=Buffer.from(dataUrl.slice(22),'base64')
 if(buf.length<24||buf.length>100000||!buf.subarray(0,8).equals(PNG_MAGIC))return {error:'올바른 PNG 이미지(100KB 이하)가 아닙니다'}
 fs.mkdirSync(iconCacheDir,{recursive:true})
 fs.writeFileSync(path.join(iconCacheDir,id+'.png'),buf)
 iconMem.delete(id)
 return {ok:true}
}
let mobile,remote,ticket,expires,session,tls,active=false,last=0
let pending,opening=false,restoreError=false,lastPhone=0
const seen=new Map()
function rememberRequest(id){
 const now=Date.now()
 if(seen.size>400){
  for(const [k,t] of seen){if(now-t>600000||seen.size>500)seen.delete(k)}
 }
 if(seen.has(id))return false
 seen.set(id,now)
 return true
}
const random=()=>crypto.randomBytes(24).toString('hex')
const ips=()=>testMode?['127.0.0.1']:Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address)
async function listenPhone(ip,credentials){
 const server=https.createServer(credentials,handle(false))
 await new Promise((resolve,reject)=>server.once('error',reject).listen(port+1,ip,resolve))
 mobile=server;remote=ip+':'+(port+1);tls=credentials
}
async function resume(){
 if(!pending||opening||!ips().includes(pending.ip))return
 opening=true
 try{
  await listenPhone(pending.ip,pending.tls)
  session=pending.hash;pending=null;restoreError=false
 }catch{restoreError=true}
 finally{opening=false}
}
function restorePhone(){
 try{
  pending=registration.load()
  if(!pending)return
  if(pending.until<=Date.now()){registration.clear();pending=null;return}
  resume()
 }catch{restoreError=true}
}
setInterval(resume,5000).unref()
async function enable(ip){
 if(!ips().includes(ip))throw Error()
 if(remote!==ip+':'+(port+1)){
  const {private:key,cert}=await require('selfsigned').generate([{name:'commonName',value:'AI Deck'}],{keySize:2048,algorithm:'sha256',extensions:[{name:'subjectAltName',altNames:[{type:7,ip}]}]})
  disconnect()
  await listenPhone(ip,{key,cert})
 }
 ticket=random();expires=Date.now()+120000
 return {qr:await qr.toDataURL('https://'+remote+'/#'+ticket,{width:300,margin:2}),remote,expires}
}
function disconnect(){
 registration.clear()
 ticket=session=remote=pending=tls=null
 restoreError=false;lastPhone=0
 mobile?.close();mobile?.closeAllConnections();mobile=null
}
const helper=path.join(__dirname,'DeckAction.exe')
const iconCacheDir=path.join(home,'icons')
const NATIVE_ICON_KEYS=new Set([
 'code','cursorapp','visualstudio','jetbrains','androidstudio','docker','figma','postman','obs','blender','unreal','spotify','ghdesktop',
 'chrome','edge','whale','brave','steam','battlenet','riot','telegram','obsidian','word','excel','ppt','hwp','photoshop','premiere',
 'kakao','agy','discord','unity','chatapp','tasks'
])
const iconMem=new Map()
function resolveAppIcon(key){
 if(iconMem.has(key))return iconMem.get(key)
 const custom=customMap()[key]
 if(!Object.hasOwn(actions,key)&&!Object.hasOwn(BRAND_SVGS,key)&&!custom)return null
 fs.mkdirSync(iconCacheDir,{recursive:true})
 const pngPath=path.join(iconCacheDir,key+'.png')
 if(NATIVE_ICON_KEYS.has(key)){
  if(!fs.existsSync(pngPath)){
   try{execFileSync(helper,['extract-icon',key,pngPath],{windowsHide:true,timeout:2500})}catch{}
  }
  if(fs.existsSync(pngPath)){
   const hit={type:'image/png',data:fs.readFileSync(pngPath)}
   iconMem.set(key,hit);return hit
  }
 }
 if(custom){
  if(custom.hasCustomImage&&fs.existsSync(pngPath)){
   const hit={type:'image/png',data:fs.readFileSync(pngPath)}
   iconMem.set(key,hit);return hit
  }
  if(custom.emoji){
   const hit={type:'image/svg+xml',data:Buffer.from(emojiTileSvg(custom.emoji,custom.color))}
   iconMem.set(key,hit);return hit
  }
  if(custom.kind==='path'&&/\.(exe|lnk)$/i.test(custom.target)){
   if(!fs.existsSync(pngPath)){
    try{execFileSync(helper,['extract-file-icon',custom.target,pngPath],{windowsHide:true,timeout:2500})}catch{}
   }
   if(fs.existsSync(pngPath)){
    const hit={type:'image/png',data:fs.readFileSync(pngPath)}
    iconMem.set(key,hit);return hit
   }
  }
  if(custom.kind==='path'&&!custom.color){
   const hit={type:'image/svg+xml',data:Buffer.from(BRAND_SVGS.folder)}
   iconMem.set(key,hit);return hit
  }
  if(custom.kind==='url'&&!custom.color){
   const urlBrand=brandForUrl(custom.target)
   if(urlBrand){
    const hit={type:'image/svg+xml',data:Buffer.from(urlBrand)}
    iconMem.set(key,hit);return hit
   }
  }
  try{
   const rawSvg=fs.readFileSync(path.join(__dirname,'node_modules/lucide-static/icons',custom.icon+'.svg'),'utf8')
   const hit={type:'image/svg+xml',data:Buffer.from(customTileSvg(custom.icon,rawSvg,custom.color))}
   iconMem.set(key,hit);return hit
  }catch{}
 }
 const brand=BRAND_SVGS[key]
 if(brand){
  const hit={type:'image/svg+xml',data:Buffer.from(brand)}
  iconMem.set(key,hit);return hit
 }
 return null
}
function runSingleAction(key){
 return new Promise(resolve=>{
  const custom=customMap()[key]
  if(custom&&custom.kind==='text'){
   const child=execFile(helper,['paste-text',custom.autoPaste!==false?'paste':'copy'],{windowsHide:true,timeout:6000},err=>resolve(!err))
   try{child.stdin.end(Buffer.from(custom.target,'utf8').toString('base64'))}catch{}
   return
  }
  const args=custom
   ?(custom.kind==='url'?['custom-url',custom.target]:custom.kind==='path'?['custom-path',custom.target]:custom.kind==='hotkey'?['hotkey',custom.target]:null)
   :(Object.hasOwn(actions,key)?[key]:null)
  if(!args)return resolve(false)
  execFile(helper,args,{windowsHide:true,timeout:9000},err=>resolve(!err))
 })
}
let mic=null,micRead=0,micVersion=0,micChanging=false
function pollMic(){
 if(micChanging||Date.now()-micRead<2000)return
 micRead=Date.now()
 const version=++micVersion
 execFile(helper,['mic-status'],{windowsHide:true,timeout:1800},(err,value)=>{
  if(version===micVersion)mic=err?null:value.trim()
 })
}
function handle(local){return async(req,res)=>{
 const host=local?addr:remote
 const origin=(local?'http':'https')+'://'+host
 const send=(data,status=200,type='application/json')=>{
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"})
  res.end(type==='application/json'?JSON.stringify(data):data)
 }
 const deny=()=>send({},403)
 try{
  const u=req.url
  if(!host||req.headers.host!==host)return deny()
  const pathOnly=u.split('?')[0]
  if(req.method==='GET'){
   const type={'/':'text/html; charset=utf-8','/ui.css':'text/css','/ui.js':'text/javascript','/manifest.json':'application/manifest+json','/icon.svg':'image/svg+xml'}[pathOnly]
   if(typeof type==='string')return send(fs.readFileSync(path.join(__dirname,pathOnly==='/'?'index.html':pathOnly)),200,type)
   const appIconMatch=pathOnly.match(/^\/app-icon\/([a-z0-9_]+)$/)
   if(appIconMatch){
    if(!local&&!accepts(session,req.headers.cookie))return deny()
    const hit=resolveAppIcon(appIconMatch[1])
    if(!hit)return send({},404)
    res.writeHead(200,{'Content-Type':hit.type,'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"})
    return res.end(hit.data)
   }
   if(/^\/[a-z0-9-]+\.svg$/.test(pathOnly))return send(fs.readFileSync(path.join(__dirname,'node_modules/lucide-static/icons',pathOnly)),200,'image/svg+xml')
   return send({},404)
  }
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return deny()
  const maxBody=local&&(pathOnly==='/shortcuts/custom/add'||pathOnly==='/shortcuts/custom/update')?160000:2048
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>maxBody)return deny()}
  const b=JSON.parse(raw)
  if(!local){
   if(u==='/pair'&&ticket&&b.ticket===ticket&&Date.now()<expires){
    const token=random(),hash=digest(token)
    const until=Date.parse(new crypto.X509Certificate(tls.cert).validTo)
    registration.save({ip:mobile.address().address,tls,hash,until})
    ticket=null;session=hash;lastPhone=Date.now()
    res.setHeader('Set-Cookie','__Host-deck='+token+'; Max-Age='+Math.floor((until-Date.now())/1000)+'; Secure; HttpOnly; SameSite=Strict; Path=/')
    return send({ok:true})
   }
   if(!accepts(session,req.headers.cookie))return deny()
   lastPhone=Date.now()
  }
  if(local&&u==='/qr'){
   if(opening)return send({},409)
   opening=true
   try{return send(await enable(b.ip))}finally{opening=false}
  }
  if(local&&u==='/stop'){
   if(opening)return send({},409)
   disconnect();return send({})
  }
  if(local&&u==='/claude-plan'&&claudePlans.includes(b.plan)){
   fs.writeFileSync(claudeFile,JSON.stringify({plan:b.plan}))
   claudePlan=b.plan
   usage.setPlatformPlan('claude',b.plan==='Ultra'?'Enterprise':b.plan)
   return send({ok:true})
  }
  if(local&&u==='/ai-plan'&&typeof b.id==='string'&&typeof b.plan==='string'){
   if(!usage.setPlatformPlan(b.id,b.plan))return send({},400)
   if(b.id==='claude'){
    claudePlan=b.plan
    try{fs.writeFileSync(claudeFile,JSON.stringify({plan:b.plan}))}catch{}
   }
   return send({ok:true})
  }
  if(local&&u==='/accounts/codex/start'){
   try{return send(usage.startCodexLogin({label:b.label,profileId:b.profileId||b.id||null}))}
   catch(e){return send({error:e.message||'실패'},e.status||500)}
  }
  if(local&&u==='/accounts/codex/cancel'){
   return send(usage.cancelCodexLogin())
  }
  if(local&&u==='/accounts/codex/remove'&&typeof b.id==='string'){
   if(usage.codexLoginState().active)return send({},409)
   return send({ok:true},usage.removeCodexProfile(b.id)?200:404)
  }
  if(local&&u==='/accounts/agy/remove'&&typeof b.id==='string'){
   return send({ok:true},usage.removeAgyAccount(b.id)?200:404)
  }
  if(local&&u==='/accounts/label'&&(b.service==='codex'||b.service==='agy')&&typeof b.id==='string'&&typeof b.label==='string'){
   return send({ok:true},usage.setAccountLabel(b.service,b.id,b.label)?200:404)
  }
  if(local&&u==='/shortcuts/custom/add'){
   if(customShortcuts.length>=60)return send({error:'사용자 바로가기는 최대 60개까지 등록할 수 있습니다'},400)
   const {item,error}=validateCustomShortcut(b,customMap())
   if(error)return send({error},400)
   if(b.imageDataUrl){
    const imgRes=saveCustomIconPng(item.id,b.imageDataUrl)
    if(imgRes.error)return send({error:imgRes.error},400)
    item.hasCustomImage=true
   }
   item.iconVer=Date.now()
   customShortcuts=[...customShortcuts,item]
   saveCustom()
   return send({ok:true,item})
  }
  if(local&&u==='/shortcuts/custom/update'&&typeof b.id==='string'){
   const idx=customShortcuts.findIndex(c=>c.id===b.id)
   if(idx<0)return send({},404)
   const prev=customShortcuts[idx]
   const {item,error}=validateCustomShortcut(b,customMap(),prev.id)
   if(error)return send({error},400)
   if(b.imageDataUrl){
    const imgRes=saveCustomIconPng(item.id,b.imageDataUrl)
    if(imgRes.error)return send({error:imgRes.error},400)
    item.hasCustomImage=true
   }else if(b.clearImage){
    fs.rmSync(path.join(iconCacheDir,item.id+'.png'),{force:true})
    item.hasCustomImage=false
   }else{
    item.hasCustomImage=!!prev.hasCustomImage
   }
   iconMem.delete(item.id)
   item.iconVer=Date.now()
   const next=customShortcuts.slice()
   next[idx]=item
   customShortcuts=next
   saveCustom()
   return send({ok:true,item})
  }
  if(local&&u==='/shortcuts/custom/remove'&&typeof b.id==='string'){
   const nextList=customShortcuts.filter(c=>c.id!==b.id)
   if(nextList.length===customShortcuts.length)return send({},404)
   customShortcuts=nextList
   iconMem.delete(b.id)
   fs.rmSync(path.join(iconCacheDir,b.id+'.png'),{force:true})
   saveCustom()
   let pagesChanged=false
   deck.pages=deck.pages.map((row,pi)=>row.map((k,si)=>{
    if(k===b.id){pagesChanged=true;return (defaults[pi]||defaults[0])[si]}
    return k
   }))
   if(pagesChanged)saveDeck()
   return send({ok:true})
  }
  if(local&&u==='/pages/rename'&&Number.isInteger(b.page)&&deck.names[b.page]&&typeof b.name==='string'){
   const clean=b.name.trim().replace(/\s+/g,' ').slice(0,16)
   if(!clean)return send({error:'페이지 이름을 입력하세요'},400)
   deck.names[b.page]=clean
   saveDeck()
   return send({ok:true})
  }
  if(local&&u==='/pages/add'){
   if(deck.pages.length>=16)return send({error:'페이지는 최대 16개까지 만들 수 있습니다'},400)
   const clean=typeof b.name==='string'&&b.name.trim()?b.name.trim().replace(/\s+/g,' ').slice(0,16):('커스텀 '+(deck.pages.length+1))
   deck.names.push(clean)
   deck.pages.push(defaults[2].slice())
   saveDeck()
   return send({ok:true,page:deck.pages.length-1})
  }
  if(local&&u==='/pages/remove'&&Number.isInteger(b.page)&&deck.pages[b.page]){
   if(deck.pages.length<=1)return send({error:'최소 1개 페이지는 남겨야 합니다'},400)
   deck.names.splice(b.page,1)
   deck.pages.splice(b.page,1)
   saveDeck()
   return send({ok:true})
  }
  if(local&&u==='/keys'&&valid(b.keys,customMap())){
   const index=b.page??0
   if(!Number.isInteger(index)||!deck.pages[index])return deny()
   const next=deck.pages.slice()
   next[index]=b.keys
   deck.pages=next
   saveDeck()
   return send({})
  }
  if(u==='/refresh-interval'&&usage.setRefreshInterval(b.seconds)){
   usage.refresh(false)
   return send({ok:true,refreshSec:usage.getRefreshInterval()})
  }
  if(u==='/state'){
   usage.refresh(b.force===true)
   pollMic()
   sysmon.poll()
   const hardware=sysmon.snapshot()
   const keyStyles=Object.fromEntries(customShortcuts.map(c=>[c.id,{color:c.color||'',kind:c.kind,v:c.iconVer||1}]))
   return send({local,ips:local?ips():[],remote,paired:!!session||!!pending,phoneOnline:Date.now()-lastPhone<12000,
    waiting:!!pending,restoreError,mic,pc:os.hostname(),cards:usage.cards(local),accountGroups:usage.accountGroups(local),
    codexLogin:local?usage.codexLoginState():undefined,claudePlan,claudePlans:local?claudePlans:undefined,
    refreshSec:usage.getRefreshInterval(),refreshOptions:usage.refreshOptions,
    customShortcuts:local?customShortcuts:undefined,customIcons:local?CUSTOM_ICONS:undefined,keyColors:local?KEY_COLORS:undefined,
    keyStyles,keys:deck.pages[0],pages:deck.pages,names:deck.names,actions:mergeActions(customShortcuts),cpu:hardware.cpu.load,ram:hardware.ram.percent,hardware})
  }
  if(u==='/run'&&(b.key==='mic'||deck.pages.some(row=>row.includes(b.key)))&&/^[a-f0-9-]{36}$/.test(b.id)&&!active&&Date.now()-last>400&&rememberRequest(b.id)){
   const isMic=b.key==='mic'
   if(isMic&&typeof b.muted!=='boolean')return deny()
   last=Date.now();active=true
   if(isMic){
    micChanging=true;micVersion++
    execFile(helper,['mic',b.muted?'mute':'unmute'],{windowsHide:true,timeout:9000},(err,value)=>{
     active=false;micChanging=false;micRead=Date.now();mic=err?null:value.trim()
     send({ok:!err,mic})
    })
    return
   }
   const custom=customMap()[b.key]
   if(custom&&custom.kind==='multi'){
    ;(async()=>{
     let allOk=true
     for(let i=0;i<custom.steps.length;i++){
      const ok=await runSingleAction(custom.steps[i])
      if(!ok){allOk=false;break}
      if(i<custom.steps.length-1)await new Promise(r=>setTimeout(r,450))
     }
     active=false
     send({ok:allOk,mic})
    })()
    return
   }
   runSingleAction(b.key).then(ok=>{active=false;send({ok,mic})})
   return
  }
  deny()
 }catch{send({},500)}
}}
const open=()=>execFile('explorer.exe',['http://'+addr])
const app=http.createServer(handle(true))
app.on('error',e=>{
 if(e.code==='EADDRINUSE'&&process.argv.includes('--open')){open();process.exit(0)}
 throw e
})
app.listen(port,'127.0.0.1',()=>{
 restorePhone()
 console.log('AI Deck http://'+addr)
 if(process.argv.includes('--open'))open()
})
process.on('exit',()=>{try{usage.cancelCodexLogin()}catch{}})
