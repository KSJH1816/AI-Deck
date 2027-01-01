const fs=require('node:fs')
const path=require('node:path')

function normalizeCursorPlan(raw){
 if(typeof raw!=='string')return null
 const s=raw.trim().toLowerCase()
 if(!s)return null
 if(s==='free'||s==='free_trial')return '무료 계정'
 if(s==='pro')return 'Pro'
 if(s==='pro_plus'||s==='pro+')return 'Pro+'
 if(s==='ultra')return 'Ultra'
 if(s==='business'||s==='team')return 'Business'
 if(s==='enterprise')return 'Enterprise'
 return raw.trim().replace(/[_-]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
}

function cursorDbPath(){
 const appData=process.env.APPDATA
 if(!appData)return null
 return path.join(appData,'Cursor','User','globalStorage','state.vscdb')
}

function parseCursorRows(rows){
 const map={}
 for(const r of rows||[]){
  if(r&&typeof r.key==='string')map[r.key]=r.value
 }
 const rawPlan=map['cursorAuth/stripeMembershipType']
 const email=typeof map['cursorAuth/cachedEmail']==='string'&&map['cursorAuth/cachedEmail'].includes('@')
  ?map['cursorAuth/cachedEmail'].trim():null
 const status=typeof map['cursorAuth/stripeSubscriptionStatus']==='string'?map['cursorAuth/stripeSubscriptionStatus'].trim().toLowerCase():null
 let plan=normalizeCursorPlan(rawPlan)
 if(status==='canceled'||status==='unpaid')plan='무료 계정'
 return {
  id:'cursor',
  title:'Cursor',
  sub:'Anysphere',
  account:email,
  plan,
  installed:true,
  limits:[]
 }
}

function readCursor(dbPath=cursorDbPath()){
 if(!dbPath||!fs.existsSync(dbPath))return {installed:false}
 try{
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync(dbPath,{readOnly:true})
  try{
   const rows=db.prepare("SELECT key, value FROM ItemTable WHERE key IN ('cursorAuth/stripeMembershipType','cursorAuth/stripeSubscriptionStatus','cursorAuth/cachedEmail')").all()
   return parseCursorRows(rows)
  }finally{db.close()}
 }catch{
  return {id:'cursor',title:'Cursor',sub:'Anysphere',account:null,plan:null,installed:true,limits:[]}
 }
}

module.exports={normalizeCursorPlan,parseCursorRows,readCursor}
