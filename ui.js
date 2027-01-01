const $=q=>document.querySelector(q),dialog=$('dialog'),panel=$('#panel')
let state,timer,last='',online=false,reading=false
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let lang='ko'
try{
 const savedLang=localStorage.getItem('deck.lang')
 if(savedLang==='en'||savedLang==='ko')lang=savedLang
 else if(navigator.language&&!navigator.language.toLowerCase().startsWith('ko'))lang='en'
}catch{}
const EN={
 connecting:'Connecting',pcOnline:'PC Online',pcConnected:'PC Connected',phoneConnected:'Phone Connected',
 phonePaired:'Phone Paired',checkReg:'Check Pairing',qrNeeded:'Scan QR Again',offline:'Disconnected',
 accounts:'Accounts',screen:'Display',phone:'Phone',edit:'Edit Keys',fullscreen:'Fullscreen',
 exitFull:'Exit Fullscreen',compact:'Compact View',exitCompact:'Exit Compact',
 micOn:'Mic On',micOff:'Mic Muted',micChecking:'Mic…',micMute:'Mute Microphone',micUnmute:'Unmute Microphone',micUnknown:'Default microphone unavailable',
 micMutedToast:'Microphone muted',micUnmutedToast:'Microphone unmuted',micCheckToast:'Check default microphone',micFailToast:'Could not toggle microphone',
 screenLayout:'Screen Layout',screenSub:'Choose exactly 2 of 3 panels for compact screens.',
 panelWarn:'Only 2 panels can be selected. Uncheck one first.',panelMore:'Select {n} more to apply.',
 panelPc:'PC Resources · Temp',panelPcShort:'PC Stats',panelPcDesc:'CPU · GPU · Temp · RAM · Disk',
 panelAi:'AI Quotas',panelAiShort:'AI',panelAiDesc:'Remaining quotas · resets · plans',
 panelKeys:'Shortcuts',panelKeysShort:'Shortcuts',panelKeysDesc:'9 pages · 70+ one-tap PC actions',
 topSlot:'Top',bottomSlot:'Bottom',moveUp:'Move {name} to top',
 comboKeysAi:'Shortcuts + AI',comboPcAi:'PC + AI',comboKeysPc:'Shortcuts + PC',
 visibleAi:'Visible AI Cards',allAi:'Show All AI',done:'Done',keepOneAi:'Uncheck AI in Screen Layout to hide AI.',
 refreshTitle:'AI Resource Refresh Interval',refreshSub:'Auto-refresh interval for AI quotas while open. PC hardware updates live.',
 refreshToast:'AI refresh interval: ',refreshFail:'Failed to save interval',
 dockedTitle:'Docked Mode',wakeLock:'Keep Screen On',wakeOn:'Screen Wake Lock enabled',wakeOff:'Screen Wake Lock disabled',wakeUnsupported:'Wake Lock not supported in this browser',
 oledDim:'OLED Night Dim',dimOn:'OLED Night Dim enabled',dimOff:'OLED Night Dim disabled',
 langTitle:'Language',gaugeTitle:'Gauge Style',gaugeSub:'Auto uses bars on phones and theme gauges on larger screens.',
 themeTitle:'Theme',auto:'Auto',ring:'Ring',bar:'Bar',
 updated:'Updated',checking:'Checking…',checkLink:'Check CLI login',stale:'Stale',cached:'Cached',
 fail:'Lookup failed',relogin:'Re-login needed',resetMissing:'Reset time unavailable',resetPending:'Waiting for reset',
 accChecking:'Checking account',accUnknown:'Account unavailable',planUnknown:'Plan unknown',
 extraLimit:'Additional',usage:'Usage',memory:'Memory',temp:'Temp',tempMissing:'No temp',tempSensorOff:'No CPU temp sensor',
 lhmHint:'Shows with LHM',gpuMissing:'No GPU sensor',gpuNeed:'NVIDIA / sensor needed',freeLabel:'Free',diskLabel:'Disk',
 threads:'T',usedSuffix:'used',
 keysEditTitle:'Edit Shortcuts',keysEditSub:'Pick a slot, then choose or add an action.',searchPlaceholder:'Search action or category',
 noResults:'No matching actions.',save:'Save',saved:'Saved',saveFail:'Save failed',
 customTitle:'Add Custom Shortcut',customName:'Label (e.g. Docs)',customUrl:'https://example.com',customPath:'C:\\Path\\To\\Folder or App.exe',
 customAdd:'Add',customAdded:'Custom shortcut added',customRemoved:'Custom shortcut removed',
 customTypeUrl:'Web URL',customTypePath:'Folder / App',
 reqDone:'Action sent',reqFail:'Check PC lock state or app installation',reqErr:'Could not verify action',
 pagesTitle:'Shortcut Pages',pagesSub:'You can also swipe left or right across the buttons.',
 desktopSetting:'Claude Desktop Plan · Manual',desktopNote:'Manual · quota not linked',
 cooldown:'Wait {s}s before refreshing again',
 '기본':'Home','AI':'AI','개발':'Dev','폴더':'Folders','미디어':'Media','창 관리':'Windows','설정':'Settings','웹':'Web','메신저':'Chat','사용자':'Custom',
 '5시간':'5h','주간':'Weekly','무료 계정':'Free','미확인':'Unset','프리미엄':'Premium','채팅':'Chat',
 freeAccount:'Free Account',quotaUnavailable:'Quota Unavailable',paidNoApi:'Paid · No local quota API',
 paidBadge:'Paid Plan',choosePlanHint:'Set Free / Paid plan in Display settings',
 aiPlatformsTitle:'AI Platforms & Plans',defaultAi:'Defaults Only',installedTag:'Installed',autoTag:'Auto'
}
function t(ko,enKey){
 if(lang==='ko')return ko
 return Object.hasOwn(EN,enKey??ko)?EN[enKey??ko]:ko
}
const EN_ACTIONS={
 code:'VS Code',folder:'Explorer',kakao:'KakaoTalk',play:'Play / Pause',next:'Next Track',mute:'Mute',
 calc:'Calculator',note:'Notepad',paint:'Paint',discord:'Discord',chatapp:'ChatGPT App',agy:'Antigravity',
 claude:'Claude',gemini:'Gemini',chat:'ChatGPT Web',perplexity:'Perplexity',studio:'AI Studio',notebook:'NotebookLM',
 unity:'Unity Hub',terminal:'Terminal',github:'GitHub',project:'Workspace',tasks:'Task Mgr',npm:'npm',stack:'Stack Overflow',mdn:'MDN',
 desktop:'Desktop',downloads:'Downloads',docs:'Documents',pictures:'Pictures',movies:'Videos',music:'Music',computer:'This PC',recent:'Recent',
 prev:'Previous',down:'Vol −',up:'Vol +',stopmedia:'Stop',mixer:'Vol Mixer',mic:'Mic Mute',
 showdesk:'Desktop',overview:'Task View',left:'Snap Left',right:'Snap Right',max:'Maximize',min:'Minimize',capture:'Snip',emoji:'Emoji',search:'Search',
 settings:'Settings',display:'Display',sound:'Sound',bluetooth:'Bluetooth',network:'Network',storage:'Storage',power:'Power',updates:'Updates',mouse:'Mouse',
 google:'Google',youtube:'YouTube',gmail:'Gmail',drive:'Drive',calendar:'Calendar',naver:'Naver',map:'Maps',translate:'Translate',notion:'Notion',
 slack:'Slack',teams:'Teams',meet:'Meet'
}
function actionTitle(id,fallback){return lang==='en'&&EN_ACTIONS[id]?EN_ACTIONS[id]:fallback}
function pageName(name){return t(name,name)}
function limitLabel(label){
 if(lang!=='en')return label
 if(label==='주간')return 'Weekly'
 if(label.endsWith('시간'))return label.replace('시간','h')
 if(label.endsWith('분'))return label.replace('분','m')
 return label
}
let wakeSentinel=null,wakeEnabled=false,dimEnabled=false
try{
 wakeEnabled=localStorage.getItem('deck.wakelock')==='1'
 dimEnabled=localStorage.getItem('deck.dim')==='1'
}catch{}
function applyDim(){document.body.classList.toggle('dim-mode',dimEnabled)}
async function syncWakeLock(announce=false){
 if(!wakeEnabled){
  if(wakeSentinel){try{await wakeSentinel.release()}catch{};wakeSentinel=null}
  if(announce)toast(t('화면 켜짐 유지 해제','wakeOff'))
  return
 }
 if(!('wakeLock' in navigator)){
  wakeEnabled=false
  try{localStorage.removeItem('deck.wakelock')}catch{}
  if(announce)toast(t('이 브라우저는 화면 켜짐 유지를 지원하지 않습니다','wakeUnsupported'))
  return
 }
 if(document.hidden||wakeSentinel)return
 try{
  wakeSentinel=await navigator.wakeLock.request('screen')
  wakeSentinel.addEventListener('release',()=>{wakeSentinel=null})
  if(announce)toast(t('화면 켜짐 유지 켜짐','wakeOn'))
 }catch{
  if(announce)toast(t('이 브라우저는 화면 켜짐 유지를 지원하지 않습니다','wakeUnsupported'))
 }
}
function applyLangStatic(){
 document.documentElement.lang=lang
 $('#accounts span').textContent=t('계정','accounts')
 $('#theme span').textContent=t('화면','screen')
 $('#edit span').textContent=t('버튼 편집','edit')
 $('#phone').innerHTML='<i data-i="qr-code"></i>'+esc(t('폰 연결','phone'))
 applyPanels()
 syncFull()
 applyDim()
 icons()
}
function icons(){document.querySelectorAll('[data-i]').forEach(i=>i.style.maskImage='url(/'+i.dataset.i+'.svg)')}
function toast(msg){clearTimeout(timer);$('output').textContent=msg;timer=setTimeout(()=>$('output').textContent='',2800)}
async function api(url,data={}){
 const r=await fetch('/'+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
function left(x){return !x||x.reset&&x.reset<=Date.now()?null:Math.min(100,Math.max(0,x.left))}
function percent(x){const v=left(x);return v===null?'—':v>0&&v<1?'<1%':Math.round(v)+'%'}
function reset(x){
 if(!x?.reset)return t('초기화 시간 미제공','resetMissing')
 const m=Math.ceil((x.reset-Date.now())/60000)
 if(m<=0)return t('갱신 대기','resetPending')
 if(lang==='en')return (m>=1440?Math.floor(m/1440)+'d ':'')+(m>=60?Math.floor(m%1440/60)+'h ':'')+m%60+'m left'
 return (m>=1440?Math.floor(m/1440)+'일 ':'')+(m>=60?Math.floor(m%1440/60)+'시간 ':'')+m%60+'분 후 초기화'
}
const PANEL_IDS=['pc','ai','keys']
function panelMeta(id){
 return ({
  pc:{name:t('PC 리소스 · 온도','panelPc'),short:t('PC 리소스','panelPcShort'),icon:'cpu',desc:t('CPU · GPU · 온도 · RAM · 디스크','panelPcDesc')},
  ai:{name:t('AI','panelAi'),short:t('AI','panelAiShort'),icon:'sparkles',desc:t('AI 잔여량 · 초기화 시간 · 요금제','panelAiDesc')},
  keys:{name:t('바로가기','panelKeys'),short:t('바로가기','panelKeysShort'),icon:'layout-grid',desc:t('9페이지 · 70가지 PC 원터치 버튼','panelKeysDesc')}
 })[id]
}
function panelCombos(){
 return [
  ['keys','ai',t('바로가기 + AI','comboKeysAi')],
  ['pc','ai',t('PC + AI','comboPcAi')],
  ['keys','pc',t('바로가기 + PC','comboKeysPc')]
 ]
}
const validPanels=list=>Array.isArray(list)&&list.length===2&&list[0]!==list[1]&&list.every(id=>PANEL_IDS.includes(id))
const panelEl=id=>id==='pc'?$('#monitor'):id==='ai'?$('#cards'):$('#keys')
let panels=['keys','ai']
try{
 const saved=JSON.parse(localStorage.getItem('deck.panels'))
 if(validPanels(saved))panels=saved
 else if(localStorage.getItem('deck.order')==='cards')panels=['ai','keys']
}catch{}
function applyPanels(){
 const [first,second]=panels
 const hasPc=panels.includes('pc'),hasAi=panels.includes('ai'),hasKeys=panels.includes('keys')
 $('#monitor').hidden=!hasPc
 $('#cards').hidden=!hasAi
 $('#keys').hidden=!hasKeys
 $('header').after(panelEl(first),panelEl(second))
 document.body.dataset.panels=panels.join('-')
 document.body.classList.toggle('has-pc',hasPc)
 document.body.classList.toggle('has-ai',hasAi)
 document.body.classList.toggle('has-keys',hasKeys)
 document.body.classList.toggle('two-card-panels',hasPc&&hasAi)
 $('#page').hidden=!hasKeys
 if(state){
  $('#edit').hidden=!(state.local&&hasKeys)
  $('#accounts').hidden=!(state.local||(hasAi&&hasMultiAccount()))
 }
 $('#refresh').hidden=!hasAi
 $('#updated').hidden=!hasAi
 const secName=panelMeta(second).short
 const label=lang==='en'?('Move '+secName+' up'):(secName+' 위로')
 $('#swap').hidden=false
 $('#swap').title=label
 $('#swap').setAttribute('aria-label',label)
}
function setPanels(next,announce=false){
 if(!validPanels(next))return false
 panels=next.slice()
 try{
  localStorage.setItem('deck.panels',JSON.stringify(panels))
  localStorage.setItem('deck.order',panels[0]==='ai'?'cards':'keys')
 }catch{}
 applyPanels()
 if(state){renderCards();renderMonitor()}
 if(announce)toast(t('화면 구성','screenLayout')+': '+panelMeta(panels[0]).short+' · '+panelMeta(panels[1]).short)
 return true
}
applyPanels()
$('#swap').onclick=()=>setPanels([panels[1],panels[0]],true)
const themes={graphite:'Graphite Deck',minimal:'Premium Minimal',industrial:'Industrial Tech',hud:'Futuristic HUD',dots:'Nothing OS'}
const sources=[
 {sub:'OpenAI',title:'Codex',icon:'chatapp'},
 {sub:'Antigravity',title:'Gemini',icon:'gemini'},
 {sub:'Antigravity',title:'Claude + GPT',icon:'claude'}
]
const CORE_IDS=new Set(sources.map(s=>s.sub+'/'+s.title))
const sourceId=c=>c.platformId?('platform/'+c.platformId):(c.sub+'/'+c.title)
const placeholder=c=>c.sub==='Google'&&c.title==='Antigravity'
function isPlatformActiveByDefault(c){
 if(CORE_IDS.has(sourceId(c)))return true
 return !!(c.hasLiveQuota||c.autoDetected||(c.plan&&c.plan!=='미확인'))
}
let selected=null
try{
 const ids=JSON.parse(localStorage.getItem('deck.cards'))
 if(Array.isArray(ids)&&ids.every(id=>typeof id==='string'))selected=new Set(ids)
}catch{}
const selectedAccount={codex:null,agy:null}
try{
 selectedAccount.codex=localStorage.getItem('deck.account.codex')
 selectedAccount.agy=localStorage.getItem('deck.account.agy')
}catch{}
function accountList(service){
 const list=state?.accountGroups?.[service]
 return Array.isArray(list)?list:[]
}
function activeEntry(service){
 const list=accountList(service)
 if(!list.length)return null
 let index=list.findIndex(a=>a.id===selectedAccount[service])
 if(index<0)index=service==='agy'?Math.max(0,list.findIndex(a=>a.live)):0
 return {entry:list[index],index,total:list.length,list}
}
function hasMultiAccount(){
 return accountList('codex').length>1||accountList('agy').length>1
}
function displayAccount(entry){
 const name=entry.account||(!entry.time&&entry.busy?'계정 조회 중':'계정 확인 불가')
 return entry.label?(entry.account?entry.label+' · '+entry.account:entry.label):name
}
function selectAccount(service,id,announce=false){
 selectedAccount[service]=id
 try{localStorage.setItem('deck.account.'+service,id)}catch{}
 if(state){
  renderCards()
  if(dialog.open&&panel.dataset.view==='accounts')renderAccountsList()
  if(announce){
   const cur=activeEntry(service)
   if(cur)toast((service==='codex'?'Codex':'Antigravity')+' ('+(cur.index+1)+'/'+cur.total+') · '+displayAccount(cur.entry))
  }
 }
}
function cycleAccount(service){
 const cur=activeEntry(service)
 if(!cur||cur.total<2)return
 const next=cur.list[(cur.index+1)%cur.total]
 selectAccount(service,next.id,true)
}
function cycleAllAccounts(){
 let changed=false
 for(const service of ['codex','agy']){
  const cur=activeEntry(service)
  if(cur&&cur.total>1){
   const next=cur.list[(cur.index+1)%cur.total]
   selectedAccount[service]=next.id
   try{localStorage.setItem('deck.account.'+service,next.id)}catch{}
   changed=true
  }
 }
 if(changed&&state){
  renderCards()
  if(dialog.open&&panel.dataset.view==='accounts')renderAccountsList()
  const c=activeEntry('codex'),a=activeEntry('agy')
  const parts=[]
  if(c&&c.total>1)parts.push('Codex '+(c.index+1)+'/'+c.total)
  if(a&&a.total>1)parts.push('Antigravity '+(a.index+1)+'/'+a.total)
  toast('계정 전환: '+parts.join(' · '))
 }
}
function availableCards(){
 if(state?.accountGroups){
  const out=[]
  const c=activeEntry('codex')
  if(c){
   for(const item of c.entry.cards)out.push({...item,_service:'codex',_acctIndex:c.index,_acctTotal:c.total,_acctLabel:c.entry.label})
  }
  const a=activeEntry('agy')
  if(a){
   for(const item of a.entry.cards){
    const expanded=placeholder(item)?sources.slice(1).map(s=>({...item,...s})):[item]
    for(const e of expanded)out.push({...e,_service:'agy',_acctIndex:a.index,_acctTotal:a.total,_acctLabel:a.entry.label})
   }
  }
  if(Array.isArray(state.accountGroups.platforms)){
   for(const p of state.accountGroups.platforms){
    out.push({...p,_service:'platform',_acctIndex:0,_acctTotal:1,_acctLabel:''})
   }
  }
  return out.length?out:sources
 }
 const cards=state?.cards||[]
 if(!cards.length)return sources
 return cards.flatMap(c=>placeholder(c)?sources.slice(1).map(s=>({...c,...s})):c)
}
function selectCards(ids){
 selected=ids
 try{
  if(ids===null)localStorage.removeItem('deck.cards')
  else localStorage.setItem('deck.cards',JSON.stringify([...ids]))
 }catch{}
 if(state)renderCards()
 renderPicker()
}
function cardVisible(c){
 if(selected===null)return isPlatformActiveByDefault(c)
 return selected.has(sourceId(c))
}
function renderPicker(){
 const picker=$('#ai-options')
 if(!picker)return
 const cards=availableCards()
 const signature=JSON.stringify(cards.map(c=>[sourceId(c),c.plan,c.manualPlan,c.installed,c.autoDetected,lang,!!state?.local]))
 if(picker.dataset.sources!==signature){
  picker.dataset.sources=signature
  picker.innerHTML=cards.map((c,i)=>{
   const iconKey=c.icon||(c.title==='Codex'?'chatapp':c.title==='Gemini'?'gemini':'claude')
   const tierCls=c.isFree?'free':c.planTier==='paid'?'paid':'none'
   const statusSub=c.platformId
    ?(c.autoDetected?t('자동','autoTag')+': '+t(c.plan||'',c.plan||''):c.installed?t('설치됨','installedTag'):c.sub)
    :(c.plan?t(c.plan,c.plan):c.sub)
   const rightEl=state?.local&&c.platformId&&Array.isArray(c.plans)
    ?'<select class="plan-select '+tierCls+'" data-plan-id="'+esc(c.platformId)+'" aria-label="'+esc(c.title)+' 요금제">'+c.plans.map(p=>'<option value="'+esc(p)+'"'+(p===(c.manualPlan||'미확인')?' selected':'')+'>'+esc(t(p,p))+'</option>').join('')+'</select>'
    :'<small class="pick-tier '+tierCls+'">'+esc(statusSub)+'</small>'
   return '<div class="ai-pick-row"><label><input type="checkbox" value="'+i+'"><img class="pick-icon" src="/app-icon/'+encodeURIComponent(iconKey)+'" alt=""><b>'+esc(c.title)+'</b>'+(state?.local&&c.platformId?'<span class="pick-sub">'+esc(statusSub)+'</span>':'')+'</label>'+rightEl+'</div>'
  }).join('')
  picker.onchange=async e=>{
   if(e.target.matches('[data-plan-id]')){
    const sel=e.target,id=sel.dataset.planId,plan=sel.value
    sel.disabled=true
    try{
     await api('ai-plan',{id,plan})
     await update()
     if(plan!=='미확인'&&selected!==null){
      const next=new Set(selected)
      next.add('platform/'+id)
      selectCards(next)
     }
     toast(id.toUpperCase()+' · '+t(plan,plan))
    }catch{toast(t('요금제 저장 실패','saveFail'));await update()}
    finally{sel.disabled=false}
    return
   }
   const ids=Array.from(picker.querySelectorAll('input[type=checkbox]:checked'),el=>sourceId(cards[Number(el.value)]))
   if(!ids.length){
    renderPicker()
    toast(t('AI를 숨기려면 위 화면 구성에서 AI를 해제하세요','keepOneAi'))
    return
   }
   selectCards(new Set(ids))
  }
 }
 picker.querySelectorAll('input[type=checkbox]').forEach((el,i)=>el.checked=cardVisible(cards[i]))
}
const gaugeOptions={auto:'자동',ring:'원형',bar:'가로 막대'}
const smallScreen=matchMedia('(max-width:680px) and (orientation:portrait),(max-height:570px) and (orientation:landscape)')
let gaugeMode='auto'
try{const saved=localStorage.getItem('deck.gauge');if(Object.hasOwn(gaugeOptions,saved))gaugeMode=saved}catch{}
function applyGauge(){
 const mode=gaugeMode==='auto'?(smallScreen.matches?'bar':theme==='industrial'?'led':'ring'):gaugeMode
 document.documentElement.dataset.gauge=mode
 document.body.dataset.gauge=mode
 if(state){renderCards();renderMonitor()}
}
smallScreen.addEventListener('change',applyGauge)
let theme='graphite'
try{const saved=localStorage.getItem('deck.theme');if(Object.hasOwn(themes,saved))theme=saved}catch{}
const REFRESH_LABELS={30:'30초',60:'1분',180:'3분',300:'5분',600:'10분',1800:'30분'}
const REFRESH_LABELS_EN={30:'30s',60:'1m',180:'3m',300:'5m',600:'10m',1800:'30m'}
function refreshLabel(sec){
 if(lang==='en')return REFRESH_LABELS_EN[sec]||(sec>=60?Math.round(sec/60)+'m':sec+'s')
 return REFRESH_LABELS[sec]||(sec>=60?Math.round(sec/60)+'분':sec+'초')
}
function applyTheme(){
 document.body.dataset.theme=theme
 $('#theme span').textContent=t('화면','screen')
 $('#theme').title=lang==='en'?'Display (2 panels) · AI · Refresh · Theme':'화면 구성 (2개 선택) · 표시할 AI · 조회 주기 · 테마'
 $('#theme').setAttribute('aria-label',$('#theme').title)
 $('meta[name=theme-color]').content=({graphite:'#101114',minimal:'#0b0d12',industrial:'#d9d8d3',hud:'#041121',dots:'#000'})[theme]
 applyGauge()
}
applyTheme()
function openDisplayModal(){
 panel.dataset.view='theme'
 let draft=panels.slice(),panelWarn=''
 const gLabels={auto:t('자동','auto'),ring:t('원형','ring'),bar:t('가로 막대','bar')}
 panel.innerHTML='<div class="panel-head"><h2>'+esc(t('화면 구성','screenLayout'))+'</h2><span id="panel-count" class="panel-count">2 / 2</span></div>'+
  '<p class="panel-sub">'+esc(t('화면이 작아 3가지 중 반드시 2개만 표시합니다.','screenSub'))+'</p>'+
  '<div id="panel-options"></div><div id="panel-msg" class="panel-msg"></div>'+
  '<div class="panel-combos">'+panelCombos().map(([a,b,name])=>'<button type="button" data-combo="'+a+','+b+'">'+esc(name)+'</button>').join('')+'</div>'+
  '<h2>'+esc(t('AI 플랫폼 · 요금제','aiPlatformsTitle'))+'</h2><div id="ai-options"></div><div class="ai-tools"><button type="button" id="all-ai">'+esc(t('기본값 복원','defaultAi'))+'</button><button type="button" id="done-ai">'+esc(t('완료','done'))+'</button></div>'+
  '<h2>'+esc(t('AI 리소스 조회 주기','refreshTitle'))+'</h2><div id="refresh-options" class="refresh-options">'+(state?.refreshOptions||[30,60,180,300,600,1800]).map(sec=>
  '<button type="button" data-interval="'+sec+'" aria-pressed="'+((state?.refreshSec||300)===sec)+'">'+esc(refreshLabel(sec))+'</button>').join('')+
  '</div><p class="panel-sub">'+esc(t('열려 있는 화면에서 AI 잔여량을 자동으로 다시 조회하는 간격입니다. PC 리소스는 실시간 갱신됩니다.','refreshSub'))+'</p>'+
  '<h2>'+esc(t('거치대 모드','dockedTitle'))+'</h2><div class="dock-options">'+
  '<button type="button" id="toggle-wake" aria-pressed="'+wakeEnabled+'"><i data-i="sun"></i>'+esc(t('화면 켜짐 유지','wakeLock'))+'</button>'+
  '<button type="button" id="toggle-dim" aria-pressed="'+dimEnabled+'"><i data-i="moon"></i>'+esc(t('야간 감광 (OLED)','oledDim'))+'</button></div>'+
  '<h2>'+esc(t('언어 / Language','langTitle'))+'</h2><div class="dock-options">'+
  '<button type="button" data-lang="ko" aria-pressed="'+(lang==='ko')+'">한국어</button>'+
  '<button type="button" data-lang="en" aria-pressed="'+(lang==='en')+'">English</button></div>'+
  '<h2>'+esc(t('게이지 모양','gaugeTitle'))+'</h2><div class="gauge-options">'+Object.entries(gLabels).map(([id,name])=>
  '<button type="button" data-mode="'+id+'" aria-pressed="'+(gaugeMode===id)+'">'+esc(name)+'</button>').join('')+
  '</div><p>'+esc(t('자동은 폰에서 가로 막대, 큰 화면에서 테마 기본 모양을 사용합니다.','gaugeSub'))+'</p><h2>'+esc(t('테마 선택','themeTitle'))+'</h2>'+Object.entries(themes).map(([id,name])=>
  '<button type="button" class="choice" data-choice="'+id+'" aria-pressed="'+(theme===id)+'"><span></span>'+name+(id===theme?' ✓':'')+'</button>').join('')
 function renderPanelSelector(){
  const countEl=$('#panel-count')
  countEl.textContent=draft.length+' / 2'
  countEl.classList.toggle('pending',draft.length!==2)
  $('#panel-options').innerHTML=PANEL_IDS.map((id,idx)=>{
   const m=panelMeta(id),pos=draft.indexOf(id),on=pos>=0
   const slot=on?(pos===0?t('위','topSlot'):t('아래','bottomSlot')):''
   return '<button type="button" class="panel-opt" data-panel="'+id+'" aria-pressed="'+on+'">'+
    '<span class="panel-check">'+(on?'✓':'')+'</span>'+
    '<i data-i="'+m.icon+'"></i>'+
    '<span class="panel-txt"><b>'+(idx+1)+'. '+esc(m.name)+'</b><small>'+esc(m.desc)+'</small></span>'+
    (slot?'<span class="panel-slot">'+esc(slot)+'</span>':'')+
   '</button>'
  }).join('')
  const msgEl=$('#panel-msg')
  if(panelWarn){msgEl.textContent=panelWarn;msgEl.className='panel-msg warn'}
  else if(draft.length<2){msgEl.textContent=t((2-draft.length)+'개 더 선택하면 화면에 적용됩니다.','panelMore').replace('{n}',String(2-draft.length));msgEl.className='panel-msg pending'}
  else{msgEl.textContent='';msgEl.className='panel-msg'}
  panel.querySelectorAll('[data-combo]').forEach(btn=>{
   const pair=btn.dataset.combo.split(',')
   const active=draft.length===2&&pair.every(id=>draft.includes(id))
   btn.setAttribute('aria-pressed',String(active))
  })
  panel.querySelectorAll('[data-panel]').forEach(btn=>btn.onclick=()=>{
   const id=btn.dataset.panel
   panelWarn=''
   if(draft.includes(id)){
    draft=draft.filter(x=>x!==id)
    renderPanelSelector()
    return
   }
   if(draft.length>=2){
    panelWarn=t('화면이 작아 2개만 선택할 수 있어요. 기존 항목을 하나 해제해 주세요.','panelWarn')
    renderPanelSelector()
    return
   }
   draft=[...draft,id]
   if(draft.length===2)setPanels(draft,true)
   renderPanelSelector()
  })
  icons()
 }
 renderPanelSelector()
 panel.querySelectorAll('[data-combo]').forEach(btn=>btn.onclick=()=>{
  const pair=btn.dataset.combo.split(',')
  panelWarn=''
  const next=pair.every(id=>panels.includes(id))?panels.slice():pair
  draft=next.slice()
  setPanels(next,true)
  renderPanelSelector()
 })
 renderPicker()
 $('#all-ai').onclick=()=>selectCards(null)
 $('#done-ai').onclick=()=>dialog.close()
 $('#toggle-wake').onclick=async()=>{
  wakeEnabled=!wakeEnabled
  try{wakeEnabled?localStorage.setItem('deck.wakelock','1'):localStorage.removeItem('deck.wakelock')}catch{}
  await syncWakeLock(true)
  $('#toggle-wake')?.setAttribute('aria-pressed',String(wakeEnabled))
 }
 $('#toggle-dim').onclick=()=>{
  dimEnabled=!dimEnabled
  try{dimEnabled?localStorage.setItem('deck.dim','1'):localStorage.removeItem('deck.dim')}catch{}
  applyDim()
  $('#toggle-dim')?.setAttribute('aria-pressed',String(dimEnabled))
  toast(dimEnabled?t('야간 감광(OLED) 켜짐','dimOn'):t('야간 감광(OLED) 해제','dimOff'))
 }
 panel.querySelectorAll('[data-lang]').forEach(btn=>btn.onclick=()=>{
  lang=btn.dataset.lang
  try{localStorage.setItem('deck.lang',lang)}catch{}
  last=''
  applyLangStatic()
  if(state){
   renderCards();renderMonitor();renderKeys();showMic()
   status(online,online?(state.local?(state.restoreError?t('등록 확인 필요','checkReg'):state.phoneOnline?t('폰 연결됨','phoneConnected'):state.paired?t('폰 등록됨','phonePaired'):t('PC 온라인','pcOnline')):t('PC 연결됨','pcConnected')):t('연결 끊김','offline'))
  }
  openDisplayModal()
 })
 panel.querySelectorAll('[data-interval]').forEach(btn=>btn.onclick=async()=>{
  const seconds=Number(btn.dataset.interval)
  panel.querySelectorAll('[data-interval]').forEach(b=>b.disabled=true)
  try{
   const res=await api('refresh-interval',{seconds})
   if(state)state.refreshSec=res.refreshSec
   panel.querySelectorAll('[data-interval]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.interval)===res.refreshSec)))
   if(state)renderCards()
   toast(t('AI 리소스 조회 주기: ','refreshToast')+refreshLabel(res.refreshSec))
  }catch{toast(t('조회 주기 저장 실패','refreshFail'))}
  finally{panel.querySelectorAll('[data-interval]').forEach(b=>b.disabled=false)}
 })
 panel.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
  gaugeMode=btn.dataset.mode
  try{localStorage.setItem('deck.gauge',gaugeMode)}catch{}
  applyGauge();dialog.close()
 })
 panel.querySelectorAll('.choice').forEach(btn=>btn.onclick=()=>{
  theme=btn.dataset.choice
  try{localStorage.setItem('deck.theme',theme)}catch{}
  applyTheme();dialog.close()
 })
 icons()
 if(!dialog.open)dialog.showModal()
}
$('#theme').onclick=openDisplayModal
function gaugeVal(v){
 const n=Math.min(100,Math.max(0,Number.isFinite(v)?v:0))
 if(document.body.dataset.gauge==='bar')return ''
 if(document.body.dataset.gauge==='led')return '<div class="led"><progress max="100" value="'+n+'"></progress></div>'
 if(theme==='dots'){
  const points=Array.from({length:50},(_,i)=>{
   const t=i*Math.PI/25
   return '<circle cx="'+(55+49*Math.sin(t))+'" cy="'+(55-49*Math.cos(t))+'" r="2.2" fill="'+(i*2<n?'white':'#484848')+'"/>'
  })
  return '<svg class="dots" viewBox="0 0 110 110">'+points.join('')+'</svg>'
 }
 const path=theme==='hud'?'M 14 82 A 49 49 0 1 1 96 82':'M 55 6 A 49 49 0 1 1 54.99 6'
 return '<svg class="dial" viewBox="0 0 110 110"><path d="'+path+'"/><path d="'+path+'" pathLength="100" stroke-dasharray="'+n+' 100" opacity="'+(n?1:0)+'"/></svg>'
}
function gauge(x){return gaugeVal(left(x)||0)}
function tempPill(temp,fallback,tip=''){
 if(Number.isFinite(temp)){
  const cls=temp>=80?'hot':temp>=65?'warm':'cool'
  return '<span class="plan temp-pill '+cls+'"'+(tip?' title="'+esc(tip)+'"':'')+'><i data-i="thermometer"></i>'+temp+'°C</span>'
 }
 return '<span class="plan temp-pill none"'+(tip?' title="'+esc(tip)+'"':'')+'>'+esc(fallback)+'</span>'
}
function renderMonitor(){
 const el=$('#monitor')
 if(!panels.includes('pc')||!state){el.hidden=true;return}
 el.hidden=false
 const hw=state.hardware||{
  cpu:{load:state.cpu||0,model:'CPU',threads:0,clockGhz:null,temp:null,tempSource:null},
  gpu:null,
  ram:{percent:state.ram||0,usedGb:null,totalGb:null},
  disk:null
 }
 const cpu=hw.cpu,gpu=hw.gpu,ram=hw.ram,disk=hw.disk
 const cpuSub=[cpu.threads?(lang==='en'?cpu.threads+'T':cpu.threads+'스레드'):'',cpu.clockGhz?cpu.clockGhz+'GHz':''].filter(Boolean).join(' · ')||(lang==='en'?'Processor':'프로세서')
 const cpuTempNote=Number.isFinite(cpu.temp)?t('온도','temp')+' '+cpu.temp+'°C'+(cpu.tempSource?' · '+cpu.tempSource:''):t('온도 센서 미연동','tempSensorOff')
 const gpuMeta=gpu?([Number.isFinite(gpu.powerW)?gpu.powerW+'W':'',Number.isFinite(gpu.fan)?(lang==='en'?'Fan ':'팬 ')+gpu.fan+'%':''].filter(Boolean).join(' · ')||'GPU'):t('GPU 센서 미연동','gpuMissing')
 const gpuPrimary=gpu?(Number.isFinite(gpu.load)?gpu.load:(Number.isFinite(gpu.temp)?gpu.temp:null)):null
 const gpuPrimaryUnit=gpu&&!Number.isFinite(gpu.load)&&Number.isFinite(gpu.temp)?'°C':'%'
 const gpuPrimaryLabel=gpu&&!Number.isFinite(gpu.load)&&Number.isFinite(gpu.temp)?t('온도','temp'):t('사용률','usage')
 const gpuReset=gpu?(Number.isFinite(gpu.temp)?t('온도','temp')+' '+gpu.temp+'°C'+(Number.isFinite(gpu.fan)?' · '+(lang==='en'?'Fan ':'팬 ')+gpu.fan+'%':''):(lang==='en'?'Live GPU':'실시간 측정')):t('NVIDIA / 센서 필요','gpuNeed')
 const ramMeta=Number.isFinite(ram.usedGb)&&Number.isFinite(ram.totalGb)?ram.usedGb+' / '+ram.totalGb+' GB '+(lang==='en'?'used':'사용 중'):t('메모리','memory')
 const ramFree=Number.isFinite(ram.usedGb)&&Number.isFinite(ram.totalGb)?t('여유','freeLabel')+' '+Math.max(0,ram.totalGb-ram.usedGb).toFixed(1)+' GB':t('메모리','memory')
 const items=[
  {
   source:0,icon:'cpu',title:'CPU',sub:cpu.model||'CPU',
   leftText:cpuSub,
   badge:tempPill(cpu.temp,t('온도 미제공','tempMissing'),'Windows 기본 센서가 없을 때 LibreHardwareMonitor를 실행하면 CPU 온도가 표시됩니다'),
   primary:cpu.load,primaryText:cpu.load+'<em>%</em>',primaryLabel:t('사용률','usage'),
   reset:cpuTempNote,
   secLabel:lang==='en'?'CPU Temp':'CPU 온도',secText:Number.isFinite(cpu.temp)?cpu.temp+'°C':'—',secBar:Number.isFinite(cpu.temp)?Math.min(100,cpu.temp):0,
   secSub:Number.isFinite(cpu.temp)?(lang==='en'?'Live sensor':'실시간 센서'):t('LHM 실행 시 표시','lhmHint')
  },
  {
   source:1,icon:'gpu',title:'GPU',sub:gpu?gpu.name:(lang==='en'?'N/A':'미연동'),
   leftText:gpuMeta,
   badge:tempPill(gpu?.temp,gpu?t('온도 미제공','tempMissing'):t('센서 없음','tempMissing')),
   primary:gpuPrimary??0,primaryText:gpuPrimary!==null?gpuPrimary+'<em>'+gpuPrimaryUnit+'</em>':'—',primaryLabel:gpuPrimaryLabel,
   reset:gpuReset,
   secLabel:'VRAM',secText:Number.isFinite(gpu?.vramPercent)?gpu.vramPercent+'%':'—',secBar:gpu?.vramPercent??0,
   secSub:Number.isFinite(gpu?.vramUsedGb)&&Number.isFinite(gpu?.vramTotalGb)?gpu.vramUsedGb+' / '+gpu.vramTotalGb+' GB':'—'
  },
  {
   source:2,icon:'memory-stick',title:'RAM',sub:Number.isFinite(ram.totalGb)?ram.totalGb+' GB':t('메모리','memory'),
   leftText:ramMeta,
   badge:'<span class="plan">'+ram.percent+'%</span>',
   primary:ram.percent,primaryText:ram.percent+'<em>%</em>',primaryLabel:t('메모리','memory'),
   reset:ramFree,
   secLabel:disk?disk.drive+' '+t('디스크','diskLabel'):t('디스크','diskLabel'),secText:disk?disk.percent+'%':'—',secBar:disk?disk.percent:0,
   secSub:disk?disk.usedGb+' / '+disk.totalGb+' GB':'—'
  }
 ]
 el.innerHTML=items.map(it=>'<article data-source="'+it.source+'"><div class="identity"><div class="row"><i data-i="'+it.icon+'"></i><b>'+esc(it.title)+'</b><div class="space"></div><span class="sub">'+esc(it.sub)+'</span></div>'+
  '<div class="account-line"><div class="account" title="'+esc(it.leftText)+'">'+esc(it.leftText)+'</div>'+it.badge+'</div></div>'+
  '<div class="meter">'+gaugeVal(it.primary)+'<strong>'+it.primaryText+'</strong><small>'+esc(it.primaryLabel)+'</small></div>'+
  '<div class="primary-bar"><div></div></div><div class="reset">'+esc(it.reset)+'</div>'+
  '<div class="week">'+esc(it.secLabel)+'<span>'+esc(it.secText)+'</span></div><div class="track"><div></div></div><div class="sub">'+esc(it.secSub)+'</div></article>').join('')
 el.querySelectorAll('.primary-bar div').forEach((d,i)=>d.style.width=Math.min(100,Math.max(0,items[i].primary))+'%')
 el.querySelectorAll('.track div').forEach((d,i)=>d.style.width=Math.min(100,Math.max(0,items[i].secBar))+'%')
 icons()
}
function renderCards(){
 const aiEnabled=panels.includes('ai')
 const all=availableCards()
 const cards=all.filter(cardVisible)
 if(!aiEnabled){
  $('#cards').hidden=true
  document.body.classList.remove('has-desktop','keys-only')
  $('#updated').hidden=$('#refresh').hidden=true
  renderPicker()
  return
 }
 if(!cards.length){selectCards(null);return}
 $('#cards').hidden=false
 $('#updated').hidden=$('#refresh').hidden=false
 document.body.classList.remove('has-desktop','keys-only')
 $('#cards').dataset.count=cards.length
 const latest=Math.max(0,...cards.map(c=>c.time||0))
 const rSec=state?.refreshSec||300
 $('#updated').textContent=cards.some(c=>c.busy)?t('조회 중…','checking'):latest?time(latest)+' '+t('업데이트','updated')+' · '+refreshLabel(rSec):t('연동 확인 필요','checkLink')
 const rTitle=lang==='en'?'Refresh (auto every '+refreshLabel(rSec)+')':'새로고침 (자동 '+refreshLabel(rSec)+'마다)'
 $('#refresh').title=rTitle
 $('#refresh').setAttribute('aria-label',rTitle)
 $('#cards').innerHTML=cards.map((c,idx)=>{
  const srcIdx=sources.findIndex(s=>sourceId(s)===sourceId(c))
  return card(c,srcIdx>=0?srcIdx:idx%3)
 }).join('')
 $('#cards').querySelectorAll('.account:not(.account-switch)').forEach(el=>el.title=el.textContent)
 renderPicker()
 $('#cards').querySelectorAll('.reset,article>.sub').forEach(el=>{
  const full=el.textContent
  if(!full.endsWith('후 초기화')&&full!=='초기화 시간 미제공'&&!full.endsWith('left'))return
  const short=full==='초기화 시간 미제공'?'미제공':full.replace('일 ','d ').replace('시간 ','h ').replace('분 후 초기화','m').replace(' left','')
  el.innerHTML='<span class="full-time">'+esc(full)+'</span><span class="short-time" aria-hidden="true">↻ '+esc(short)+'</span>'
  el.setAttribute('aria-label',full)
  el.title=full
 })
 $('#cards').querySelectorAll('article').forEach((art,i)=>{
  const c=cards[i]
  const pBar=art.querySelector('.primary-bar div')
  const tBar=art.querySelector('.track div')
  if(pBar)pBar.style.width=(left(c.limits[0])||0)+'%'
  if(tBar)tBar.style.width=(left(c.limits[1])||0)+'%'
 })
 icons()
}
function card(c,i){
 const [a,b]=c.limits||[]
 const iconKey=c.icon||(c.title==='Codex'?'chatapp':c.title==='Gemini'?'gemini':'claude')
 const iconHtml='<img class="card-brand-icon" src="/app-icon/'+encodeURIComponent(iconKey)+'" alt="">'
 const staleMs=Math.max(600000,(state?.refreshSec||300)*2000)
 const err=c.authRequired?t('재로그인 필요','relogin'):c.error?t('조회 실패','fail'):c.busy?t('조회 중','checking'):c.cached?t('캐시','cached'):Date.now()-c.time>staleMs?t('이전 값','stale'):''
 const baseAccount=c.account||(c.platformId?(c.autoDetected?t('자동 감지','autoTag'):c.installed?t('설치됨','installedTag'):t('직접 설정','desktopSetting')):(!c.time&&c.busy?t('계정 조회 중','accChecking'):t('계정 확인 불가','accUnknown')))
 const account=c._acctLabel?(c.account?c._acctLabel+' · '+c.account:c._acctLabel):baseAccount
 const plan=c.plan?t(c.plan,c.plan):(c.busy?t('조회 중','checking'):t('요금제 미확인','planUnknown'))
 const multi=c._acctTotal>1&&c._service
 const accountEl=multi
  ?'<button type="button" class="account account-switch" data-switch="'+c._service+'" title="'+esc(account)+'"><span class="acct-name">'+esc(account)+'</span><span class="acct-badge">'+(c._acctIndex+1)+'/'+c._acctTotal+' ⇄</span></button>'
  :'<div class="account">'+esc(account)+'</div>'
 const head='<div class="identity"><div class="row">'+iconHtml+'<b>'+esc(c.title)+'</b><div class="space"></div><span class="sub">'+esc(c.sub)+'</span></div><div class="account-line">'+accountEl+'<span class="plan'+(c.isFree?' free-plan':c.planTier==='paid'?' paid-plan':'')+'">'+esc(plan)+'</span></div></div>'
 if(c.isFree){
  return '<article data-source="'+i+'" data-tier="free"'+(c.cached?' data-cached="true"':'')+'>'+head+
   '<div class="tier-box free"><strong>'+esc(t('무료 계정','freeAccount'))+'</strong><small>'+esc(t('한도 표시 불가','quotaUnavailable'))+'</small></div></article>'
 }
 if(c.platformId&&(!c.limits||!c.limits.length)&&!c.busy&&!c.error){
  if(c.planTier==='paid'){
   return '<article data-source="'+i+'" data-tier="paid-static">'+head+
    '<div class="tier-box paid"><strong>'+esc(plan)+'</strong><small>'+esc(lang==='en'?t('유료 계정 · 자동 한도 미지원','paidNoApi'):(c.quotaHint||'유료 계정 · 한도 자동 조회 미지원'))+'</small></div></article>'
  }
  return '<article data-source="'+i+'" data-tier="unknown">'+head+
   '<div class="tier-box unknown"><strong>'+esc(t('미확인','미확인'))+'</strong><small>'+esc(t('화면 설정에서 유료/무료 계정을 선택하세요','choosePlanHint'))+'</small></div></article>'
 }
 const errSuffix=c.time?(lang==='en'?' · '+time(c.time):' · '+time(c.time)+' 기준'):''
 return '<article data-source="'+i+'"'+(c.cached?' data-cached="true"':'')+'>'+head+
 '<div class="meter">'+gauge(a)+'<strong>'+percent(a).replace('%','<em>%</em>')+'</strong><small>'+esc(a?limitLabel(a.label):'')+'</small></div>'+
 '<div class="primary-bar"><div></div></div><div class="reset">'+(err?err+errSuffix:reset(a))+'</div><div class="week">'+esc(b?limitLabel(b.label):t('추가 한도','extraLimit'))+'<span>'+percent(b)+'</span></div><div class="track"><div></div></div><div class="sub">'+(b?reset(b):'—')+'</div></article>'
}
$('#cards').onclick=e=>{
 const btn=e.target.closest('[data-switch]')
 if(btn)cycleAccount(btn.dataset.switch)
}
const time=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
function status(ok,msg){
 online=ok;$('#status').classList.toggle('off',!ok);$('#status').textContent=msg
 document.querySelectorAll('#keys button').forEach(b=>b.disabled=!ok)
 showMic()
}
let micBusy=false
function showMic(){
 const current=online?state?.mic:null
 const muted=current==='muted',known=muted||current==='live'
 const label=known?(muted?t('마이크 음소거 해제','micUnmute'):t('마이크 음소거','micMute')):t('기본 마이크 상태 확인 불가','micUnknown')
 for(const btn of document.querySelectorAll('#mic,#keys [data-key=mic]')){
  btn.disabled=!known||micBusy
  btn.title=label
  btn.setAttribute('aria-label',label)
  btn.dataset.muted=String(muted)
  const icon=muted?'mic-off':'mic'
  const text=known?(muted?t('마이크 꺼짐','micOff'):t('마이크 켜짐','micOn')):t('마이크 확인 중','micChecking')
  if(btn.textContent!==text){
   btn.innerHTML='<i data-i="'+icon+'"></i><span>'+text+'</span>'
   icons()
  }
 }
}
async function changeMic(){
 if(!online||micBusy||!['muted','live'].includes(state.mic))return
 const muted=state.mic==='live'
 micBusy=true;showMic()
 try{
  const r=await api('run',{key:'mic',muted,id:crypto.randomUUID()})
  state.mic=r.mic
  toast(r.ok?(r.mic==='muted'?'마이크 음소거됨':'마이크 음소거 해제됨'):'기본 마이크를 확인하세요')
 }catch{toast('마이크 상태를 변경하지 못했습니다')}
 finally{micBusy=false;showMic()}
}
$('#mic').onclick=changeMic
let lastLoginSig='',editingLabel=null
function renderAccountsList(){
 const wrap=$('#acct-list')
 if(!wrap||!state)return
 const cInfo=activeEntry('codex'),aInfo=activeEntry('agy')
 const bothMulti=(cInfo?.total||0)>1&&(aInfo?.total||0)>1
 const loginBusy=!!state.codexLogin?.active
 function renderSection(service,title,info){
  const list=info?.list||[]
  const activeId=info?.entry?.id
  const rows=list.map(item=>{
   const isSelected=item.id===activeId
   const badge=service==='codex'
    ?(item.authRequired?'재로그인 필요':item.isDefault?'PC 기본':'추가 계정')
    :(item.live?'현재 로그인':item.time?'캐시 · '+time(item.time):'대기 중')
   const badgeClass=item.authRequired?'warn':(item.live||service==='codex')?'live':'cached'
   const canEditLabel=state.local&&(service==='codex'||item.id!=='agy:current')
   const canRelogin=state.local&&service==='codex'&&!item.isDefault
   const canDelete=state.local&&((service==='codex'&&!item.isDefault)||(service==='agy'&&item.id!=='agy:current'))
   const isEditing=editingLabel&&editingLabel.service===service&&editingLabel.id===item.id
   const mainName=item.label?'<b>'+esc(item.label)+'</b><small>'+esc(item.account||'계정 확인 중')+'</small>':'<b>'+esc(item.account||'계정 확인 중')+'</b>'
   return '<div class="acct-row'+(isSelected?' selected':'')+'">'+
    '<button type="button" class="acct-pick" data-pick-service="'+service+'" data-pick-id="'+esc(item.id)+'" aria-pressed="'+isSelected+'">'+
    '<span class="acct-main">'+mainName+'</span>'+
    '<span class="acct-meta">'+(item.plan?'<span class="acct-plan">'+esc(item.plan)+'</span>':'')+'<span class="acct-tag '+badgeClass+'">'+esc(badge)+'</span></span></button>'+
    (canEditLabel||canRelogin||canDelete?'<div class="acct-actions">'+
     (canEditLabel?'<button type="button" class="acct-icon" data-edit-label="'+service+'" data-id="'+esc(item.id)+'" data-label="'+esc(item.label||'')+'" title="별칭 설정" aria-label="별칭 설정"><i data-i="pencil"></i></button>':'')+
     (canRelogin?'<button type="button" class="acct-icon" data-relogin="'+esc(item.id)+'" title="다시 로그인" aria-label="다시 로그인"'+(loginBusy?' disabled':'')+'><i data-i="log-in"></i></button>':'')+
     (canDelete?'<button type="button" class="acct-icon danger" data-remove="'+service+'" data-id="'+esc(item.id)+'" title="계정 삭제" aria-label="계정 삭제"'+(loginBusy&&service==='codex'?' disabled':'')+'><i data-i="trash-2"></i></button>':'')+
    '</div>':'')+
    (isEditing?'<div class="acct-label-edit"><input id="acct-label-input" value="'+esc(item.label||'')+'" placeholder="별칭 (비우면 삭제)" maxlength="24"><button type="button" id="acct-label-save">저장</button><button type="button" id="acct-label-cancel">취소</button></div>':'')+
   '</div>'
  }).join('')
  return '<div class="acct-section"><h3>'+title+' <span>'+list.length+'</span></h3>'+rows+'</div>'
 }
 wrap.innerHTML=(bothMulti?'<button type="button" id="cycle-all" class="acct-cycle-all"><i data-i="arrow-left-right"></i>Codex · Antigravity 함께 다음 계정으로</button>':'')+
  renderSection('codex','Codex (OpenAI)',cInfo)+
  renderSection('agy','Antigravity (Google)',aInfo)
 wrap.querySelector('#cycle-all')?.addEventListener('click',cycleAllAccounts)
 wrap.querySelectorAll('[data-pick-service]').forEach(btn=>btn.onclick=()=>{
  selectAccount(btn.dataset.pickService,btn.dataset.pickId,true)
 })
 wrap.querySelectorAll('[data-edit-label]').forEach(btn=>btn.onclick=()=>{
  editingLabel={service:btn.dataset.editLabel,id:btn.dataset.id}
  renderAccountsList()
  $('#acct-label-input')?.focus()
 })
 wrap.querySelector('#acct-label-cancel')?.addEventListener('click',()=>{editingLabel=null;renderAccountsList()})
 wrap.querySelector('#acct-label-save')?.addEventListener('click',async()=>{
  if(!editingLabel)return
  const label=$('#acct-label-input')?.value||''
  const target=editingLabel
  editingLabel=null
  try{
   await api('accounts/label',{service:target.service,id:target.id,label})
   await update()
   toast('별칭을 저장했습니다')
  }catch{toast('별칭 저장 실패')}
 })
 wrap.querySelector('#acct-label-input')?.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();wrap.querySelector('#acct-label-save')?.click()}
  if(e.key==='Escape'){e.preventDefault();editingLabel=null;renderAccountsList()}
 })
 wrap.querySelectorAll('[data-relogin]').forEach(btn=>btn.onclick=async()=>{
  try{
   await api('accounts/codex/start',{id:btn.dataset.relogin})
   await update()
  }catch{toast('로그인을 시작하지 못했습니다')}
 })
 wrap.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=async()=>{
  const service=btn.dataset.remove,id=btn.dataset.id
  try{
   await api('accounts/'+(service==='codex'?'codex':'agy')+'/remove',{id})
   if(selectedAccount[service]===id){
    selectedAccount[service]=null
    try{localStorage.removeItem('deck.account.'+service)}catch{}
   }
   await update()
   toast(service==='codex'?'추가 Codex 계정을 삭제했습니다':'Antigravity 캐시를 삭제했습니다')
  }catch{toast('삭제하지 못했습니다')}
 })
 icons()
}
function renderCodexLoginBox(){
 const box=$('#codex-login-status')
 if(!box||!state?.local)return
 const st=state.codexLogin||{active:false,status:'idle',message:'',url:null}
 const addBtn=$('#codex-add')
 if(addBtn)addBtn.disabled=!!st.active
 if(!st.message&&!st.active){box.innerHTML='';return}
 box.innerHTML='<div class="login-box '+esc(st.status||'idle')+'"><p>'+esc(st.message)+'</p>'+
  '<div class="login-actions">'+
   (st.url?'<button type="button" id="copy-login-url"><i data-i="copy"></i>링크 복사 (시크릿 창용)</button>':'')+
   (st.active?'<button type="button" id="cancel-login">취소</button>':'')+
  '</div></div>'
 box.querySelector('#copy-login-url')?.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(st.url);toast('로그인 링크를 복사했습니다')}
  catch{toast('링크를 복사하지 못했습니다')}
 })
 box.querySelector('#cancel-login')?.addEventListener('click',async()=>{
  try{await api('accounts/codex/cancel');await update()}catch{}
 })
 icons()
}
$('#accounts').onclick=()=>{
 if(!state)return
 editingLabel=null
 panel.dataset.view='accounts'
 panel.innerHTML='<h2>AI 계정 전환 · 관리</h2><div id="acct-list"></div>'+
  (state.local
   ?'<div class="acct-add"><h3>Codex 계정 추가</h3><p class="acct-hint">별도 격리 폴더로 로그인하므로 PC 기본 Codex 계정은 유지됩니다. 이미 다른 GPT 계정이 브라우저에 로그인되어 있다면 링크를 복사해 시크릿 창에서 로그인하세요.</p><div class="acct-add-row"><input id="codex-label" placeholder="별칭 (선택, 예: 부계정)" maxlength="24"><button type="button" id="codex-add"><i data-i="user-plus"></i>로그인 추가</button></div><div id="codex-login-status"></div><p class="acct-hint">Antigravity는 PC에서 계정을 전환한 뒤 새로고침하면 자동으로 추가 저장되어 대시보드에서 바꿔 볼 수 있습니다.</p></div>'
   :'<p class="acct-hint">카드 상단의 계정 이름을 눌러도 바로 다음 계정으로 전환됩니다. 계정 추가와 삭제는 PC 화면에서 할 수 있습니다.</p>')
 renderAccountsList()
 renderCodexLoginBox()
 $('#codex-add')?.addEventListener('click',async()=>{
  const input=$('#codex-label')
  const label=input?.value||''
  try{
   await api('accounts/codex/start',{label})
   if(input)input.value=''
   await update()
  }catch{toast('Codex 로그인을 시작하지 못했습니다')}
 })
 icons()
 dialog.showModal()
}
dialog.addEventListener('close',()=>{delete panel.dataset.view;editingLabel=null})
async function update(force=false){
 if(reading)return
 reading=true
 try{
  state=await api('state',{force})
  const {cards,cpu,ram,pc,local,paired}=state
  $('#phone').hidden=!local
  $('#edit').hidden=!(local&&panels.includes('keys'))
  $('#accounts').hidden=!(local||(panels.includes('ai')&&hasMultiAccount()))
  $('#pc').textContent=pc;$('#cpu').textContent=cpu+'%';$('#ram').textContent=ram+'%'
  $('#clock').textContent=time(Date.now())
  renderCards()
  renderMonitor()
  renderKeys()
  if(local&&state.codexLogin){
   const sig=JSON.stringify([state.codexLogin.status,state.codexLogin.message,state.codexLogin.addedId])
   if(sig!==lastLoginSig){
    const prev=lastLoginSig
    lastLoginSig=sig
    if(prev&&state.codexLogin.status==='done'&&state.codexLogin.addedId){
     selectAccount('codex',state.codexLogin.addedId,false)
     toast(state.codexLogin.message)
    }else if(prev&&state.codexLogin.status==='error'&&state.codexLogin.message){
     toast(state.codexLogin.message)
    }
   }
  }
  if(dialog.open&&panel.dataset.view==='accounts'){
   if(!editingLabel)renderAccountsList()
   renderCodexLoginBox()
  }
  status(true,local?(state.restoreError?t('등록 확인 필요','checkReg'):state.phoneOnline?t('폰 연결됨','phoneConnected'):paired?t('폰 등록됨','phonePaired'):t('PC 온라인','pcOnline')):t('PC 연결됨','pcConnected'))
  icons()
  const anyBusy=state.accountGroups?[...accountList('codex'),...accountList('agy')].some(a=>a.busy):cards.some(c=>c.busy)
  const waitSec=(state.refreshSec||300)<=30?15:30
  if(force&&!anyBusy)toast(t('최근 조회 후 '+waitSec+'초 뒤에 다시 시도하세요','cooldown').replace('{s}',String(waitSec)))
 }catch(e){status(false,e.message==='403'?t('QR 재연결 필요','qrNeeded'):t('연결 끊김','offline'));$('#updated').textContent=t('이전 값','stale')}
 finally{reading=false}
}
let page=0,swipeStart,ignoreUntil=0
try{page=Number(localStorage.getItem('deck.page'))}catch{}
function keyIconHtml(k){
 if(k==='mic')return '<i data-i="'+(state?.mic==='muted'?'mic-off':'mic')+'"></i>'
 const v=state?.keyStyles?.[k]?.v
 return '<img class="app-icon" src="/app-icon/'+encodeURIComponent(k)+(v?'?v='+v:'')+'" alt="" draggable="false">'
}
function renderKeys(){
 const {names,pages,actions}=state
 if(!Number.isInteger(page)||!pages[page])page=0
 const keys=pages[page]
 $('#page').disabled=false
 $('#page span').textContent=pageName(names[page])
 $('#page small').textContent=(page+1)+'/'+names.length
 const sig=lang+':'+keys.map(k=>{
  const st=state.keyStyles?.[k]
  return k+':'+(actions[k]?.[0]||'')+':'+(st?.color||'')+':'+(st?.v||'')
 }).join('|')
 if(last!==sig){
  last=sig
  $('#keys').innerHTML=keys.map(k=>{
   const color=state.keyStyles?.[k]?.color||''
   return '<button data-key="'+k+'"'+(color?' data-color="'+esc(color)+'"':'')+'>'+keyIconHtml(k)+'<span>'+esc(actionTitle(k,actions[k][0]))+'</span></button>'
  }).join('')
  icons()
 }
}
function goToPage(index){
 page=(index+state.pages.length)%state.pages.length
 try{localStorage.setItem('deck.page',page)}catch{}
 renderKeys()
 document.querySelectorAll('#keys button').forEach(b=>b.disabled=!online)
 showMic()
}
$('#page').onclick=()=>{
 panel.dataset.view='page'
 panel.innerHTML='<h2>'+esc(t('바로가기 페이지','pagesTitle'))+'</h2><p>'+esc(t('버튼 위를 좌우로 쓸어 넘길 수도 있어요.','pagesSub'))+'</p><div class="pages">'+state.names.map((name,i)=>
  '<button type="button" data-page="'+i+'" aria-pressed="'+(page===i)+'">'+keyIconHtml(state.pages[i][0])+esc(pageName(name))+'</button>').join('')+'</div>'+
  (state.local?'<div class="page-add-row"><input id="new-page-name" maxlength="16" placeholder="'+(lang==='en'?'New page name (e.g. Gaming)':'새 페이지 이름 (예: 게임 · 방송)')+'"><button type="button" id="add-page-btn"><i data-i="plus"></i>'+(lang==='en'?'Add Page':'페이지 추가')+'</button></div>':'')
 panel.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{goToPage(Number(b.dataset.page));dialog.close()})
 $('#add-page-btn')?.addEventListener('click',async()=>{
  const name=$('#new-page-name')?.value||''
  try{
   const r=await fetch('/pages/add',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})
   const data=await r.json()
   if(!r.ok)return toast(data.error||t('저장 실패','saveFail'))
   await update()
   goToPage(data.page)
   dialog.close()
   toast(lang==='en'?'Page added':'새 페이지를 추가했습니다')
  }catch{toast(t('저장 실패','saveFail'))}
 })
 icons();dialog.showModal()
}
const deck=$('#keys')
deck.addEventListener('touchstart',e=>{swipeStart=e.touches.length===1?e.touches[0]:null},{passive:true})
deck.addEventListener('touchcancel',()=>{swipeStart=null})
deck.addEventListener('touchend',e=>{
 if(!swipeStart||!state)return
 const dx=e.changedTouches[0].clientX-swipeStart.clientX,dy=e.changedTouches[0].clientY-swipeStart.clientY
 swipeStart=null
 if(Math.abs(dx)<20)return
 if(e.cancelable)e.preventDefault()
 ignoreUntil=Date.now()+350
 if(Math.abs(dx)>45&&Math.abs(dx)>1.4*Math.abs(dy))goToPage(page+(dx<0?1:-1))
},{passive:false})
deck.onclick=async e=>{
 if(Date.now()<ignoreUntil)return
 const key=e.target.closest('button')?.dataset.key
 if(!online||!key)return
 if(key==='mic')return changeMic()
 try{const r=await api('run',{key,id:crypto.randomUUID()});toast(r.ok?state.actions[key][0]+' 실행 요청 완료':'PC 잠금 또는 설치 상태를 확인하세요')}
 catch{toast('실행을 확인할 수 없습니다')}
}
function resizeImageToPng(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onerror=()=>reject(Error('read'))
  reader.onload=()=>{
   const img=new Image()
   img.onerror=()=>reject(Error('decode'))
   img.onload=()=>{
    const size=128,canvas=document.createElement('canvas')
    canvas.width=size;canvas.height=size
    const ctx=canvas.getContext('2d')
    const scale=Math.min(size/img.width,size/img.height)
    const w=img.width*scale,h=img.height*scale
    ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h)
    resolve(canvas.toDataURL('image/png'))
   }
   img.src=reader.result
  }
  reader.readAsDataURL(file)
 })
}
function keyEventToHotkey(e){
 const mods=[]
 if(e.ctrlKey)mods.push('Ctrl')
 if(e.shiftKey)mods.push('Shift')
 if(e.altKey)mods.push('Alt')
 if(e.metaKey)mods.push('Win')
 const code=e.code||'',key=e.key||''
 if(['Control','Shift','Alt','Meta'].includes(key))return null
 let main=null
 if(/^Key([A-Z])$/.test(code))main=code.slice(3)
 else if(/^Digit([0-9])$/.test(code))main=code.slice(5)
 else if(/^F([1-9]|1[0-2])$/.test(code))main=code
 else if(code.startsWith('Arrow'))main=code.slice(5)
 else if(['Enter','Tab','Space','Escape','Backspace','Delete','Insert','Home','End','PageUp','PageDown','Minus','Equal','BracketLeft','BracketRight','Backslash','Semicolon','Quote','Comma','Period','Slash','Backquote'].includes(code)){
  main=code==='Escape'?'Esc':code
 }
 if(!main)return null
 return [...mods,main].join('+')
}
$('#edit').onclick=()=>{
 panel.dataset.view='edit'
 const index=page,keys=state.pages[index].slice()
 let slot=0,catFilter='전체',editingCustomId=null
 let customKind='url',customIcon=(state.customIcons||['globe'])[0],customColor='',customImage=null,clearImage=false
 let multiSteps=['code','terminal']
 const KIND_TABS=[
  ['url',lang==='en'?'Web URL':'웹 URL'],
  ['path',lang==='en'?'App / Folder':'앱 · 폴더'],
  ['hotkey',lang==='en'?'Hotkey':'단축키'],
  ['text',lang==='en'?'Text Paste':'텍스트 입력'],
  ['multi',lang==='en'?'Multi-Action':'멀티 액션']
 ]
 const CATS=['전체','사용자','기본','개발','AI','미디어','웹','메신저','폴더','창 관리','설정']
 const COLORS=state.keyColors||['','red','orange','yellow','green','cyan','blue','purple']
 panel.innerHTML='<div class="edit-head"><h2>'+esc(pageName(state.names[index]))+' '+esc(t('버튼 편집','keysEditTitle'))+'</h2></div>'+
  '<div class="page-manage"><input id="page-rename-input" maxlength="16" value="'+esc(state.names[index])+'" aria-label="페이지 이름"><button type="button" id="page-rename-btn">'+(lang==='en'?'Rename':'이름 저장')+'</button>'+
  (state.pages.length>1?'<button type="button" id="page-del-btn" class="danger-btn">'+(lang==='en'?'Delete':'페이지 삭제')+'</button>':'')+'</div>'+
  '<p>'+esc(t('바꿀 자리와 새 동작을 차례로 선택하세요.','keysEditSub'))+'</p><div id="slots"></div>'+
  '<div class="cat-pills">'+CATS.map(c=>'<button type="button" data-cat="'+c+'" aria-pressed="'+(c===catFilter)+'">'+esc(c==='전체'?(lang==='en'?'All':'전체'):pageName(c))+'</button>').join('')+'</div>'+
  '<input id="query" aria-label="동작 검색" placeholder="'+esc(t('동작 이름 또는 분류 검색 (예: Steam, Netflix, Docker, 잠금)','searchPlaceholder'))+'" type="search"><div id="library"></div><button type="button" id="save">'+esc(t('저장','save'))+'</button>'+
  '<div class="custom-add"><div class="custom-head"><h3 id="custom-form-title">'+(lang==='en'?'Stream Deck Custom Key':'스트림덱 커스텀 버튼 만들기')+'</h3><button type="button" id="c-reset" hidden>'+(lang==='en'?'New':'새로 만들기')+'</button></div>'+
  '<div class="custom-kind">'+KIND_TABS.map(([k,n])=>'<button type="button" data-ckind="'+k+'" aria-pressed="'+(k===customKind)+'">'+esc(n)+'</button>').join('')+'</div>'+
  '<div class="custom-fields"><input id="c-title" maxlength="20" placeholder="'+(lang==='en'?'Button label (e.g. Dev Start)':'버튼 이름 (예: 개발 시작 · OBS 녹화)')+'">'+
  '<div id="c-kind-body"></div></div>'+
  '<div class="icon-studio"><label class="img-upload-btn"><i data-i="image"></i><span>'+(lang==='en'?'Upload Icon Image':'아이콘 이미지 업로드')+'</span><input id="c-file" type="file" accept="image/*" hidden></label>'+
  '<input id="c-emoji" maxlength="4" placeholder="'+(lang==='en'?'Emoji / Text (🚀)':'이모지/글자 (🚀)')+'">'+
  '<div id="c-preview" class="c-preview" hidden><img alt=""><button type="button" id="c-clear-img" aria-label="이미지 제거">×</button></div></div>'+
  '<div class="color-swatches">'+COLORS.map(col=>'<button type="button" class="swatch" data-ccolor="'+col+'" aria-pressed="'+(col===customColor)+'" title="'+(col||'기본')+'"></button>').join('')+'</div>'+
  '<div class="custom-icons">'+(state.customIcons||['globe','link','folder-open','rocket','star']).map(ic=>'<button type="button" data-cicon="'+ic+'" aria-pressed="'+(ic===customIcon)+'"><i data-i="'+ic+'"></i></button>').join('')+'</div>'+
  '<button type="button" id="c-add"><i data-i="plus"></i><span id="c-add-label">'+(lang==='en'?'Add to Slot':'커스텀 버튼 추가')+'</span></button></div>'

 function renderKindBody(initialTarget='',initialPaste=true){
  const wrap=$('#c-kind-body')
  if(customKind==='url'){
   wrap.innerHTML='<input id="c-target" maxlength="500" value="'+esc(initialTarget)+'" placeholder="https://example.com">'
  }else if(customKind==='path'){
   wrap.innerHTML='<input id="c-target" maxlength="400" value="'+esc(initialTarget)+'" placeholder="C:\\Program Files\\...\\App.exe 또는 폴더 경로">'
  }else if(customKind==='hotkey'){
   wrap.innerHTML='<div class="hotkey-wrap"><input id="c-target" maxlength="64" value="'+esc(initialTarget)+'" placeholder="'+(lang==='en'?'Click & press keys (e.g. Ctrl+Shift+P)':'여기를 클릭하고 키보드를 누르세요 (예: Ctrl+Shift+P)')+'"><div class="hotkey-presets">'+
    ['Ctrl+Shift+P','Ctrl+Shift+M','Ctrl+Shift+B','F5','Win+V','Alt+Tab'].map(hk=>'<button type="button" data-hk="'+hk+'">'+hk+'</button>').join('')+'</div></div>'
   const inp=$('#c-target')
   inp.addEventListener('keydown',e=>{
    if(e.key==='Backspace'&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){inp.value='';return}
    const combo=keyEventToHotkey(e)
    if(combo){e.preventDefault();inp.value=combo}
   })
   wrap.querySelectorAll('[data-hk]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.hk})
  }else if(customKind==='text'){
   wrap.innerHTML='<textarea id="c-target" rows="3" maxlength="500" placeholder="'+(lang==='en'?'Text, code snippet, or command to paste...':'붙여넣을 텍스트, 이메일, Git 명령어, 코드 스니펫...')+'">'+esc(initialTarget)+'</textarea><label class="paste-check"><input type="checkbox" id="c-autopaste"'+(initialPaste?' checked':'')+'><span>'+(lang==='en'?'Copy & auto-paste (Ctrl+V)':'클립보드 복사 후 바로 붙여넣기 (Ctrl+V)')+'</span></label>'
  }else if(customKind==='multi'){
   const opts=Object.entries(state.actions).filter(([k])=>{
    if(k==='mic')return false
    const cs=(state.customShortcuts||[]).find(x=>x.id===k)
    return !cs||cs.kind!=='multi'
   }).map(([k,[name,,grp]])=>'<option value="'+k+'">'+esc('['+pageName(grp)+'] '+actionTitle(k,name))+'</option>').join('')
   wrap.innerHTML='<div id="multi-steps"></div><div class="multi-picker"><select id="multi-select">'+opts+'</select><button type="button" id="multi-add-step">'+(lang==='en'?'+ Step':'+ 단계 추가')+'</button></div>'
   function renderSteps(){
    $('#multi-steps').innerHTML=multiSteps.map((sid,i)=>'<div class="multi-chip"><span>'+(i+1)+'. '+esc(actionTitle(sid,state.actions[sid]?.[0]||sid))+'</span><button type="button" data-rm-step="'+i+'">×</button></div>').join('')
    $('#multi-steps').querySelectorAll('[data-rm-step]').forEach(b=>b.onclick=()=>{multiSteps.splice(Number(b.dataset.rmStep),1);renderSteps()})
   }
   renderSteps()
   $('#multi-add-step').onclick=()=>{
    if(multiSteps.length>=6)return toast('멀티 액션은 최대 6단계까지 가능합니다')
    multiSteps.push($('#multi-select').value)
    renderSteps()
   }
  }
 }
 function syncPreview(){
  const box=$('#c-preview')
  if(customImage){box.hidden=false;box.querySelector('img').src=customImage}
  else{box.hidden=true;box.querySelector('img').src=''}
 }
 function resetCustomForm(){
  editingCustomId=null;customKind='url';customIcon=(state.customIcons||['globe'])[0];customColor='';customImage=null;clearImage=false;multiSteps=['code','terminal']
  $('#custom-form-title').textContent=lang==='en'?'Stream Deck Custom Key':'스트림덱 커스텀 버튼 만들기'
  $('#c-add-label').textContent=lang==='en'?'Add to Slot':'커스텀 버튼 추가'
  $('#c-reset').hidden=true
  $('#c-title').value='';$('#c-emoji').value='';$('#c-file').value=''
  panel.querySelectorAll('[data-ckind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ckind===customKind)))
  panel.querySelectorAll('[data-ccolor]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ccolor===customColor)))
  panel.querySelectorAll('[data-cicon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cicon===customIcon)))
  syncPreview();renderKindBody()
 }
 function loadCustomIntoForm(item){
  editingCustomId=item.id
  customKind=item.kind;customIcon=item.icon||'globe';customColor=item.color||'';customImage=item.hasCustomImage?('/app-icon/'+item.id+'?v='+(item.iconVer||1)):null;clearImage=false
  multiSteps=Array.isArray(item.steps)?item.steps.slice():['code','terminal']
  $('#custom-form-title').textContent=(lang==='en'?'Edit Custom Key: ':'커스텀 버튼 수정: ')+item.title
  $('#c-add-label').textContent=lang==='en'?'Save Changes':'수정 저장'
  $('#c-reset').hidden=false
  $('#c-title').value=item.title;$('#c-emoji').value=item.emoji||''
  panel.querySelectorAll('[data-ckind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ckind===customKind)))
  panel.querySelectorAll('[data-ccolor]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ccolor===customColor)))
  panel.querySelectorAll('[data-cicon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cicon===customIcon)))
  syncPreview();renderKindBody(item.target||'',item.autoPaste!==false)
  $('.custom-add').scrollIntoView({behavior:'smooth',block:'nearest'})
 }
 function slots(){
  const acts=state.actions
  $('#slots').innerHTML=keys.map((key,i)=>'<button type="button" aria-pressed="'+(slot===i)+'" data-slot="'+i+'">'+(i+1)+'. '+esc(actionTitle(key,acts[key]?.[0]||key))+'</button>').join('')
 }
 function list(){
  const acts=state.actions
  const q=$('#query').value.trim().toLowerCase().replace(/카톡|kakaotalk/g,'카카오톡')
  $('#library').innerHTML=Object.entries(acts).filter(([k,[name,,group]])=>{
   if(catFilter!=='전체'&&group!==catFilter)return false
   return [k,name,actionTitle(k,name),group,pageName(group)].join(' ').toLowerCase().includes(q)
  }).map(([k,[name,,group]])=>{
   const isCustom=k.startsWith('custom_')
   return '<div class="lib-row"><button type="button" data-action="'+k+'" aria-pressed="'+(keys[slot]===k)+'">'+keyIconHtml(k)+esc(actionTitle(k,name))+'<small>'+esc(pageName(group))+'</small></button>'+
    (isCustom?'<button type="button" class="lib-edit" data-edit-custom="'+k+'" title="수정" aria-label="수정"><i data-i="pencil"></i></button><button type="button" class="lib-del" data-del-custom="'+k+'" title="삭제" aria-label="삭제"><i data-i="trash-2"></i></button>':'')+'</div>'
  }).join('')||'<p>'+esc(t('검색 결과가 없습니다.','noResults'))+'</p>'
  icons()
 }
 $('#page-rename-btn').onclick=async()=>{
  const name=$('#page-rename-input').value
  try{
   const r=await fetch('/pages/rename',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:index,name})})
   const data=await r.json()
   if(!r.ok)return toast(data.error||t('저장 실패','saveFail'))
   await update()
   $('.edit-head h2').textContent=pageName(state.names[index])+' '+t('버튼 편집','keysEditTitle')
   toast('페이지 이름을 변경했습니다')
  }catch{toast(t('저장 실패','saveFail'))}
 }
 $('#page-del-btn')?.addEventListener('click',async()=>{
  try{
   const r=await fetch('/pages/remove',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:index})})
   if(!r.ok)return toast(t('삭제하지 못했습니다','saveFail'))
   page=Math.max(0,index-1)
   await update();dialog.close();toast('페이지를 삭제했습니다')
  }catch{toast(t('삭제하지 못했습니다','saveFail'))}
 })
 panel.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{
  catFilter=b.dataset.cat
  panel.querySelectorAll('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.cat===catFilter)))
  list()
 })
 $('#slots').onclick=e=>{
  const btn=e.target.closest('[data-slot]')
  if(btn){slot=Number(btn.dataset.slot);slots();list()}
 }
 $('#query').oninput=list
 $('#library').onclick=async e=>{
  const ed=e.target.closest('[data-edit-custom]')
  if(ed){
   const item=(state.customShortcuts||[]).find(x=>x.id===ed.dataset.editCustom)
   if(item)loadCustomIntoForm(item)
   return
  }
  const del=e.target.closest('[data-del-custom]')
  if(del){
   const cid=del.dataset.delCustom
   try{
    await api('shortcuts/custom/remove',{id:cid})
    await update()
    for(let i=0;i<keys.length;i++){if(keys[i]===cid)keys[i]=state.pages[index][i]}
    if(editingCustomId===cid)resetCustomForm()
    slots();list();toast(t('사용자 바로가기를 삭제했습니다','customRemoved'))
   }catch{toast(t('삭제하지 못했습니다','saveFail'))}
   return
  }
  const btn=e.target.closest('[data-action]')
  if(btn){keys[slot]=btn.dataset.action;slots();list()}
 }
 panel.querySelectorAll('[data-ckind]').forEach(btn=>btn.onclick=()=>{
  customKind=btn.dataset.ckind
  panel.querySelectorAll('[data-ckind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ckind===customKind)))
  renderKindBody()
 })
 panel.querySelectorAll('[data-ccolor]').forEach(btn=>btn.onclick=()=>{
  customColor=btn.dataset.ccolor
  panel.querySelectorAll('[data-ccolor]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ccolor===customColor)))
 })
 panel.querySelectorAll('[data-cicon]').forEach(btn=>btn.onclick=()=>{
  customIcon=btn.dataset.cicon
  panel.querySelectorAll('[data-cicon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cicon===customIcon)))
 })
 $('#c-file').onchange=async e=>{
  const f=e.target.files?.[0]
  if(!f)return
  try{customImage=await resizeImageToPng(f);clearImage=false;syncPreview()}
  catch{toast('이미지를 읽지 못했습니다')}
 }
 $('#c-clear-img').onclick=()=>{customImage=null;clearImage=true;$('#c-file').value='';syncPreview()}
 $('#c-reset').onclick=resetCustomForm
 $('#c-add').onclick=async()=>{
  const payload={
   id:editingCustomId||undefined,
   title:$('#c-title').value,
   icon:customIcon,
   color:customColor,
   emoji:$('#c-emoji').value,
   kind:customKind,
   target:customKind!=='multi'?($('#c-target')?.value||''):undefined,
   autoPaste:customKind==='text'?!!$('#c-autopaste')?.checked:undefined,
   steps:customKind==='multi'?multiSteps:undefined,
   imageDataUrl:customImage&&customImage.startsWith('data:image/png;base64,')?customImage:undefined,
   clearImage
  }
  const ep=editingCustomId?'/shortcuts/custom/update':'/shortcuts/custom/add'
  try{
   const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   const data=await r.json()
   if(!r.ok)return toast(data.error||t('저장 실패','saveFail'))
   const wasEdit=!!editingCustomId
   await update()
   if(!wasEdit)keys[slot]=data.item.id
   resetCustomForm()
   slots();list()
   toast(wasEdit?'커스텀 버튼을 수정했습니다':t('사용자 바로가기를 추가했습니다 (저장 버튼을 누르세요)','customAdded'))
  }catch{toast(t('저장 실패','saveFail'))}
 }
 renderKindBody();slots();list();icons()
 dialog.showModal()
 $('#save').onclick=async()=>{
  try{await api('keys',{keys,page:index});state.pages[index]=keys;last='';renderKeys();showMic();dialog.close();toast(t('저장했습니다','saved'))}catch{toast(t('저장 실패','saveFail'))}
 }
}
$('#phone').onclick=()=>{
 panel.dataset.view='phone'
 const info=state.restoreError?'저장한 연결을 복구하지 못했어요. 새 QR로 다시 등록하세요.':state.waiting?'기존 PC 주소가 연결되기를 기다리고 있어요. 주소가 바뀌었다면 다시 등록하세요.':state.paired?'등록된 폰은 서버 재시작 후 같은 브라우저에서 자동 연결됩니다.':'QR을 한 번 스캔하면 이 PC가 폰을 기억합니다.'
 panel.innerHTML='<h2>스마트폰 연결</h2><p>'+info+'</p><p>신뢰하는 사설망에서만 사용하세요. 등록한 폰은 PC 제어와 마이크 음소거 해제가 가능합니다. 다른 폰을 등록하면 이전 등록은 해제됩니다.</p><select>'+state.ips.map(ip=>'<option>'+ip+'</option>').join('')+'</select><button id="make">2분간 유효한 QR 만들기</button><div id="scan"></div><button id="stop">폰 등록 삭제 및 접속 차단</button>'
 if(state.remote)$('select').value=state.remote.split(':')[0]
 dialog.showModal()
 $('#make').disabled=!state.ips.length
 $('#make').onclick=async()=>{
  try{
   const data=await api('qr',{ip:$('select').value})
   $('#scan').innerHTML='<img alt="연결용 QR"><p>'+data.remote+' · 기본 카메라로 스캔하세요. 자체 서명 인증서로 인해 브라우저 경고가 표시될 수 있습니다. 주소가 다르면 중단하세요.</p>'
   $('#scan img').src=data.qr
  }catch{toast('네트워크 주소와 포트를 확인하세요')}
 }
 $('#stop').onclick=async()=>{
  try{await api('stop');dialog.close();update();toast('폰 등록을 삭제했습니다')}
  catch{toast('잠시 후 다시 시도하세요')}
 }
}
$('#refresh').onclick=()=>update(true)
const fullButton=$('#fullscreen')
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
function syncFull(){
 const compact=document.body.classList.contains('compact')
 const label=isFull()?t('전체화면 종료','exitFull'):compact?t('간편 보기 종료','exitCompact'):t('전체화면','fullscreen')
 fullButton.title=label
 fullButton.setAttribute('aria-label',label)
 fullButton.querySelector('span').textContent=label
 fullButton.querySelector('i').dataset.i=isFull()||compact?'minimize':'maximize'
 icons()
}
function offerCompact(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.standalone
 const hint=ios?'Safari 공유 메뉴에서 ‘홈 화면에 추가’를 선택하고 ‘웹 앱으로 열기’를 켜세요. 추가한 아이콘으로 열면 브라우저 바 없이 사용할 수 있어요. 다시 연결해야 할 수 있습니다.':'기본 브라우저에서 직접 열어 다시 시도해 보세요. PC에서는 F11도 사용할 수 있어요.'
 panel.innerHTML='<h2>전체화면을 열 수 없어요</h2><p>'+hint+'</p><p>간편 보기는 브라우저 바를 유지하고 화면의 제목과 여백을 줄입니다.</p><button id="compact">간편 보기</button>'
 $('#compact').onclick=()=>{dialog.close();document.body.classList.add('compact');syncFull()}
 dialog.showModal()
}
fullButton.onclick=async()=>{
 const root=document.documentElement
 if(document.body.classList.contains('compact')){
  document.body.classList.remove('compact')
  syncFull()
  return
 }
 try{
  if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else if(document.fullscreenEnabled&&root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
  else if(document.webkitFullscreenEnabled&&root.webkitRequestFullscreen)await root.webkitRequestFullscreen()
  else offerCompact()
 }catch{
  if(isFull())toast('Esc 또는 뒤로 가기로 종료해 주세요')
  else offerCompact()
 }
 syncFull()
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncFull)
async function start(){
 applyLangStatic()
 if(wakeEnabled)syncWakeLock(false)
 if(location.hash){
  const ticket=location.hash.slice(1);history.replaceState(null,'','/')
  try{await api('pair',{ticket})}catch{toast('PC에서 새 QR을 만들어 주세요')}
 }
 await update()
 setInterval(()=>{if(!document.hidden)update()},2500)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();if(wakeEnabled)syncWakeLock(false)}})
}
start()
