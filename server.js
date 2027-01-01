const http=require('node:http'),https=require('node:https'),os=require('node:os'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {execFile,execFileSync}=require('node:child_process'),qr=require('qrcode'),usage=require('./usage'),sysmon=require('./sysmon')
const {BRAND_SVGS,brandForUrl,customTileSvg,emojiTileSvg}=require('./brand-icons')
const testMode=process.env.AI_DECK_TEST_HOME
const port=testMode?43832:43820,addr='127.0.0.1:'+port
const home=testMode||path.join(process.env.LOCALAPPDATA,'AI-Deck')
fs.mkdirSync(home,{recursive:true})
usage.init(home)
const pkgVersion=(()=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,'package.json'),'utf8')).version}catch{return '1.0.0'}})()
const config=path.join(home,'keys.json')
const claudeFile=path.join(home,'claude-plan.json')
const extraSettingsFile=path.join(home,'deck-prefs.json')
const hookTokenFile=path.join(home,'hook-token.txt')
const claudePlans=['미확인','무료 계정','Pro','Max 5x','Max 20x','Team','Enterprise','Ultra']
let claudePlan='미확인'
try{
 const saved=JSON.parse(fs.readFileSync(claudeFile))
 if(claudePlans.includes(saved.plan))claudePlan=saved.plan
}catch{}
let deckPrefs={clipboardEnabled:true,autoSwitchEnabled:true}
try{
 const p=JSON.parse(fs.readFileSync(extraSettingsFile,'utf8'))
 if(typeof p?.clipboardEnabled==='boolean')deckPrefs.clipboardEnabled=p.clipboardEnabled
 if(typeof p?.autoSwitchEnabled==='boolean')deckPrefs.autoSwitchEnabled=p.autoSwitchEnabled
}catch{}
function savePrefs(){fs.writeFileSync(extraSettingsFile,JSON.stringify(deckPrefs,null,2))}

let hookToken=''
try{hookToken=fs.readFileSync(hookTokenFile,'utf8').trim()}catch{}
if(!/^[a-f0-9]{48}$/.test(hookToken)){
 hookToken=crypto.randomBytes(24).toString('hex')
 try{fs.writeFileSync(hookTokenFile,hookToken,{mode:0o600})}catch{}
}

const {store,digest,accepts,MAX_DEVICES}=require('./pairing')
const registration=store(home)
const {
 actions,names:defaultNames,valid,restoreDeck,defaults,
 GRID_SIZES,PRESET_PACKS,resizePage,normalizeApps,
 CUSTOM_ICONS,KEY_COLORS,mergeActions,validateCustomShortcut,loadCustomShortcuts
}=require('./shortcuts')
const customFile=path.join(home,'custom-shortcuts.json')
let customShortcuts=loadCustomShortcuts(customFile)
const customMap=()=>Object.fromEntries(customShortcuts.map(c=>[c.id,c]))
let deck=restoreDeck(null,customMap())
try{deck=restoreDeck(JSON.parse(fs.readFileSync(config)),customMap())}catch{}
function saveDeck(){
 fs.writeFileSync(config,JSON.stringify({names:deck.names,pages:deck.pages,gridSize:deck.gridSize,apps:deck.apps}))
}
function saveCustom(){fs.writeFileSync(customFile,JSON.stringify(customShortcuts,null,2))}

const helper=path.join(__dirname,'DeckAction.exe')
const iconCacheDir=path.join(home,'icons')
const iconMem=new Map()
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

let mobile,remote,ticket,ticketMeta,expires,tls,active=false,last=0
let devices=[],deviceLastSeen=new Map()
let pending,opening=false,restoreError=false,lastPhone=0
const sseClients=new Set()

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

