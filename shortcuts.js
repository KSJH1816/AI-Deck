const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')

// Each row starts with its default six slots. Extra actions are available in the editor.
const groups={
 '기본':[
  ['code','VS Code','code-xml'],['folder','파일 탐색기','folder-open'],['kakao','카카오톡','message-circle-more'],
  ['play','재생 / 일시정지','play'],['next','다음 곡','skip-forward'],['mute','음소거','volume-x'],
  ['calc','계산기','calculator'],['note','메모장','notebook'],['paint','그림판','palette'],['discord','Discord','headphones'],
  ['chrome','Chrome','globe'],['edge','Edge','globe'],['whale','웨일','globe'],['brave','Brave','globe'],
  ['clockapp','시계 · 타이머','history'],['timer','포모도로 타이머','timer'],['recycle','휴지통','trash-2'],['lockpc','PC 잠금','monitor']
 ],
 'AI':[
  ['chatapp','ChatGPT 앱','bot'],['agy','Antigravity','orbit'],['claude','Claude','sun'],
  ['gemini','Gemini','sparkles'],['chat','ChatGPT 웹','message-circle'],['perplexity','Perplexity','search'],
  ['studio','AI Studio','wand-sparkles'],['notebook','NotebookLM','book-open'],['huggingface','Hugging Face','sparkles']
 ],
 '개발':[
  ['code','VS Code','code-xml'],['unity','Unity Hub','box'],['terminal','터미널','terminal'],
  ['github','GitHub','git-branch'],['project','작업 폴더','folder-code'],['tasks','작업 관리자','activity'],
  ['cursorapp','Cursor','code-xml'],['visualstudio','Visual Studio','code-xml'],['jetbrains','JetBrains','box'],
  ['androidstudio','Android Studio','box'],['docker','Docker','package'],['ghdesktop','GitHub Desktop','git-branch'],
  ['figma','Figma','palette'],['postman','Postman','rocket'],['blender','Blender','box'],
  ['unreal','Unreal Engine','gamepad-2'],['obs','OBS Studio','video'],
  ['gitlab','GitLab','git-branch'],['vercel','Vercel','globe'],['cloudflare','Cloudflare','cloud'],
  ['supabase','Supabase','hard-drive'],['firebase','Firebase','sparkles'],['aws','AWS Console','cloud'],
  ['linear','Linear','layers'],['localhost','Localhost:3000','globe'],
  ['npm','npm','package'],['stack','Stack Overflow','layers'],['mdn','MDN','book-marked'],
  ['palette','명령 팔레트','terminal'],['build','프로젝트 빌드','wrench'],['debug','디버그 (F5)','play'],
  ['devtools','개발자 도구','code-xml'],['savekey','저장 (Ctrl+S)','bookmark'],['undo','실행 취소','history'],
  ['reopentab','닫은 탭 복원','refresh-cw'],['cliphist','클립보드 기록','files']
 ],
 '폴더':[
  ['desktop','바탕 화면','monitor'],['downloads','다운로드','download'],['docs','문서','files'],
  ['pictures','사진','image'],['movies','동영상','film'],['music','음악','music'],
  ['computer','내 PC','hard-drive'],['recent','최근 항목','history']
 ],
 '미디어':[
  ['prev','이전 곡','skip-back'],['play','재생 / 일시정지','play'],['next','다음 곡','skip-forward'],
  ['down','볼륨 −','volume-1'],['mute','음소거','volume-x'],['up','볼륨 +','volume-2'],
  ['stopmedia','재생 정지','square'],['mixer','볼륨 믹서','sliders-horizontal'],['mic','마이크 음소거','mic-off'],
  ['spotify','Spotify','music'],['ytmusic','YouTube Music','music'],['melon','멜론','music'],
  ['netflix','Netflix','film'],['chzzk','치지직','video'],['twitch','Twitch','video'],['disney','Disney+','film'],
  ['steam','Steam','gamepad-2'],['battlenet','Battle.net','gamepad-2'],['riot','Riot Client','gamepad-2'],['xbox','Xbox','gamepad-2']
 ],
 '창 관리':[
  ['showdesk','바탕 보기','panels-top-left'],['overview','작업 보기','layout-grid'],['left','왼쪽 정렬','panel-left'],
  ['right','오른쪽 정렬','panel-right'],['max','창 확대','maximize'],['min','창 축소','minimize'],
  ['capture','영역 캡처','scissors'],['emoji','이모지','smile'],['search','검색','search']
 ],
 '설정':[
  ['settings','설정','settings'],['display','디스플레이','monitor'],['sound','소리','volume-2'],
  ['bluetooth','블루투스','bluetooth'],['network','네트워크','wifi'],['storage','저장 공간','hard-drive'],
  ['power','전원 설정','battery'],['updates','업데이트','refresh-cw'],['mouse','마우스','mouse']
 ],
 '웹':[
  ['google','Google','search'],['youtube','YouTube','video'],['gmail','Gmail','mail'],
  ['drive','Drive','cloud'],['calendar','캘린더','calendar'],['naver','네이버','globe'],
  ['map','지도','map'],['translate','번역','languages'],['notion','Notion','notebook-pen'],
  ['instagram','Instagram','image'],['xtwitter','X (트위터)','globe'],['reddit','Reddit','globe'],
  ['threads','Threads','globe'],['coupang','쿠팡','package'],
  ['word','Word','files'],['excel','Excel','files'],['ppt','PowerPoint','files'],['hwp','한글 (HWP)','files'],
  ['gdocs','Google 문서','files'],['gsheets','Google 시트','files'],['obsidian','Obsidian','book-open'],
  ['canva','Canva','palette'],['photoshop','Photoshop','image'],['premiere','Premiere Pro','film']
 ],
 '메신저':[
  ['kakao','카카오톡','message-circle-more'],['discord','Discord','headphones'],['gmail','Gmail','mail'],
  ['slack','Slack 웹','hash'],['teams','Teams 웹','users'],['meet','Meet','video'],['telegram','Telegram','message-circle']
 ]
}
const names=Object.keys(groups)
const actions={}
for(const [group,items] of Object.entries(groups)){
 for(const [id,title,icon] of items)actions[id]??=[title,icon,group]
}

