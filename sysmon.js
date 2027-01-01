const os=require('node:os')
const fs=require('node:fs')
const http=require('node:http')
const path=require('node:path')
const {execFile}=require('node:child_process')

const helper=path.join(__dirname,'DeckAction.exe')
const drive=(process.env.SystemDrive||'C:').replace(/\\+$/,'')

function shortenCpu(raw){
 if(typeof raw!=='string'||!raw.trim())return 'CPU'
 return raw
  .replace(/\(R\)|\(TM\)/gi,'')
  .replace(/\b(AMD|Intel|CPU|Processor)\b/gi,'')
  .replace(/\b\d+-Core\b/gi,'')
  .replace(/@\s*[\d.]+\s*[GM]Hz/gi,'')
  .replace(/\s+/g,' ')
  .trim()
  .slice(0,28)||'CPU'
}
function shortenGpu(raw){
 if(typeof raw!=='string'||!raw.trim())return 'GPU'
 return raw
  .replace(/\b(NVIDIA|GeForce|AMD|Radeon|Intel)\b/gi,'')
  .replace(/\s+/g,' ')
  .trim()
  .slice(0,28)||raw.trim().slice(0,28)
}
function num(v){
 const n=Number(String(v??'').trim())
 return Number.isFinite(n)?n:null
}
function parseNvidiaSmi(stdout){
 const line=String(stdout||'').split(/\r?\n/).map(s=>s.trim()).find(Boolean)
 if(!line)return null
 const parts=line.split(',').map(s=>s.trim())
 if(parts.length<5)return null
 const load=num(parts[1]),temp=num(parts[2]),usedMb=num(parts[3]),totalMb=num(parts[4])
 const fan=num(parts[5]),powerW=num(parts[6]),powerLimitW=num(parts[7])
 const vramPercent=usedMb!==null&&totalMb>0?Math.round(100*usedMb/totalMb):null
 return {
  name:shortenGpu(parts[0]),
  load:load!==null?Math.round(load):null,
  temp:temp!==null?Math.round(temp):null,
  vramUsedGb:usedMb!==null?Number((usedMb/1024).toFixed(1)):null,
  vramTotalGb:totalMb!==null?Number((totalMb/1024).toFixed(1)):null,
  vramPercent,
  fan:fan!==null?Math.round(fan):null,
  powerW:powerW!==null?Math.round(powerW):null,
  powerLimitW:powerLimitW!==null?Math.round(powerLimitW):null
 }
}

function sampleCpu(){
 return os.cpus().reduce(([i,t],c)=>[i+c.times.idle,t+Object.values(c.times).reduce((a,b)=>a+b)],[0,0])
}
let prevCpu=sampleCpu(),cpuLoad=0
setInterval(()=>{
 const cur=sampleCpu()
 cpuLoad=Math.round(100*(1-(cur[0]-prevCpu[0])/Math.max(1,cur[1]-prevCpu[1])))
 prevCpu=cur
},2000).unref()

const cpuInfo=os.cpus()[0]||{}
const cpuModel=shortenCpu(cpuInfo.model)
const cpuThreads=os.cpus().length
const cpuClockGhz=cpuInfo.speed?Number((cpuInfo.speed/1000).toFixed(1)):null

let diskCache=null,diskRead=0
function readDisk(){
 const now=Date.now()
 if(diskCache&&now-diskRead<15000)return diskCache
 diskRead=now
 try{
  const st=fs.statfsSync(drive+'\\')
  const totalBytes=st.blocks*st.bsize
  const freeBytes=st.bavail*st.bsize
  if(totalBytes>0){
   const usedBytes=Math.max(0,totalBytes-freeBytes)
   diskCache={
    drive,
    percent:Math.round(100*usedBytes/totalBytes),
    usedGb:Math.round(usedBytes/1073741824),
    freeGb:Math.round(freeBytes/1073741824),
    totalGb:Math.round(totalBytes/1073741824)
   }
  }
 }catch{}
 return diskCache
}