function persistDevices(){
 if(!mobile||!tls||!devices.length){
  registration.clear()
  return
 }
 const until=Date.parse(new crypto.X509Certificate(tls.cert).validTo)
 registration.save({ip:mobile.address().address,tls,until,devices})
}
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
  devices=pending.devices||[];pending=null;restoreError=false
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
async function enable(ip,{name='',allowControl=true}={}){
 if(!ips().includes(ip))throw Error()
 if(remote!==ip+':'+(port+1)){
  const {private:key,cert}=await require('selfsigned').generate([{name:'commonName',value:'AI Deck'}],{keySize:2048,algorithm:'sha256',extensions:[{name:'subjectAltName',altNames:[{type:7,ip}]}]})
  disconnect()
  await listenPhone(ip,{key,cert})
 }
 ticket=random();expires=Date.now()+120000
 ticketMeta={
  name:typeof name==='string'&&name.trim()?name.trim().slice(0,24):('기기 '+(devices.length+1)),
  allowControl:allowControl!==false
 }
 return {qr:await qr.toDataURL('https://'+remote+'/#'+ticket,{width:300,margin:2}),remote,expires}
}
function closeSseForDevice(deviceId=null){
 for(const c of sseClients){
  if(!c.local&&(deviceId===null||c.deviceId===deviceId)){
   try{c.res.end()}catch{}
   sseClients.delete(c)
  }
 }
}
function disconnect(){
 registration.clear()
 closeSseForDevice(null)
 ticket=ticketMeta=remote=pending=tls=null
 devices=[];deviceLastSeen.clear()
 restoreError=false;lastPhone=0
 mobile?.close();mobile?.closeAllConnections();mobile=null
}

// --- Native App Icons ---
const NATIVE_ICON_KEYS=new Set([
 'code','cursorapp','visualstudio','jetbrains','androidstudio','docker','figma','postman','obs','blender','unreal','spotify','ghdesktop',
 'chrome','edge','whale','brave','steam','battlenet','riot','telegram','obsidian','word','excel','ppt','hwp','photoshop','premiere',
 'kakao','agy','discord','unity','chatapp','tasks'
])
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

// --- Server-Side Shared Pomodoro / Countdown Timer ---
let timerState={running:false,durationSec:1500,remainingSec:1500,endAt:null,finishedAt:null}
function getTimerSnapshot(){
 const now=Date.now()
 if(timerState.running&&timerState.endAt){
  const left=Math.max(0,Math.ceil((timerState.endAt-now)/1000))
  if(left<=0){
   timerState={...timerState,running:false,remainingSec:0,endAt:null,finishedAt:now}
  }else{
   return {...timerState,remainingSec:left}
  }
 }
 return {...timerState}
}
function controlTimer(action,minutes){
 const cur=getTimerSnapshot()
 if(action==='set'){
  const mins=Math.max(1,Math.min(120,Math.round(Number(minutes)||25)))
  timerState={running:false,durationSec:mins*60,remainingSec:mins*60,endAt:null,finishedAt:null}
 }else if(action==='reset'){
  timerState={running:false,durationSec:cur.durationSec,remainingSec:cur.durationSec,endAt:null,finishedAt:null}
 }else if(action==='start'||(action==='toggle'&&!cur.running)){
  const rem=cur.remainingSec>0?cur.remainingSec:cur.durationSec
  timerState={running:true,durationSec:cur.durationSec,remainingSec:rem,endAt:Date.now()+rem*1000,finishedAt:null}
 }else if(action==='pause'||(action==='toggle'&&cur.running)){
  timerState={running:false,durationSec:cur.durationSec,remainingSec:cur.remainingSec,endAt:null,finishedAt:null}
 }
 broadcastState()
 return getTimerSnapshot()
}

// --- Active Window Auto-Switch, Now Playing, Mic, Audio & Agent Events ---
let mic=null,micRead=0,micVersion=0,micChanging=false
let activeProcess='',activeWinRead=0,activeWinBusy=false
let nowPlaying=null,nowPlayingRead=0,nowPlayingBusy=false
let audioSummary=null,audioRead=0,audioBusy=false
let agentEvents=[]
const AGENT_FOCUS_APPS=new Set(['code','cursorapp','terminal','agy','visualstudio','jetbrains'])