const CUSTOM_ICONS=['globe','link','folder-open','terminal','code-xml','rocket','star','bookmark','play','gamepad-2','music','sparkles','wrench','monitor']
const KEY_COLORS=['','red','orange','yellow','green','cyan','blue','purple']
const GRID_SIZES=[6,8,12,15]
const DEFAULT_PAGE_APPS={
 '개발':['Code','Cursor','devenv','Unity','wt','WindowsTerminal','rider64','idea64','studio64'],
 '미디어':['Spotify','obs64','steam','vlc','PotPlayerMini64'],
 '메신저':['KakaoTalk','Discord','Slack','Telegram','ms-teams'],
 '웹':['chrome','msedge','whale','brave','firefox']
}
const PRESET_PACKS=[
 {
  id:'dev-fullstack',
  name:'개발자 풀스택 팩',
  desc:'VS Code, Cursor, 터미널, Docker, GitHub, 단축키, 포모도로까지 한 페이지에',
  apps:['Code','Cursor','wt','WindowsTerminal'],
  keys:['code','cursorapp','terminal','docker','github','localhost','palette','build','debug','devtools','savekey','cliphist','vercel','supabase','timer']
 },
 {
  id:'creator-stream',
  name:'크리에이터 · 방송 팩',
  desc:'OBS, Discord, 마이크, 볼륨 믹서, 치지직·Twitch·YouTube, 캡처',
  apps:['obs64','obs32','PremierePro'],
  keys:['obs','mic','mixer','discord','chzzk','twitch','youtube','spotify','play','next','mute','capture','photoshop','premiere','timer']
 },
 {
  id:'daily-life',
  name:'일상 · 엔터테인먼트 팩',
  desc:'Chrome, 카카오톡, YouTube, Netflix, Steam, Spotify, PC 잠금',
  apps:['steam','Netflix'],
  keys:['chrome','kakao','youtube','netflix','spotify','steam','naver','coupang','instagram','play','mute','up','down','clockapp','lockpc']
 }
]
const CUSTOM_ID=/^custom_[a-f0-9]{10}$/
const ALLOWED_HOTKEY_KEYS=new Set([
 ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split(''),
 'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
 'ENTER','TAB','SPACE','ESC','ESCAPE','BACKSPACE','DELETE','DEL','INSERT','HOME','END','PAGEUP','PAGEDOWN',
 'LEFT','UP','RIGHT','DOWN','MINUS','EQUAL','BRACKETLEFT','BRACKETRIGHT','BACKSLASH','SEMICOLON','QUOTE','COMMA','PERIOD','SLASH','BACKQUOTE'
])

