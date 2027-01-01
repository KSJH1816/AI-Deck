const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')

function isCommandOnPath(name){
 try{
  const out=execFileSync('where.exe',[name],{encoding:'utf8',windowsHide:true,timeout:2000})
  return !!out.trim()
 }catch{return false}
}

function readGeminiCli(){
 const home=process.env.USERPROFILE||process.env.HOME||''
 const settingsPath=path.join(home,'.gemini','settings.json')
 const installed=isCommandOnPath('gemini')||fs.existsSync(settingsPath)
 if(!installed)return {installed:false}
 let plan=null,authType=null
 try{
  const s=JSON.parse(fs.readFileSync(settingsPath,'utf8'))
  authType=s?.security?.auth?.selectedType||s?.selectedAuthType||null
  if(typeof authType==='string'){
   const a=authType.toLowerCase()
   if(a.includes('api-key')||a.includes('vertex'))plan='API / Paid'
  }
 }catch{}
 return {
  id:'gemini-cli',
  title:'Gemini CLI',
  sub:'Google',
  account:null,
  plan,
  authType,
  installed:true,
  limits:[]
 }
}

function readWindsurf(){
 const appData=process.env.APPDATA||''
 const localAppData=process.env.LOCALAPPDATA||''
 const installed=fs.existsSync(path.join(appData,'Windsurf'))||fs.existsSync(path.join(localAppData,'Programs','Windsurf'))||isCommandOnPath('windsurf')
 if(!installed)return {installed:false}
 return {
  id:'windsurf',
  title:'Windsurf',
  sub:'Codeium',
  account:null,
  plan:null,
  installed:true,
  limits:[]
 }
}

module.exports={readGeminiCli,readWindsurf}