function computeSuggestedPage(procName){
 if(!deckPrefs.autoSwitchEnabled||!procName)return null
 const low=procName.toLowerCase()
 for(let i=0;i<deck.apps.length;i++){
  if(Array.isArray(deck.apps[i])&&deck.apps[i].some(a=>a.toLowerCase()===low))return i
 }
 return null
}
function pollMic(){
 if(micChanging||Date.now()-micRead<2000)return
 micRead=Date.now()
 const version=++micVersion
 execFile(helper,['mic-status'],{windowsHide:true,timeout:1800},(err,value)=>{
  if(version===micVersion){
   const next=err?null:value.trim()
   if(next!==mic){mic=next;broadcastState()}
  }
 })
}
function pollActiveWindow(){
 if(activeWinBusy||Date.now()-activeWinRead<1500)return
 activeWinRead=Date.now();activeWinBusy=true
 execFile(helper,['active-window'],{windowsHide:true,timeout:1500},(err,stdout)=>{
  activeWinBusy=false
  if(err||!stdout)return
  try{
   const proc=String(JSON.parse(stdout).process||'')
   if(proc!==activeProcess){
    activeProcess=proc
    broadcastState()
   }
  }catch{}
 })
}
function pollNowPlaying(){
 if(nowPlayingBusy||Date.now()-nowPlayingRead<3000)return
 nowPlayingRead=Date.now();nowPlayingBusy=true
 execFile(helper,['now-playing'],{windowsHide:true,timeout:1800},(err,stdout)=>{
  nowPlayingBusy=false
  if(err||!stdout)return
  try{
   const parsed=JSON.parse(stdout)
   const next=parsed&&parsed.title?{app:parsed.app||'Media',title:parsed.title}:null
   if(JSON.stringify(next)!==JSON.stringify(nowPlaying)){
    nowPlaying=next
    broadcastState()
   }
  }catch{}
 })
}
function readAudioList(){
 return new Promise(resolve=>{
  execFile(helper,['audio-list'],{windowsHide:true,timeout:2500},(err,stdout)=>{
   if(err||!stdout)return resolve(audioSummary)
   try{
    audioSummary=JSON.parse(stdout)
    audioRead=Date.now()
    resolve(audioSummary)
   }catch{resolve(audioSummary)}
  })
 })
}
function pollAudioLight(){
 if(audioBusy||Date.now()-audioRead<5000)return
 audioBusy=true
 readAudioList().finally(()=>{audioBusy=false})
}
function runSingleAction(key){
 return new Promise(resolve=>{
  if(key==='timer'){controlTimer('toggle');return resolve(true)}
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

function buildState(local,device=null){
 const hardware=sysmon.snapshot()
 const keyStyles=Object.fromEntries(customShortcuts.map(c=>[c.id,{color:c.color||'',kind:c.kind,v:c.iconVer||1}]))
 const now=Date.now()
 const deviceList=local?devices.map(d=>({
  id:d.id,name:d.name,allowControl:d.allowControl,createdAt:d.createdAt,
  online:now-(deviceLastSeen.get(d.id)||0)<15000
 })):undefined
 const anyOnline=devices.some(d=>now-(deviceLastSeen.get(d.id)||0)<15000)||(now-lastPhone<12000)
 return {
  local,
  version:pkgVersion,
  readOnly:!local&&device?device.allowControl===false:false,
  deviceName:!local&&device?device.name:undefined,
  ips:local?ips():[],
  remote,
  paired:devices.length>0||!!pending,
  phoneOnline:anyOnline,
  devices:deviceList,
  waiting:!!pending,
  restoreError,
  mic,
  pc:os.hostname(),
  cards:usage.cards(local),
  accountGroups:usage.accountGroups(local),
  codexLogin:local?usage.codexLoginState():undefined,
  claudePlan,
  claudePlans:local?claudePlans:undefined,
  refreshSec:usage.getRefreshInterval(),
  refreshOptions:usage.refreshOptions,
  customShortcuts:local?customShortcuts:undefined,
  customIcons:local?CUSTOM_ICONS:undefined,
  keyColors:local?KEY_COLORS:undefined,
  gridSizes:local?GRID_SIZES:undefined,
  presetPacks:local?PRESET_PACKS:undefined,
  gridSize:deck.gridSize,
  pageApps:deck.apps,
  autoSwitchEnabled:deckPrefs.autoSwitchEnabled,
  clipboardEnabled:deckPrefs.clipboardEnabled,
  activeProcess:local?activeProcess:undefined,
  suggestedPage:computeSuggestedPage(activeProcess),
  nowPlaying,
  timer:getTimerSnapshot(),
  masterVolume:audioSummary?.master||null,
  agentEvents:agentEvents.slice(0,6),
  hookCmd:local?('node "'+path.join(__dirname,'claude-notify.js')+'"'):undefined,
  keyStyles,
  keys:deck.pages[0],
  pages:deck.pages,
  names:deck.names,
  actions:mergeActions(customShortcuts),
  cpu:hardware.cpu.load,
  ram:hardware.ram.percent,
  hardware
 }
}

let broadcastPending=false
function broadcastState(){
 if(!sseClients.size||broadcastPending)return
 broadcastPending=true
 setTimeout(()=>{
  broadcastPending=false
  if(!sseClients.size)return
  let localPayload=null
  for(const client of [...sseClients]){
   try{
    if(client.local){
     if(!localPayload)localPayload='data: '+JSON.stringify(buildState(true,null))+'\n\n'
     client.res.write(localPayload)
    }else{
     const dev=devices.find(d=>d.id===client.deviceId)
     if(!dev){client.res.end();sseClients.delete(client);continue}
     deviceLastSeen.set(dev.id,Date.now())
     lastPhone=Date.now()
     client.res.write('data: '+JSON.stringify(buildState(false,dev))+'\n\n')
    }
   }catch{
    try{client.res.end()}catch{}
    sseClients.delete(client)
   }
  }
 },15)
}
usage.onUpdate(broadcastState)

// Background real-time ticker while SSE clients or running timer exist
setInterval(()=>{
 const t=getTimerSnapshot()
 if(t.finishedAt&&Date.now()-t.finishedAt<2200)broadcastState()
 if(!sseClients.size)return
 usage.refresh(false)
 pollMic()
 sysmon.poll()
 pollActiveWindow()
 pollNowPlaying()
 pollAudioLight()
 broadcastState()
},2000).unref()

function handle(local){return async(req,res)=>{
 const host=local?addr:remote
 const origin=(local?'http':'https')+'://'+host
 const send=(data,status=200,type='application/json',extraHeaders={})=>{
  res.writeHead(status,{
   'Content-Type':type,
   'Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff',
   'Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
   ...extraHeaders
  })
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
   if(pathOnly==='/events'){
    let dev=null
    if(!local){
     dev=accepts(devices,req.headers.cookie)
     if(!dev)return deny()
     deviceLastSeen.set(dev.id,Date.now());lastPhone=Date.now()
    }
    if(sseClients.size>=16)return send({},429)
    res.writeHead(200,{
     'Content-Type':'text/event-stream; charset=utf-8',
     'Cache-Control':'no-store',
     'Connection':'keep-alive',
     'X-Accel-Buffering':'no',
     'X-Content-Type-Options':'nosniff'
    })
    const client={res,local,deviceId:dev?.id||null}
    sseClients.add(client)
    res.write('retry: 3000\n')
    res.write('data: '+JSON.stringify(buildState(local,dev))+'\n\n')
    req.on('close',()=>{sseClients.delete(client)})
    return
   }
   if(local&&pathOnly==='/backup/export'){
    const icons={}
    for(const c of customShortcuts){
     if(c.hasCustomImage){
      const p=path.join(iconCacheDir,c.id+'.png')
      try{icons[c.id]='data:image/png;base64,'+fs.readFileSync(p).toString('base64')}catch{}
     }
    }
    const payload={
     format:'ai-deck-backup-v1',
     version:pkgVersion,
     exportedAt:new Date().toISOString(),
     deck:{names:deck.names,pages:deck.pages,gridSize:deck.gridSize,apps:deck.apps},
     refreshSec:usage.getRefreshInterval(),
     prefs:deckPrefs,
     aiPlans:usage.getPlatformPlans(),
     customShortcuts,
     icons
    }
    return send(JSON.stringify(payload,null,2),200,'application/json; charset=utf-8',{'Content-Disposition':'attachment; filename="ai-deck-backup.aideck.json"'})
   }
   const appIconMatch=pathOnly.match(/^\/app-icon\/([a-z0-9_]+)$/)
   if(appIconMatch){
    if(!local&&!accepts(devices,req.headers.cookie))return deny()
    const hit=resolveAppIcon(appIconMatch[1])
    if(!hit)return send({},404)
    res.writeHead(200,{'Content-Type':hit.type,'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"})
    return res.end(hit.data)
   }
   if(/^\/[a-z0-9-]+\.svg$/.test(pathOnly))return send(fs.readFileSync(path.join(__dirname,'node_modules/lucide-static/icons',pathOnly)),200,'image/svg+xml')
   return send({},404)
  }
  const hookHeader=req.headers['x-ai-deck-hook']
  const isTrustedHook=local&&pathOnly==='/agent-event'&&typeof hookHeader==='string'&&hookHeader.length===hookToken.length&&crypto.timingSafeEqual(Buffer.from(hookHeader),Buffer.from(hookToken))
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(!isTrustedHook&&req.headers.origin!==origin))return deny()
  const maxBody=local&&pathOnly==='/backup/import'?600000:local&&(pathOnly==='/shortcuts/custom/add'||pathOnly==='/shortcuts/custom/update')?160000:pathOnly==='/clipboard/set'?12000:2048
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>maxBody)return deny()}
  const b=JSON.parse(raw)
  let dev=null
  if(!local){
   if(u==='/pair'&&ticket&&b.ticket===ticket&&Date.now()<expires){
    if(devices.length>=MAX_DEVICES)return send({error:'최대 '+MAX_DEVICES+'대까지 등록할 수 있습니다'},409)
    const token=random(),hash=digest(token)
    const until=Date.parse(new crypto.X509Certificate(tls.cert).validTo)
    const newDev={
     id:'dev_'+crypto.randomBytes(5).toString('hex'),
     name:ticketMeta?.name||('기기 '+(devices.length+1)),
     hash,
     createdAt:Date.now(),
     allowControl:ticketMeta?.allowControl!==false
    }
    devices=[...devices,newDev]
    deviceLastSeen.set(newDev.id,Date.now())
    persistDevices()
    ticket=null;ticketMeta=null;lastPhone=Date.now()
    res.setHeader('Set-Cookie','__Host-deck='+token+'; Max-Age='+Math.floor((until-Date.now())/1000)+'; Secure; HttpOnly; SameSite=Strict; Path=/')
    broadcastState()
    return send({ok:true})
   }
   dev=accepts(devices,req.headers.cookie)
   if(!dev)return deny()
   deviceLastSeen.set(dev.id,Date.now())
   lastPhone=Date.now()
  }
  const canControl=local||dev?.allowControl!==false

  // --- PC Local-Only Management APIs ---
  if(local&&u==='/qr'){
   if(opening)return send({},409)
   opening=true
   try{return send(await enable(b.ip,{name:b.name,allowControl:b.allowControl}))}finally{opening=false}
  }
  if(local&&u==='/stop'){
   if(opening)return send({},409)
   disconnect();broadcastState();return send({})
  }
  if(local&&u==='/devices/remove'&&typeof b.id==='string'){
   const next=devices.filter(d=>d.id!==b.id)
   if(next.length===devices.length)return send({},404)
   closeSseForDevice(b.id)
   deviceLastSeen.delete(b.id)
   if(!next.length){disconnect();broadcastState();return send({ok:true})}
   devices=next
   persistDevices();broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/devices/update'&&typeof b.id==='string'){
   const target=devices.find(d=>d.id===b.id)
   if(!target)return send({},404)
   if(typeof b.name==='string'&&b.name.trim())target.name=b.name.trim().slice(0,24)
   if(typeof b.allowControl==='boolean')target.allowControl=b.allowControl
   persistDevices();broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/prefs'){
   if(typeof b.clipboardEnabled==='boolean')deckPrefs.clipboardEnabled=b.clipboardEnabled
   if(typeof b.autoSwitchEnabled==='boolean')deckPrefs.autoSwitchEnabled=b.autoSwitchEnabled
   savePrefs();broadcastState()
   return send({ok:true,...deckPrefs})
  }
  if(local&&u==='/claude-plan'&&claudePlans.includes(b.plan)){
   fs.writeFileSync(claudeFile,JSON.stringify({plan:b.plan}))
   claudePlan=b.plan
   usage.setPlatformPlan('claude',b.plan==='Ultra'?'Enterprise':b.plan)
   broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/ai-plan'&&typeof b.id==='string'&&typeof b.plan==='string'){
   if(!usage.setPlatformPlan(b.id,b.plan))return send({},400)
   if(b.id==='claude'){
    claudePlan=b.plan
    try{fs.writeFileSync(claudeFile,JSON.stringify({plan:b.plan}))}catch{}
   }
   broadcastState()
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
   const ok=usage.removeCodexProfile(b.id)
   if(ok)broadcastState()
   return send({ok:true},ok?200:404)
  }
  if(local&&u==='/accounts/agy/remove'&&typeof b.id==='string'){
   const ok=usage.removeAgyAccount(b.id)
   if(ok)broadcastState()
   return send({ok:true},ok?200:404)
  }
  if(local&&u==='/accounts/label'&&(b.service==='codex'||b.service==='agy')&&typeof b.id==='string'&&typeof b.label==='string'){
   const ok=usage.setAccountLabel(b.service,b.id,b.label)
   if(ok)broadcastState()
   return send({ok:true},ok?200:404)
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
   saveCustom();broadcastState()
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
   saveCustom();broadcastState()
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
    if(k===b.id){pagesChanged=true;return (defaults[pi]||defaults[0])[si%6]}
    return k
   }))
   if(pagesChanged)saveDeck()
   broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/grid'&&GRID_SIZES.includes(Number(b.size))){
   const size=Number(b.size)
   deck.gridSize=size
   deck.pages=deck.pages.map((r,i)=>resizePage(r,size,deck.names[i]))
   saveDeck();broadcastState()
   return send({ok:true,gridSize:size})
  }
  if(local&&u==='/pages/rename'&&Number.isInteger(b.page)&&deck.names[b.page]&&typeof b.name==='string'){
   const clean=b.name.trim().replace(/\s+/g,' ').slice(0,16)
   if(!clean)return send({error:'페이지 이름을 입력하세요'},400)
   deck.names[b.page]=clean
   saveDeck();broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/pages/apps'&&Number.isInteger(b.page)&&deck.pages[b.page]){
   deck.apps[b.page]=normalizeApps(b.apps)
   saveDeck();broadcastState()
   return send({ok:true,apps:deck.apps[b.page]})
  }
  if(local&&u==='/pages/add'){
   if(deck.pages.length>=16)return send({error:'페이지는 최대 16개까지 만들 수 있습니다'},400)
   const clean=typeof b.name==='string'&&b.name.trim()?b.name.trim().replace(/\s+/g,' ').slice(0,16):('커스텀 '+(deck.pages.length+1))
   deck.names.push(clean)
   deck.pages.push(resizePage(defaults[2],deck.gridSize,'개발'))
   deck.apps.push([])
   saveDeck();broadcastState()
   return send({ok:true,page:deck.pages.length-1})
  }
  if(local&&u==='/pages/preset'&&typeof b.packId==='string'){
   if(deck.pages.length>=16)return send({error:'페이지는 최대 16개까지 만들 수 있습니다'},400)
   const pack=PRESET_PACKS.find(p=>p.id===b.packId)
   if(!pack)return send({error:'프리셋을 찾을 수 없습니다'},404)
   deck.names.push(pack.name.slice(0,16))
   deck.pages.push(resizePage(pack.keys,deck.gridSize,'개발'))
   deck.apps.push(normalizeApps(pack.apps))
   saveDeck();broadcastState()
   return send({ok:true,page:deck.pages.length-1})
  }
  if(local&&u==='/pages/remove'&&Number.isInteger(b.page)&&deck.pages[b.page]){
   if(deck.pages.length<=1)return send({error:'최소 1개 페이지는 남겨야 합니다'},400)
   deck.names.splice(b.page,1)
   deck.pages.splice(b.page,1)
   deck.apps.splice(b.page,1)
   saveDeck();broadcastState()
   return send({ok:true})
  }
  if(local&&u==='/keys'&&valid(b.keys,customMap())){
   const index=b.page??0
   if(!Number.isInteger(index)||!deck.pages[index]||b.keys.length!==deck.gridSize)return deny()
   const next=deck.pages.slice()
   next[index]=b.keys
   deck.pages=next
   saveDeck();broadcastState()
   return send({})
  }
  if(local&&u==='/backup/import'){
   const data=b.data
   if(!data||data.format!=='ai-deck-backup-v1'||!data.deck)return send({error:'올바른 AI Deck 백업 파일이 아닙니다'},400)
   const rawCustom=Array.isArray(data.customShortcuts)?data.customShortcuts.slice(0,60):[]
   // Validate non-multi first, then multi
   const staged=[],stagedMap={},skipped=[],reviewItems=[]
   for(const pass of [0,1]){
    for(const item of rawCustom){
     if(!item||(pass===0&&item.kind==='multi')||(pass===1&&item.kind!=='multi'))continue
     const res=validateCustomShortcut(item,stagedMap,item.id)
     if(res.error){skipped.push({title:String(item.title||'?'),error:res.error});continue}
     staged.push(res.item)
     stagedMap[res.item.id]=res.item
     if(res.item.kind==='path'||res.item.kind==='hotkey'||res.item.kind==='text'){
      reviewItems.push({title:res.item.title,kind:res.item.kind,target:res.item.target})
     }
    }
   }
   const nextDeck=restoreDeck(data.deck,stagedMap)
   if(b.dryRun){
    return send({ok:true,pages:nextDeck.pages.length,gridSize:nextDeck.gridSize,customCount:staged.length,skipped,reviewItems})
   }
   const icons=data.icons&&typeof data.icons==='object'?data.icons:{}
   for(const item of staged){
    if(typeof icons[item.id]==='string'){
     const imgRes=saveCustomIconPng(item.id,icons[item.id])
     if(!imgRes.error)item.hasCustomImage=true
    }
    item.iconVer=Date.now()
   }
   customShortcuts=staged
   saveCustom()
   deck=nextDeck
   saveDeck()
   if(Number.isFinite(data.refreshSec))usage.setRefreshInterval(data.refreshSec)
   if(data.aiPlans&&typeof data.aiPlans==='object'){
    for(const [pid,plan] of Object.entries(data.aiPlans))usage.setPlatformPlan(pid,plan)
   }
   if(data.prefs&&typeof data.prefs==='object'){
    if(typeof data.prefs.autoSwitchEnabled==='boolean')deckPrefs.autoSwitchEnabled=data.prefs.autoSwitchEnabled
    savePrefs()
   }
   broadcastState()
   return send({ok:true,pages:deck.pages.length,customCount:staged.length,skipped})
  }
  if(local&&u==='/agent-event'){
   const agent=typeof b.agent==='string'&&b.agent.trim()?b.agent.trim().slice(0,28):'AI Agent'
   const status=['approval','done','error','info'].includes(b.status)?b.status:'info'
   const message=typeof b.message==='string'&&b.message.trim()?b.message.replace(/[\r\n\t]+/g,' ').trim().slice(0,80):'알림이 도착했습니다'
   const app=AGENT_FOCUS_APPS.has(b.app)?b.app:'code'
   const ev={id:'ev_'+crypto.randomBytes(4).toString('hex'),agent,status,message,app,time:Date.now()}
   agentEvents=[ev,...agentEvents].slice(0,10)
   broadcastState()
   return send({ok:true,event:ev})
  }

  // --- Shared Authenticated APIs (PC + Paired Devices) ---
  if(u==='/agent-event/dismiss'){
   if(b.all)agentEvents=[]
   else if(typeof b.id==='string')agentEvents=agentEvents.filter(e=>e.id!==b.id)
   broadcastState()
   return send({ok:true})
  }
  if(u==='/agent-event/focus'&&typeof b.app==='string'){
   if(!canControl||!AGENT_FOCUS_APPS.has(b.app))return deny()
   const ok=await runSingleAction(b.app)
   return send({ok})
  }
  if(u==='/timer'){
   if(!canControl)return deny()
   const action=['toggle','start','pause','reset','set'].includes(b.action)?b.action:'toggle'
   return send({ok:true,timer:controlTimer(action,b.minutes)})
  }
  if(u==='/audio/list'){
   const data=await readAudioList()
   return send(data||{master:{volume:0,muted:false},sessions:[]})
  }
  if(u==='/audio/master'){
   if(!canControl)return deny()
   const arg=typeof b.muted==='boolean'?(b.muted?'mute':'unmute'):Number.isInteger(b.volume)&&b.volume>=0&&b.volume<=100?String(b.volume):null
   if(!arg)return send({},400)
   await new Promise(r=>execFile(helper,['audio-master',arg],{windowsHide:true,timeout:3000},()=>r()))
   const data=await readAudioList()
   broadcastState()
   return send({ok:true,audio:data})
  }
  if(u==='/audio/app'){
   if(!canControl)return deny()
   if(!Number.isInteger(b.pid)||b.pid<=0)return send({},400)
   const arg=typeof b.muted==='boolean'?(b.muted?'mute':'unmute'):Number.isInteger(b.volume)&&b.volume>=0&&b.volume<=100?String(b.volume):null
   if(!arg)return send({},400)
   await new Promise(r=>execFile(helper,['audio-app',String(b.pid),arg],{windowsHide:true,timeout:3000},()=>r()))
   const data=await readAudioList()
   return send({ok:true,audio:data})
  }
  if(u==='/clipboard/get'){
   if(!canControl||(!local&&!deckPrefs.clipboardEnabled))return deny()
   const text=await new Promise(resolve=>{
    execFile(helper,['get-clipboard'],{windowsHide:true,timeout:3000},(err,stdout)=>{
     if(err)return resolve(null)
     try{resolve(Buffer.from(String(stdout||'').trim(),'base64').toString('utf8'))}catch{resolve('')}
    })
   })
   if(text===null)return send({error:'PC가 잠겨 있거나 클립보드를 읽을 수 없습니다'},423)
   return send({ok:true,text})
  }
  if(u==='/clipboard/set'){
   if(!canControl||(!local&&!deckPrefs.clipboardEnabled))return deny()
   if(typeof b.text!=='string'||!b.text.length||b.text.length>4000)return send({error:'텍스트를 1~4000자로 입력해 주세요'},400)
   const ok=await new Promise(resolve=>{
    const child=execFile(helper,['paste-text','copy'],{windowsHide:true,timeout:4000},err=>resolve(!err))
    try{child.stdin.end(Buffer.from(b.text,'utf8').toString('base64'))}catch{}
   })
   return send({ok},ok?200:423)
  }
  if(u==='/refresh-interval'&&usage.setRefreshInterval(b.seconds)){
   usage.refresh(false)
   broadcastState()
   return send({ok:true,refreshSec:usage.getRefreshInterval()})
  }
  if(u==='/state'){
   usage.refresh(b.force===true)
   pollMic()
   sysmon.poll()
   pollActiveWindow()
   pollNowPlaying()
   pollAudioLight()
   return send(buildState(local,dev))
  }
  if(u==='/run'&&(b.key==='mic'||deck.pages.some(row=>row.includes(b.key)))&&/^[a-f0-9-]{36}$/.test(b.id)&&!active&&Date.now()-last>400&&rememberRequest(b.id)){
   if(!canControl)return deny()
   const isMic=b.key==='mic'
   if(isMic&&typeof b.muted!=='boolean')return deny()
   last=Date.now();active=true
   if(isMic){
    micChanging=true;micVersion++
    execFile(helper,['mic',b.muted?'mute':'unmute'],{windowsHide:true,timeout:9000},(err,value)=>{
     active=false;micChanging=false;micRead=Date.now();mic=err?null:value.trim()
     broadcastState()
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