const defaults=Object.values(groups).map(items=>items.slice(0,6).map(item=>item[0]))
function mergeActions(customList=[]){
 const merged={...actions}
 for(const item of customList){
  if(item&&CUSTOM_ID.test(item.id)){
   merged[item.id]=[item.title,item.icon,'사용자']
  }
 }
 return merged
}
const valid=(row,customMap=null)=>Array.isArray(row)&&GRID_SIZES.includes(row.length)&&row.every(k=>typeof k==='string'&&(Object.hasOwn(actions,k)||(customMap&&Object.hasOwn(customMap,k))))
function normalizeApps(list){
 if(typeof list==='string')list=list.split(',')
 if(!Array.isArray(list))return []
 const seen=new Set(),out=[]
 for(const raw of list){
  if(typeof raw!=='string')continue
  const clean=raw.trim().replace(/\.exe$/i,'').replace(/[^a-zA-Z0-9._ -]/g,'').slice(0,32)
  if(!clean)continue
  const low=clean.toLowerCase()
  if(seen.has(low))continue
  seen.add(low);out.push(clean)
  if(out.length>=12)break
 }
 return out
}
function resizePage(row,targetSize,groupName='기본'){
 const size=GRID_SIZES.includes(targetSize)?targetSize:6
 const out=Array.isArray(row)?row.slice(0,size):[]
 if(out.length>=size)return out
 const pool=[
  ...(groups[groupName]||[]).map(x=>x[0]),
  ...Object.keys(actions)
 ]
 for(const k of pool){
  if(out.length>=size)break
  if(!out.includes(k))out.push(k)
 }
 while(out.length<size)out.push('code')
 return out
}
function restore(saved,customMap=null){
 if(valid(saved,customMap))return [saved,...defaults.slice(1)]
 return Array.isArray(saved)&&saved.length<=names.length&&saved.every(r=>valid(r,customMap))
  ?[...saved,...defaults.slice(saved.length)]:defaults
}
function defaultAppsForNames(nameList){
 return nameList.map(n=>DEFAULT_PAGE_APPS[n]?DEFAULT_PAGE_APPS[n].slice():[])
}
function restoreDeck(saved,customMap=null){
 if(saved&&!Array.isArray(saved)&&typeof saved==='object'&&Array.isArray(saved.pages)&&Array.isArray(saved.names)&&saved.pages.length>=1&&saved.pages.length<=16&&saved.pages.length===saved.names.length&&saved.pages.every(r=>valid(r,customMap))){
  const cleanNames=saved.names.map((n,i)=>(typeof n==='string'&&n.trim()?n.trim().slice(0,16):('페이지 '+(i+1))))
  const gridSize=GRID_SIZES.includes(saved.gridSize)?saved.gridSize:(GRID_SIZES.includes(saved.pages[0]?.length)?saved.pages[0].length:6)
  const pages=saved.pages.map((r,i)=>r.length===gridSize?r:resizePage(r,gridSize,cleanNames[i]))
  const apps=Array.isArray(saved.apps)&&saved.apps.length===cleanNames.length
   ?saved.apps.map(normalizeApps)
   :defaultAppsForNames(cleanNames)
  return {names:cleanNames,pages,gridSize,apps}
 }
 const pages=restore(saved,customMap)
 return {names:names.slice(),pages,gridSize:6,apps:defaultAppsForNames(names)}
}

