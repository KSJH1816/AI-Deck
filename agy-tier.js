// Antigravity calls this only in the dashboard's temporary CLI session.
const crypto=require('node:crypto')
let input=''
process.stdin.setEncoding('utf8')
process.stdin.on('data',s=>input+=s)
process.stdin.on('end',()=>{
 try{
  const {email,plan_tier}=JSON.parse(input)
  if(!email||!plan_tier)return
  const account=crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
  const plan=Buffer.from(String(plan_tier)).toString('base64url')
  console.log('DECK_'+account+'_'+plan+'.')
 }catch{}
})
