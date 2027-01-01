const {chromium}=require('playwright'),check=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const home=fs.mkdtempSync(path.join(os.tmpdir(),'deck-test-'))
let server
async function restart(){
 await stop()
 // A separate loopback-only instance with synthetic usage, no personal CLI sessions.
 const fixture="const u=require('./usage');u.refresh=()=>{};require('./server')"
 server=spawn(process.execPath,['-e',fixture],{windowsHide:true,env:{...process.env,AI_DECK_TEST_HOME:home},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('test server failed')})])
}
async function stop(){
 if(server&&server.exitCode===null&&server.signalCode===null){
  const exit=once(server,'exit')
  server.kill()
  await exit
 }
}
async function run(){
 const browser=await chromium.launch({channel:'msedge'})
 const p=await browser.newPage({viewport:{width:1150,height:750}})
 p.setDefaultTimeout(6000)
 try{
  p.on('pageerror',console.error)
  await restart()
  await p.goto('http://127.0.0.1:43832')
  await p.waitForSelector('article')
  console.log(await p.locator('#cards .row b').allTextContents())
  await p.click('#edit')
  check.equal(await p.locator('[data-slot]').count(),6)
  await p.keyboard.press('Escape')
  await p.click('#phone')
  await p.click('#make')
  await p.waitForSelector('#scan img')
  const img=require('pngjs').PNG.sync.read(Buffer.from((await p.locator('#scan img').getAttribute('src')).split(',')[1],'base64'))
  const url=require('jsqr')(new Uint8ClampedArray(img.data),img.width,img.height).data
  const mobile=await browser.newPage({ignoreHTTPSErrors:true})
  mobile.setDefaultTimeout(6000)
  await mobile.goto(url)
  await mobile.waitForSelector('#keys button')
  const replay=await mobile.evaluate(async ticket=>(await fetch('/pair',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ticket})})).status,url.split('#')[1])
  check.equal(replay,403)
  for(const [width,height] of [[390,844],[844,390],[667,375]]){
   await mobile.setViewportSize({width,height})
   console.log(width,await mobile.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]))
  }
  const cookie=(await mobile.context().cookies()).find(c=>c.name==='__Host-deck')
  check.ok(cookie.secure&&cookie.httpOnly&&cookie.expires>Date.now()/1000)
  const file=path.join(home,'phone.dat')
  const saved=fs.readFileSync(file)
  check.ok(!saved.includes('PRIVATE KEY')&&!saved.includes(cookie.value))
  await stop()
  await mobile.waitForSelector('#status.off')
  await restart()
  await mobile.waitForSelector('#status:not(.off)',{timeout:12000})
  check.equal(await mobile.innerText('#status'),'PC 연결됨')
  await mobile.reload()
  await mobile.waitForSelector('#keys button')
  await p.click('#stop')
  await p.waitForSelector('dialog',{state:'hidden'})
  check.ok(!fs.existsSync(file))
  await restart()
  await p.reload()
  await p.waitForSelector('#keys button')
  check.equal(await p.innerText('#status'),'PC 온라인')
  console.log('Pairing survived restart and was removed on revoke')
  console.log('OK')
 }finally{
  await stop()
  fs.rmSync(home,{recursive:true,force:true})
  await browser.close()
 }
}
run().catch(e=>{console.error(e.message.split('https://')[0]);process.exitCode=1})