function expandEnv(raw){
 return raw.replace(/%([^%]+)%/g,(m,name)=>process.env[name]??m)
}
function validateHotkey(combo){
 if(typeof combo!=='string'||!combo.trim())return null
 const mods=[],seen=new Set()
 let mainKey=null
 for(const raw of combo.split('+')){
  const p=raw.trim().toUpperCase()
  if(!p)return null
  if(p==='CTRL'||p==='CONTROL'){if(!seen.has('Ctrl')){seen.add('Ctrl');mods.push('Ctrl')}}
  else if(p==='SHIFT'){if(!seen.has('Shift')){seen.add('Shift');mods.push('Shift')}}
  else if(p==='ALT'){if(!seen.has('Alt')){seen.add('Alt');mods.push('Alt')}}
  else if(p==='WIN'||p==='META'){if(!seen.has('Win')){seen.add('Win');mods.push('Win')}}
  else if(ALLOWED_HOTKEY_KEYS.has(p)&&!mainKey){
   mainKey=p==='ESCAPE'?'Esc':p==='DEL'?'Delete':(p.length===1||/^F\d+$/.test(p)?p:(p[0]+p.slice(1).toLowerCase()))
  }else return null
 }
 if(!mainKey)return null
 if(seen.has('Ctrl')&&seen.has('Alt')&&mainKey==='Delete')return null
 return [...mods,mainKey].join('+')
}
function cleanEmoji(raw){
 if(typeof raw!=='string')return ''
 return Array.from(raw.trim()).slice(0,4).join('')
}
function validateCustomShortcut(input,existingMap=null,fixedId=null){
 const {title,icon,kind,target,steps,autoPaste,color,emoji}=input||{}
 const cleanTitle=typeof title==='string'?title.trim().replace(/\s+/g,' ').slice(0,20):''
 if(!cleanTitle)return {error:'이름을 입력해 주세요'}
 if(!['url','path','hotkey','text','multi'].includes(kind))return {error:'동작 유형이 올바르지 않습니다'}
 const cleanIcon=CUSTOM_ICONS.includes(icon)?icon:(kind==='url'?'globe':kind==='path'?'folder-open':kind==='hotkey'?'terminal':kind==='text'?'bookmark':'rocket')
 const cleanColor=KEY_COLORS.includes(color)?color:''
 const badge=cleanEmoji(emoji)
 const id=fixedId&&CUSTOM_ID.test(fixedId)?fixedId:('custom_'+crypto.randomBytes(5).toString('hex'))
 const base={id,title:cleanTitle,icon:cleanIcon,kind,color:cleanColor,emoji:badge}

 if(kind==='url'){
  const rawTarget=typeof target==='string'?target.trim():''
  if(!rawTarget||rawTarget.length>500)return {error:'웹 주소를 입력해 주세요'}
  let parsed
  try{parsed=new URL(rawTarget)}catch{return {error:'올바른 http:// 또는 https:// 주소를 입력하세요'}}
  if(parsed.protocol!=='http:'&&parsed.protocol!=='https:')return {error:'http:// 또는 https:// 주소만 허용됩니다'}
  return {item:{...base,target:parsed.href}}
 }
 if(kind==='path'){
  const rawTarget=typeof target==='string'?target.trim():''
  if(!rawTarget||rawTarget.length>400)return {error:'폴더 또는 앱 경로를 입력해 주세요'}
  const resolved=path.resolve(expandEnv(rawTarget))
  if(!fs.existsSync(resolved))return {error:'해당 폴더 또는 파일을 찾을 수 없습니다'}
  const st=fs.statSync(resolved)
  const ext=path.extname(resolved).toLowerCase()
  if(!st.isDirectory()&&ext!=='.exe'&&ext!=='.lnk')return {error:'폴더 또는 .exe / .lnk 실행 파일만 등록할 수 있습니다'}
  return {item:{...base,target:resolved}}
 }
 if(kind==='hotkey'){
  const normalized=validateHotkey(target)
  if(!normalized)return {error:'올바른 단축키 조합을 입력하세요 (예: Ctrl+Shift+P, F5)'}
  return {item:{...base,target:normalized}}
 }
 if(kind==='text'){
  const text=typeof target==='string'?target:''
  if(!text.trim()||text.length>500)return {error:'입력할 텍스트를 1~500자로 입력해 주세요'}
  return {item:{...base,target:text,autoPaste:autoPaste!==false}}
 }
 if(kind==='multi'){
  if(!Array.isArray(steps)||steps.length<2||steps.length>6)return {error:'멀티 액션은 2~6개 동작을 선택해 주세요'}
  for(const stepId of steps){
   if(typeof stepId!=='string'||stepId==='mic')return {error:'유효하지 않은 단계 동작입니다'}
   const isBuiltIn=Object.hasOwn(actions,stepId)
   const customStep=existingMap&&Object.hasOwn(existingMap,stepId)?existingMap[stepId]:null
   if(!isBuiltIn&&!customStep)return {error:'등록되지 않은 단계 동작입니다'}
   if(customStep&&customStep.kind==='multi')return {error:'멀티 액션 안에 다른 멀티 액션은 넣을 수 없습니다'}
  }
  return {item:{...base,steps:steps.slice()}}
 }
 return {error:'알 수 없는 동작 유형입니다'}
}
function loadCustomShortcuts(file){
 try{
  const raw=JSON.parse(fs.readFileSync(file,'utf8'))
  if(!Array.isArray(raw))return []
  return raw.filter(item=>item&&CUSTOM_ID.test(item.id)&&typeof item.title==='string'&&item.title.trim()&&CUSTOM_ICONS.includes(item.icon)&&['url','path','hotkey','text','multi'].includes(item.kind)).slice(0,60)
 }catch{return []}
}

module.exports={
 actions,names,valid,restore,restoreDeck,defaults,
 GRID_SIZES,DEFAULT_PAGE_APPS,PRESET_PACKS,resizePage,normalizeApps,
 CUSTOM_ICONS,KEY_COLORS,CUSTOM_ID,
 mergeActions,validateHotkey,validateCustomShortcut,loadCustomShortcuts
}