let gpuData=null,gpuRead=0,gpuBusy=false,nvidiaMissing=false
let fallbackGpu=null,fallbackGpuRead=0,fallbackGpuBusy=false
let tempData={cpu:null,gpu:null,source:null},tempRead=0,tempBusy=false
let netData={rxMbps:0,txMbps:0},prevNet=null,topProcs=[],netRead=0,netBusy=false
const history={cpu:[],gpu:[],cpuTemp:[],gpuTemp:[]}
function pushHist(arr,val){
 if(!Number.isFinite(val))return
 arr.push(Math.round(val))
 if(arr.length>24)arr.shift()
}
function computeNetRate(prev,rxBytes,txBytes,now){
 if(!prev||now<=prev.time)return {rxMbps:0,txMbps:0}
 const dt=(now-prev.time)/1000
 if(dt<=0.2)return {rxMbps:0,txMbps:0}
 const dRx=Math.max(0,rxBytes-prev.rxBytes)
 const dTx=Math.max(0,txBytes-prev.txBytes)
 return {
  rxMbps:Number(((dRx*8)/(dt*1000000)).toFixed(2)),
  txMbps:Number(((dTx*8)/(dt*1000000)).toFixed(2))
 }
}
function pollNetProcs(){
 if(netBusy||Date.now()-netRead<2400)return
 netRead=Date.now();netBusy=true
 execFile(helper,['net-procs'],{windowsHide:true,timeout:2200},(err,stdout)=>{
  netBusy=false
  if(err||!stdout)return
  try{
   const parsed=JSON.parse(stdout)
   const now=Date.now()
   if(Number.isFinite(parsed.rxBytes)&&Number.isFinite(parsed.txBytes)){
    if(prevNet)netData=computeNetRate(prevNet,parsed.rxBytes,parsed.txBytes,now)
    prevNet={rxBytes:parsed.rxBytes,txBytes:parsed.txBytes,time:now}
   }
   if(Array.isArray(parsed.procs))topProcs=parsed.procs.slice(0,6)
  }catch{}
 })
}

function pollFallbackGpu(){
 if(fallbackGpuBusy||Date.now()-fallbackGpuRead<3000)return
 fallbackGpuRead=Date.now();fallbackGpuBusy=true
 execFile(helper,['gpu-fallback'],{windowsHide:true,timeout:2500},(err,stdout)=>{
  fallbackGpuBusy=false
  if(err||!stdout)return
  try{
   const parsed=JSON.parse(stdout)
   if(parsed.name||Number.isFinite(parsed.load)){
    fallbackGpu={
     name:shortenGpu(parsed.name||'GPU'),
     load:Number.isFinite(parsed.load)?Math.round(parsed.load):null,
     temp:tempData.gpu,
     vramUsedGb:null,
     vramTotalGb:Number.isFinite(parsed.vramTotalGb)?parsed.vramTotalGb:null,
     vramPercent:null,
     fan:null,
     powerW:null,
     powerLimitW:null
    }
   }
  }catch{}
 })
}
function pollGpu(){
 if(nvidiaMissing){pollFallbackGpu();return}
 if(gpuBusy||Date.now()-gpuRead<2400)return
 gpuRead=Date.now();gpuBusy=true
 execFile('nvidia-smi',['--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,fan.speed,power.draw,power.limit','--format=csv,noheader,nounits'],{windowsHide:true,timeout:2200},(err,stdout)=>{
  gpuBusy=false
  if(err){
   if(err.code==='ENOENT'){nvidiaMissing=true;pollFallbackGpu()}
   return
  }
  const parsed=parseNvidiaSmi(stdout)
  if(parsed)gpuData=parsed
 })
}
function parseLhmJson(tree){
 let cpu=null,gpu=null,cpuPrio=99,gpuPrio=99
 function walk(node,ctx=''){
  if(!node||typeof node!=='object')return
  const text=String(node.Text||'')
  const nextCtx=(ctx+' '+text).toLowerCase()
  const valStr=String(node.Value||'')
  const m=valStr.match(/([\d.]+)\s*°C/i)
  if(m){
   const v=Number(m[1])
   if(v>1&&v<130){
    const tl=text.toLowerCase()
    if(nextCtx.includes('ryzen')||nextCtx.includes('intel')||nextCtx.includes('cpu')||tl.includes('tctl')||tl.includes('tdie')||tl.includes('package')){
     const p=tl.includes('tctl')||tl.includes('tdie')||tl.includes('package')?1:tl.includes('average')?2:tl.includes('core')?3:4
     if(p<cpuPrio){cpuPrio=p;cpu=Math.round(v)}
    }else if(nextCtx.includes('nvidia')||nextCtx.includes('radeon')||nextCtx.includes('gpu')||tl.includes('gpu')){
     const p=tl.includes('core')?1:tl.includes('hot spot')?3:2
     if(p<gpuPrio){gpuPrio=p;gpu=Math.round(v)}
    }
   }
  }
  if(Array.isArray(node.Children)){
   for(const ch of node.Children)walk(ch,nextCtx)
  }
 }
 walk(tree,'')
 return cpu!==null||gpu!==null?{cpu,gpu,source:'LHM-HTTP'}:null
}
function pollLhmHttp(){
 return new Promise(resolve=>{
  const req=http.get('http://127.0.0.1:8085/data.json',{timeout:1200},res=>{
   if(res.statusCode!==200){res.resume();return resolve(null)}
   let raw=''
   res.setEncoding('utf8')
   res.on('data',c=>{if(raw.length<1048576)raw+=c})
   res.on('end',()=>{
    try{resolve(parseLhmJson(JSON.parse(raw)))}catch{resolve(null)}
   })
  })
  req.on('error',()=>resolve(null))
  req.on('timeout',()=>{req.destroy();resolve(null)})
 })
}
function pollTemp(){
 const interval=tempData.cpu!==null||tempData.gpu!==null?3000:15000
 if(tempBusy||Date.now()-tempRead<interval)return
 tempRead=Date.now();tempBusy=true
 execFile(helper,['cpu-temp'],{windowsHide:true,timeout:2200},async(err,stdout)=>{
  try{
   let parsed=null
   if(!err&&stdout){
    const j=JSON.parse(stdout)
    if(Number.isFinite(j.cpu)||Number.isFinite(j.gpu)){
     parsed={
      cpu:Number.isFinite(j.cpu)?Math.round(j.cpu):null,
      gpu:Number.isFinite(j.gpu)?Math.round(j.gpu):null,
      source:typeof j.source==='string'?j.source:null
     }
    }
   }
   if(!parsed||parsed.cpu===null){
    const httpRes=await pollLhmHttp()
    if(httpRes){
     parsed={
      cpu:httpRes.cpu??parsed?.cpu??null,
      gpu:parsed?.gpu??httpRes.gpu??null,
      source:httpRes.cpu!==null?httpRes.source:(parsed?.source||null)
     }
    }
   }
   if(parsed)tempData=parsed
  }catch{}
  finally{tempBusy=false}
 })
}

