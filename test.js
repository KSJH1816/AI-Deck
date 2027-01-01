const test=require('node:test'),assert=require('node:assert/strict')
const {parseAgy,parseCodex}=require('./usage')
test('account labels keep the full email on PC only',()=>{
 const {agyAccount,accountLabel}=require('./usage')
 const address='example42@gmail.com'
 assert.equal(agyAccount('Signed in as '+address+' (Google OAuth).'),address)
 assert.equal(agyAccount('Not signed in'),null)
 assert.equal(accountLabel(address,true),address)
 assert.equal(accountLabel(address,false),'exam•••42@gmail.com')
 assert.equal(accountLabel('ab@example.com',false),'•••@example.com')
 assert.equal(accountLabel(null,true),null)
})
test('Codex remaining and seconds',()=>{
 const [c]=parseCodex({primary:{usedPercent:100,windowDurationMins:300,resetsAt:10},secondary:{usedPercent:0,windowDurationMins:10080}})
 assert.deepEqual(c.limits,[{left:0,label:'5시간',reset:10000},{left:100,label:'주간',reset:null}])
})
test('Antigravity sort, missing data and model grouping',()=>{
 const [a,b]=parseAgy([{name:'Gemini Models',buckets:[{window:'weekly',remaining_fraction:.23},{window:'5h',remaining_fraction:0}]},{name:'Claude and GPT models',buckets:[{window:'5h'}]}])
 assert.deepEqual(a.limits.map(x=>x.left),[0,23])
 assert.equal(b.title,'Claude + GPT')
 assert.equal(b.limits.length,0)
})
test('Windows desktop check and unknown action rejection',()=>{
 const run=k=>require('node:child_process').spawnSync('./DeckAction.exe',[k]).status
 assert.equal(run('check'),0)
 assert.equal(run('invalid'),2)
})
test('shortcut presets, legacy storage and allowlist',()=>{
 const {valid,restore,defaults,actions}=require('./shortcuts')
 const fs=require('node:fs')
 const source=fs.readFileSync('DeckAction.cs','utf8')
 assert.equal(defaults.length,9)
 assert.ok(defaults.every(valid))
 const old=['note','up','code','mute','play','folder']
 assert.deepEqual(restore(old),[old,...defaults.slice(1)])
 assert.deepEqual(restore([old,...defaults.slice(1,8)]),[old,...defaults.slice(1)])
 assert.equal(valid(['bad',...old.slice(1)]),false)
 assert.equal(valid(['__proto__',...old.slice(1)]),false)
 for(const [key,[,icon]] of Object.entries(actions)){
  assert.ok(source.includes('case "'+key+'":'),key)
  assert.ok(fs.existsSync('node_modules/lucide-static/icons/'+icon+'.svg'),icon)
 }
})
test('subscription labels distinguish free, paid and unavailable tiers',()=>{
 const {planName}=require('./usage')
 assert.equal(planName('free'),'무료 계정')
 assert.equal(planName('plus'),'Plus')
 assert.equal(planName('Google AI Pro'),'Google AI Pro')
 assert.equal(planName('unknown'),null)
 assert.equal(planName(undefined),null)
})
test('Antigravity snapshot cache persists accounts, masks phone data and supports labels/removal',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-agy-test-'))
 try{
  usage.init(tmp)
  const g1=[{title:'Gemini',sub:'Antigravity',limits:[{label:'5시간',left:80,reset:Date.now()+3600000}]},{title:'Claude + GPT',sub:'Antigravity',limits:[{label:'5시간',left:70,reset:Date.now()+3600000}]}]
  const g2=[{title:'Gemini',sub:'Antigravity',limits:[{label:'5시간',left:40,reset:Date.now()+3600000}]},{title:'Claude + GPT',sub:'Antigravity',limits:[{label:'5시간',left:55,reset:Date.now()+3600000}]}]
  assert.equal(usage.recordAgySnapshot({account:'first.user@gmail.com',plan:'Google AI Pro',cards:g1,time:1000,live:true}),true)
  assert.equal(usage.recordAgySnapshot({account:'second.user@gmail.com',plan:'free',cards:g2,time:2000,live:true}),true)
  const id1=usage.agyId('first.user@gmail.com'),id2=usage.agyId('second.user@gmail.com')
  assert.ok(!id1.includes('first.user')&&!id2.includes('second.user'))
  assert.equal(usage.setAccountLabel('agy',id1,'메인'),true)
  assert.equal(usage.setAccountLabel('agy',id2,'부계정'),true)
  const pcGroups=usage.accountGroups(true)
  assert.equal(pcGroups.agy.length,2)
  assert.equal(pcGroups.agy[0].account,'first.user@gmail.com')
  assert.equal(pcGroups.agy[0].cached,true)
  assert.equal(pcGroups.agy[0].live,false)
  assert.equal(pcGroups.agy[0].label,'메인')
  assert.equal(pcGroups.agy[1].account,'second.user@gmail.com')
  assert.equal(pcGroups.agy[1].live,true)
  assert.equal(pcGroups.agy[1].cached,false)
  assert.equal(pcGroups.agy[1].plan,'무료 계정')
  const phoneJson=JSON.stringify(usage.accountGroups(false))
  assert.ok(!phoneJson.includes('first.user@gmail.com')&&!phoneJson.includes('second.user@gmail.com'))
  // Reload from disk and verify persistence
  usage.init(tmp)
  const reloaded=usage.accountGroups(true).agy
  assert.equal(reloaded.length,2)
  assert.equal(reloaded[0].label,'메인')
  assert.equal(reloaded[1].label,'부계정')
  assert.equal(usage.removeAgyAccount(id1),true)
  assert.equal(usage.accountGroups(true).agy.length,1)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('Codex isolated profiles load safely, reject invalid IDs and protect default profile',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-codex-test-'))
 try{
  const extraDir=path.join(tmp,'codex-profiles','p_work01')
  fs.mkdirSync(extraDir,{recursive:true})
  fs.writeFileSync(path.join(tmp,'codex-profiles.json'),JSON.stringify({
   defaultLabel:'메인',
   profiles:[
    {id:'p_work01',label:'업무',account:'work.dev@example.com'},
    {id:'../escape',label:'bad',account:'bad@example.com'},
    {id:'p_missing',label:'gone',account:'gone@example.com'}
   ]
  }))
  usage.init(tmp)
  const pcCodex=usage.accountGroups(true).codex
  assert.equal(pcCodex.length,2)
  assert.equal(pcCodex[0].id,'codex:default')
  assert.equal(pcCodex[0].label,'메인')
  assert.equal(pcCodex[1].id,'codex:p_work01')
  assert.equal(pcCodex[1].label,'업무')
  assert.equal(pcCodex[1].account,'work.dev@example.com')
  const phoneJson=JSON.stringify(usage.accountGroups(false).codex)
  assert.ok(!phoneJson.includes('work.dev@example.com'))
  assert.equal(usage.removeCodexProfile('codex:default'),false)
  assert.equal(usage.setAccountLabel('codex','codex:p_work01','회사'),true)
  assert.equal(usage.accountGroups(true).codex[1].label,'회사')
  assert.equal(usage.removeCodexProfile('codex:p_work01'),true)
  assert.equal(fs.existsSync(extraDir),false)
  assert.equal(usage.accountGroups(true).codex.length,1)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('sysmon parses nvidia-smi output and shortens hardware model names',()=>{
 const {parseNvidiaSmi,shortenCpu,shortenGpu,snapshot}=require('./sysmon')
 assert.equal(shortenCpu('AMD Ryzen 9 5900X 12-Core Processor'),'Ryzen 9 5900X')
 assert.equal(shortenCpu('Intel(R) Core(TM) i7-13700K CPU @ 3.40GHz'),'Core i7-13700K')
 assert.equal(shortenGpu('NVIDIA GeForce RTX 3080'),'RTX 3080')
 const parsed=parseNvidiaSmi('NVIDIA GeForce RTX 3080, 14, 53, 2048, 10240, 48, 65.4, 370.0\n')
 assert.deepEqual(parsed,{name:'RTX 3080',load:14,temp:53,vramUsedGb:2,vramTotalGb:10,vramPercent:20,fan:48,powerW:65,powerLimitW:370})
 const partial=parseNvidiaSmi('NVIDIA GeForce GTX 1650, [N/A], 44, 512, 4096, [Not Supported], [N/A], [N/A]')
 assert.equal(partial.load,null)
 assert.equal(partial.temp,44)
 assert.equal(partial.fan,null)
 const snap=snapshot()
 assert.ok(Number.isFinite(snap.cpu.load)&&Number.isFinite(snap.ram.percent)&&snap.ram.totalGb>0)
})
test('refresh interval validates allowlist and persists across init',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-refresh-test-'))
 try{
  usage.init(tmp)
  assert.equal(usage.getRefreshInterval(),300)
  assert.equal(usage.setRefreshInterval(10),false)
  assert.equal(usage.setRefreshInterval(999),false)
  assert.equal(usage.getRefreshInterval(),300)
  assert.equal(usage.setRefreshInterval(60),true)
  assert.equal(usage.getRefreshInterval(),60)
  usage.init(tmp)
  assert.equal(usage.getRefreshInterval(),60)
  assert.equal(usage.setRefreshInterval(1800),true)
  usage.init(tmp)
  assert.equal(usage.getRefreshInterval(),1800)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('Claude Code status-line parser and snapshot reader work safely',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const {parseClaudeCode}=require('./providers/claude-code')
 const usage=require('./usage')
 const parsed=parseClaudeCode({
  email:'dev@example.com',
  plan:'Max 5x',
  rate_limits:{five_hour:{used_percentage:28,resets_at:1800000000},seven_day:{used_percentage:45,resets_at:1800500000}},
  updated_at:1799999000000
 })
 assert.equal(parsed.title,'Claude Code')
 assert.deepEqual(parsed.limits,[{label:'5시간',left:72,reset:1800000000000},{label:'주간',left:55,reset:1800500000000}])
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-cc-test-'))
 try{
  fs.writeFileSync(path.join(tmp,'claude-code-usage.json'),JSON.stringify({
   email:'dev@example.com',plan:'Pro',rate_limits:{five_hour:{used_percentage:20,resets_at:1800000000}}
  }))
  usage.init(tmp)
  const pc=usage.accountGroups(true).claudeCode
  const phone=usage.accountGroups(false).claudeCode
  assert.equal(pc.account,'dev@example.com')
  assert.equal(phone.account,'d•••@example.com')
  assert.equal(pc.limits[0].left,80)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('custom shortcut validator enforces http/https URLs and safe local paths',()=>{
 const os=require('node:os'),path=require('node:path')
 const {validateCustomShortcut,mergeActions}=require('./shortcuts')
 assert.ok(validateCustomShortcut({title:'Bad',kind:'url',target:'javascript:alert(1)'}).error)
 assert.ok(validateCustomShortcut({title:'Bad',kind:'url',target:'file:///C:/Windows/win.ini'}).error)
 assert.ok(validateCustomShortcut({title:'Bad',kind:'path',target:'C:\\nonexistent_path_xyz_123'}).error)
 const okUrl=validateCustomShortcut({title:'Docs',icon:'bookmark',kind:'url',target:'https://example.com/docs'})
 assert.ok(okUrl.item&&okUrl.item.id.startsWith('custom_'))
 const okDir=validateCustomShortcut({title:'Temp',icon:'folder-open',kind:'path',target:os.tmpdir()})
 assert.ok(okDir.item&&okDir.item.target===path.resolve(os.tmpdir()))
 const merged=mergeActions([okUrl.item,okDir.item])
 assert.deepEqual(merged[okUrl.item.id],['Docs','bookmark','사용자'])
})
test('brand-icons covers every built-in shortcut and matches common URLs',()=>{
 const {actions}=require('./shortcuts')
 const {BRAND_SVGS,brandForUrl}=require('./brand-icons')
 for(const key of Object.keys(actions)){
  if(key==='mic')continue
  assert.ok(typeof BRAND_SVGS[key]==='string'&&BRAND_SVGS[key].startsWith('<svg'),key)
 }
 assert.ok(brandForUrl('https://www.youtube.com/watch?v=123')?.startsWith('<svg'))
 assert.ok(brandForUrl('https://github.com/openai/codex')?.startsWith('<svg'))
 assert.equal(brandForUrl('https://unknown-site.invalid'),null)
})
test('free accounts suppress remaining limits while paid accounts keep quotas',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 assert.equal(usage.planTier('무료 계정'),'free')
 assert.equal(usage.planTier('Free'),'free')
 assert.equal(usage.planTier('Google AI Free'),'free')
 assert.equal(usage.planTier('Plus'),'paid')
 assert.equal(usage.planTier('Google AI Pro'),'paid')
 assert.equal(usage.planTier('SuperGrok'),'paid')
 assert.equal(usage.planTier('미확인'),'unknown')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-tier-test-'))
 try{
  usage.init(tmp)
  const sample=[{title:'Gemini',sub:'Antigravity',limits:[{label:'5시간',left:80,reset:Date.now()+3600000}]}]
  usage.recordAgySnapshot({account:'paid@example.com',plan:'Google AI Pro',cards:sample,time:1000,live:true})
  usage.recordAgySnapshot({account:'free@example.com',plan:'free',cards:sample,time:2000,live:true})
  const agy=usage.accountGroups(true).agy
  assert.equal(agy[0].isFree,false)
  assert.equal(agy[0].cards[0].limits.length,1)
  assert.equal(agy[1].isFree,true)
  assert.equal(agy[1].cards[0].limits.length,0)
  // Claude Code free account also suppresses limits
  fs.writeFileSync(path.join(tmp,'claude-code-usage.json'),JSON.stringify({
   email:'free@example.com',plan:'free',rate_limits:{five_hour:{used_percentage:10,resets_at:1800000000}}
  }))
  const ccFree=usage.accountGroups(true).platforms.find(p=>p.id==='claude')
  assert.equal(ccFree.isFree,true)
  assert.equal(ccFree.limits.length,0)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('Copilot, Cursor parsers and unified platform plans persistence',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 const cpPaid=usage.parseCopilot({
  copilot_plan:'individual',
  quota_reset_date_utc:'2027-02-01T00:00:00Z',
  quota_snapshots:{premium_interactions:{percent_remaining:73.5,entitlement:300,remaining:220}}
 },'@octocat')
 assert.equal(cpPaid.plan,'Pro')
 assert.equal(cpPaid.limits[0].left,73.5)
 const cpFree=usage.parseCopilot({copilot_plan:'copilot_free',quota_snapshots:{premium_interactions:{percent_remaining:50}}})
 assert.equal(cpFree.plan,'무료 계정')
 const curPro=usage.parseCursorRows([
  {key:'cursorAuth/stripeMembershipType',value:'pro_plus'},
  {key:'cursorAuth/stripeSubscriptionStatus',value:'active'},
  {key:'cursorAuth/cachedEmail',value:'dev@example.com'}
 ])
 assert.equal(curPro.plan,'Pro+')
 assert.equal(curPro.account,'dev@example.com')
 const curCanceled=usage.parseCursorRows([
  {key:'cursorAuth/stripeMembershipType',value:'pro'},
  {key:'cursorAuth/stripeSubscriptionStatus',value:'canceled'}
 ])
 assert.equal(curCanceled.plan,'무료 계정')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-plans-test-'))
 try{
  fs.writeFileSync(path.join(tmp,'claude-plan.json'),JSON.stringify({plan:'Max 5x'}))
  usage.init(tmp)
  assert.equal(usage.getPlatformPlans().claude,'Max 5x')
  assert.equal(usage.setPlatformPlan('grok','SuperGrok'),true)
  assert.equal(usage.setPlatformPlan('perplexity','무료 계정'),true)
  assert.equal(usage.setPlatformPlan('grok','InvalidPlan'),false)
  usage.init(tmp)
  const plats=usage.accountGroups(true).platforms
  assert.equal(plats.find(p=>p.id==='grok').plan,'SuperGrok')
  assert.equal(plats.find(p=>p.id==='grok').isFree,false)
  assert.equal(plats.find(p=>p.id==='perplexity').plan,'무료 계정')
  assert.equal(plats.find(p=>p.id==='perplexity').isFree,true)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
test('Stream Deck Studio custom types, hotkeys, colors, emoji icons and dynamic pages',()=>{
 const {validateHotkey,validateCustomShortcut,restoreDeck,defaults,names,KEY_COLORS}=require('./shortcuts')
 const {emojiTileSvg,brandForUrl}=require('./brand-icons')
 // Hotkey validation & normalization
 assert.equal(validateHotkey('ctrl+shift+p'),'Ctrl+Shift+P')
 assert.equal(validateHotkey('  f5 '),'F5')
 assert.equal(validateHotkey('win+alt+space'),'Win+Alt+Space')
 assert.equal(validateHotkey('ctrl+alt+del'),null)
 assert.equal(validateHotkey('ctrl+alt+delete'),null)
 assert.equal(validateHotkey('ctrl+badkey'),null)
 assert.equal(validateHotkey('ctrl+'),null)
 // Hotkey custom shortcut with color + emoji
 const hk=validateCustomShortcut({title:'커맨드',kind:'hotkey',target:'ctrl+shift+p',color:'purple',emoji:'⚡'})
 assert.ok(hk.item&&hk.item.target==='Ctrl+Shift+P'&&hk.item.color==='purple'&&hk.item.emoji==='⚡')
 assert.ok(validateCustomShortcut({title:'Danger',kind:'hotkey',target:'Ctrl+Alt+Del'}).error)
 // Text paste snippet
 const txt=validateCustomShortcut({title:'깃 상태',kind:'text',target:'git status',autoPaste:true,color:'green'})
 assert.ok(txt.item&&txt.item.autoPaste===true&&txt.item.target==='git status')
 assert.ok(validateCustomShortcut({title:'빈값',kind:'text',target:'   '}).error)
 // Multi-action (2-6 steps, disallow nested multi or mic)
 const existingMap={[hk.item.id]:hk.item,[txt.item.id]:txt.item}
 const ma=validateCustomShortcut({title:'개발 시작',kind:'multi',steps:['code','terminal',hk.item.id],color:'blue'},existingMap)
 assert.ok(ma.item&&ma.item.steps.length===3)
 existingMap[ma.item.id]=ma.item
 assert.ok(validateCustomShortcut({title:'하나만',kind:'multi',steps:['code']},existingMap).error)
 assert.ok(validateCustomShortcut({title:'중첩금지',kind:'multi',steps:['code',ma.item.id]},existingMap).error)
 assert.ok(validateCustomShortcut({title:'마이크금지',kind:'multi',steps:['code','mic']},existingMap).error)
 // Dynamic deck restore (legacy array & custom named pages up to 16)
 const legacyDeck=restoreDeck([defaults[0]])
 assert.equal(legacyDeck.pages.length,defaults.length)
 assert.equal(legacyDeck.names.length,names.length)
 const customDeck=restoreDeck({
  names:['작업','게임 & OTT'],
  pages:[['code','terminal','docker','github','chat','play'],['steam','netflix','discord','spotify','mute','lockpc']]
 })
 assert.equal(customDeck.pages.length,2)
 assert.deepEqual(customDeck.names,['작업','게임 & OTT'])
 assert.equal(customDeck.pages[1][0],'steam')
 // Emoji tile SVG, customTileSvg with real Lucide license comment & newly added web brands
 const {customTileSvg}=require('./brand-icons')
 const rocketRaw=require('node:fs').readFileSync('node_modules/lucide-static/icons/rocket.svg','utf8')
 const rocketTile=customTileSvg('rocket',rocketRaw,'blue')
 assert.ok(rocketTile.startsWith('<svg')&&!rocketTile.includes('<!--')&&rocketTile.indexOf('<svg',1)===-1&&rocketTile.includes('stroke="#ffffff"'))
 assert.ok(KEY_COLORS.includes('purple'))
 assert.ok(emojiTileSvg('⚡','purple').startsWith('<svg'))
 assert.ok(brandForUrl('https://www.netflix.com/browse')?.startsWith('<svg'))
 assert.ok(brandForUrl('https://chzzk.naver.com/live')?.startsWith('<svg'))
})
test('multi-device pairing store, flexible grids, auto-switch apps, preset packs and net rate',()=>{
 const {normalizeRecord,digest,accepts}=require('./pairing')
 const {GRID_SIZES,resizePage,normalizeApps,restoreDeck,PRESET_PACKS,valid}=require('./shortcuts')
 const {computeNetRate}=require('./sysmon')
 // Multi-device pairing + legacy migration
 const tok1='a'.repeat(48),tok2='b'.repeat(48)
 const legacy=normalizeRecord({ip:'192.168.0.2',tls:{cert:'c',key:'k'},hash:digest(tok1),until:Date.now()+10000})
 assert.equal(legacy.devices.length,1)
 assert.equal(legacy.devices[0].allowControl,true)
 assert.ok(accepts(legacy.devices,'__Host-deck='+tok1))
 assert.equal(accepts(legacy.devices,'__Host-deck='+tok2),null)
 const multi=normalizeRecord({
  ip:'192.168.0.2',tls:{cert:'c',key:'k'},until:Date.now()+10000,
  devices:[
   {id:'d1',name:'Fold',hash:digest(tok1),allowControl:true},
   {id:'d2',name:'iPad',hash:digest(tok2),allowControl:false}
  ]
 })
 assert.equal(accepts(multi.devices,'__Host-deck='+tok2)?.allowControl,false)
 // Flexible grids (6, 8, 12, 15) & auto-switch apps
 assert.deepEqual(GRID_SIZES,[6,8,12,15])
 const row15=resizePage(['code','terminal','docker','github','chat','play'],15,'개발')
 assert.equal(row15.length,15)
 assert.equal(valid(row15),true)
 const deck12=restoreDeck({names:['개발'],pages:[resizePage(['code','terminal','docker','github','chat','play'],12,'개발')],gridSize:12,apps:[['Code.exe','Cursor','Code']]})
 assert.equal(deck12.gridSize,12)
 assert.deepEqual(deck12.apps[0],['Code','Cursor'])
 assert.deepEqual(normalizeApps('Code.exe, Unity.exe, bad/name!'),['Code','Unity','badname'])
 assert.ok(PRESET_PACKS.length>=3&&PRESET_PACKS.every(p=>p.keys.length===15&&valid(p.keys)))
 // Network Mbps rate computation & LHM HTTP JSON parser
 const {parseLhmJson}=require('./sysmon')
 const rate=computeNetRate({rxBytes:1000000,txBytes:500000,time:1000},2250000,750000,3000)
 assert.equal(rate.rxMbps,5)
 assert.equal(rate.txMbps,1)
 const lhm=parseLhmJson({
  Text:'PC',Children:[
   {Text:'AMD Ryzen 9 5900X',Children:[{Text:'Temperatures',Children:[{Text:'Core (Tctl/Tdie)',Value:'54.3 °C'}]}]},
   {Text:'NVIDIA GeForce RTX 3080',Children:[{Text:'Temperatures',Children:[{Text:'GPU Core',Value:'49.0 °C'}]}]}
  ]
 })
 assert.deepEqual(lhm,{cpu:54,gpu:49,source:'LHM-HTTP'})
})
test('AI quota history tracks sparklines and estimates burn-rate ETA safely across resets',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const usage=require('./usage')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'deck-hist-test-'))
 try{
  usage.init(tmp)
  const t0=1700000000000
  // Simulated reset jump earlier (20 -> 100), then steady 20%/hr burn (100 -> 80 -> 60 over 2h)
  usage.recordHistoryPoint('codex:default',20,t0-3*3600000)
  usage.recordHistoryPoint('codex:default',100,t0-2*3600000)
  usage.recordHistoryPoint('codex:default',80,t0-3600000)
  usage.recordHistoryPoint('codex:default',60,t0)
  const res=usage.analyzeHistory('codex:default',60,t0+5*3600000,t0)
  assert.deepEqual(res.spark,[20,100,80,60])
  assert.equal(res.burnPerHour,20)
  assert.equal(res.etaMs,3*3600000) // 60% / 20%/hr = 3h (before 5h reset)
  // If reset arrives sooner (2h) than depletion (3h), etaMs should be null
  const resetFirst=usage.analyzeHistory('codex:default',60,t0+2*3600000,t0)
  assert.equal(resetFirst.etaMs,null)
 }finally{
  usage.init(null)
  fs.rmSync(tmp,{recursive:true,force:true})
 }
})