function poll(){
 pollGpu()
 pollTemp()
 pollNetProcs()
 pushHist(history.cpu,cpuLoad)
 const curGpu=gpuData||fallbackGpu
 if(curGpu&&Number.isFinite(curGpu.load))pushHist(history.gpu,curGpu.load)
 if(Number.isFinite(tempData.cpu))pushHist(history.cpuTemp,tempData.cpu)
 const gTemp=curGpu&&Number.isFinite(curGpu.temp)?curGpu.temp:tempData.gpu
 if(Number.isFinite(gTemp))pushHist(history.gpuTemp,gTemp)
}
function snapshot(){
 const totalMem=os.totalmem(),freeMem=os.freemem(),usedMem=Math.max(0,totalMem-freeMem)
 const ramPercent=Math.round(100*usedMem/Math.max(1,totalMem))
 const gpu=gpuData
  ?{...gpuData}
  :fallbackGpu
   ?{...fallbackGpu,temp:tempData.gpu??fallbackGpu.temp}
   :(tempData.gpu!==null?{name:'GPU',load:null,temp:tempData.gpu,vramUsedGb:null,vramTotalGb:null,vramPercent:null,fan:null,powerW:null,powerLimitW:null}:null)
 const cpuOverheat=Number.isFinite(tempData.cpu)&&tempData.cpu>=85
 const gpuOverheat=gpu&&Number.isFinite(gpu.temp)&&gpu.temp>=80
 return {
  cpu:{
   load:cpuLoad,
   model:cpuModel,
   threads:cpuThreads,
   clockGhz:cpuClockGhz,
   temp:tempData.cpu,
   tempSource:tempData.source
  },
  gpu,
  ram:{
   percent:ramPercent,
   usedGb:Number((usedMem/1073741824).toFixed(1)),
   totalGb:Number((totalMem/1073741824).toFixed(1))
  },
  disk:readDisk(),
  network:{...netData},
  procs:topProcs,
  overheat:{cpu:cpuOverheat,gpu:!!gpuOverheat,any:cpuOverheat||!!gpuOverheat},
  history:{
   cpu:history.cpu.slice(),
   gpu:history.gpu.slice(),
   cpuTemp:history.cpuTemp.slice(),
   gpuTemp:history.gpuTemp.slice()
  },
  time:Date.now()
 }
}

module.exports={poll,snapshot,parseNvidiaSmi,shortenCpu,shortenGpu,computeNetRate,parseLhmJson}
