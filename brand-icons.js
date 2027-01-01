// Crisp full-color local SVG icons for all 70 built-in shortcuts + custom shortcut tiles.
// Installed Windows native apps (code, kakao, agy, discord, unity, chatapp, tasks, custom .exe)
// automatically prefer real 64x64 icons extracted from their executables, falling back here cleanly.

const svg=(body,vb='0 0 64 64')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`
const tile=(bg,inner,stroke='')=>svg(`<rect x="4" y="4" width="56" height="56" rx="14" fill="${bg}"${stroke?` stroke="${stroke}" stroke-width="2"`:''}/>${inner}`)
const gtile=(id,c1,c2,inner)=>svg(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect x="4" y="4" width="56" height="56" rx="14" fill="url(#${id})"/>${inner}`)
const folderSvg=(top,front,accent='')=>svg(`
 <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${top}"/><stop offset="100%" stop-color="${front}"/></linearGradient></defs>
 <path d="M6 16a6 6 0 0 1 6-6h13l6 6h21a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V16z" fill="${top}"/>
 <rect x="6" y="20" width="52" height="34" rx="6" fill="url(#f)"/>
 <rect x="6" y="20" width="52" height="3" fill="#fff" opacity=".28"/>
 ${accent}
`)
const winSnap=(highlight)=>gtile('ws','#1e3a5f','#10243e',`
 <rect x="11" y="14" width="42" height="36" rx="5" fill="#0d1b2e" stroke="#60a5fa" stroke-width="2"/>
 <rect x="11" y="14" width="42" height="7" rx="3" fill="#3b82f6" opacity=".65"/>
 ${highlight}
`)

const BRAND_SVGS={
 // --- Everyday Personal Apps, Browsers, OTT, SNS, Gaming & Office ---
 chrome:tile('#ffffff',`
  <circle cx="32" cy="32" r="20" fill="#EA4335"/>
  <path d="M32 32L49 22a20 20 0 0 1-17 30z" fill="#FBBC05"/>
  <path d="M32 32L15 22a20 20 0 0 0 17 30z" fill="#34A853"/>
  <circle cx="32" cy="32" r="9.5" fill="#fff"/>
  <circle cx="32" cy="32" r="7" fill="#4285F4"/>
 `),
 edge:gtile('ed','#0078D4','#0ea5e9',`
  <circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="5.5"/>
  <path d="M22 36c2 8 15 11 22 4-5 3-13 2-15-4 6 2 15-1 17-7-3-9-16-12-23-5" fill="#34d399"/>
 `),
 whale:gtile('wh','#06b6d4','#14b8a6',`
  <path d="M14 36c0-11 9-19 20-19 8 0 15 5 16 12-5-2-9 0-12 3 4 4 8 6 12 6-3 7-11 11-19 11-10 0-17-6-17-13z" fill="#fff"/>
  <circle cx="24" cy="31" r="2.5" fill="#0f766e"/>
 `),
 brave:gtile('br','#f97316','#dc2626',`
  <path d="M20 16h24l6 10-4 17-14 9-14-9-4-17 6-10z" fill="#fff"/>
  <path d="M23 26l9 5 9-5-3 12-6 5-6-5-3-12z" fill="#f97316"/>
 `),
 telegram:gtile('tg','#38bdf8','#0284c7',`
  <path d="M48 18L15 31l10 4 16-11-12 13 1 9 5-5 8 6 5-29z" fill="#fff"/>
 `),
 instagram:gtile('ig','#f59e0b','#db2777',`
  <rect x="14" y="14" width="36" height="36" rx="10" fill="none" stroke="#fff" stroke-width="3.8"/>
  <circle cx="32" cy="32" r="8.5" fill="none" stroke="#fff" stroke-width="3.8"/>
  <circle cx="42" cy="22" r="2.5" fill="#fff"/>
 `),
 xtwitter:tile('#0a0a0c',`
  <path d="M17 16h7l9 12 10-12h5L36 30l13 18h-7l-10-13-11 13h-5l13-15L17 16z" fill="#fff"/>
 `,'#3b3d44'),
 reddit:tile('#FF4500',`
  <circle cx="32" cy="35" r="14" fill="#fff"/>
  <circle cx="26" cy="34" r="2.6" fill="#FF4500"/><circle cx="38" cy="34" r="2.6" fill="#FF4500"/>
  <path d="M26 41c3 3 9 3 12 0" fill="none" stroke="#FF4500" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M32 21l3-7 8 2" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="44" cy="16" r="3" fill="#fff"/>
 `),
 threads:tile('#101114',`
  <text x="32" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="34" fill="#fff">@</text>
 `,'#3f4350'),
 netflix:tile('#111113',`
  <path d="M20 49V15h7l10 21V15h7v34h-7L27 28v21h-7z" fill="#E50914"/>
 `,'#3a191b'),
 ytmusic:tile('#FF0000',`
  <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="3.2"/>
  <polygon points="27,23 27,41 42,32" fill="#fff"/>
 `),
 chzzk:tile('#0a1912',`
  <path d="M38 11L19 35h13l-6 18 19-24H32l6-18z" fill="#00FFA3"/>
 `,'#124a34'),
 twitch:tile('#9146FF',`
  <path d="M16 14h32v23l-8 8h-8l-6 6v-6h-10V14z" fill="#fff"/>
  <rect x="27" y="21" width="4" height="11" rx="1" fill="#9146FF"/>
  <rect x="37" y="21" width="4" height="11" rx="1" fill="#9146FF"/>
 `),
 disney:gtile('ds','#1e3a8a','#0284c7',`
  <path d="M14 25c9-8 27-8 36 0" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>
  <text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="18" fill="#fff">D+</text>
 `),
 melon:tile('#00CD3C',`
  <circle cx="32" cy="32" r="15" fill="none" stroke="#fff" stroke-width="5"/>
  <circle cx="32" cy="32" r="5" fill="#fff"/>
 `),
 coupang:tile('#ffffff',`
  <text x="32" y="39" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#E60023">coup</text>
  <rect x="14" y="44" width="36" height="4" rx="2" fill="#0074E9"/>
 `),
 steam:gtile('stm','#1b2838','#2a475e',`
  <circle cx="38" cy="25" r="9" fill="none" stroke="#fff" stroke-width="4"/>
  <circle cx="38" cy="25" r="3.5" fill="#fff"/>
  <circle cx="23" cy="41" r="6" fill="none" stroke="#fff" stroke-width="3.5"/>
  <line x1="27" y1="36" x2="34" y2="29" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
 `),
 battlenet:gtile('bn','#0074E0','#004b93',`
  <ellipse cx="32" cy="32" rx="19" ry="8" fill="none" stroke="#fff" stroke-width="2.8" transform="rotate(30 32 32)"/>
  <ellipse cx="32" cy="32" rx="19" ry="8" fill="none" stroke="#93c5fd" stroke-width="2.8" transform="rotate(-30 32 32)"/>
  <circle cx="32" cy="32" r="5" fill="#fff"/>
 `),
 riot:tile('#D32936',`
  <path d="M18 35l4-16 24-4-2 23-8-2 2-11-3 1-3 10-7-2 2-9-3 1-2 9-4-1zm6 8l18 5 2-4-18-5-2 4z" fill="#fff"/>
 `),
 xbox:tile('#107C10',`
  <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="3"/>
  <path d="M20 20c8 5 16 14 24 24M44 20c-8 5-16 14-24 24" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/>
 `),
 word:tile('#185ABD',`
  <text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="28" fill="#fff">W</text>
 `),
 excel:tile('#107C41',`
  <text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="28" fill="#fff">X</text>
 `),
 ppt:tile('#D24726',`
  <text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="28" fill="#fff">P</text>
 `),
 hwp:gtile('hw','#0284c7','#0369a1',`
  <text x="32" y="42" text-anchor="middle" font-family="Malgun Gothic,sans-serif" font-weight="900" font-size="26" fill="#fff">한</text>
 `),
 gdocs:tile('#4285F4',`
  <g stroke="#fff" stroke-width="3.6" stroke-linecap="round">
   <line x1="18" y1="22" x2="46" y2="22"/><line x1="18" y1="32" x2="46" y2="32"/><line x1="18" y1="42" x2="36" y2="42"/>
  </g>
 `),
 gsheets:tile('#0F9D58',`
  <rect x="16" y="18" width="32" height="28" rx="3" fill="none" stroke="#fff" stroke-width="3.2"/>
  <line x1="16" y1="28" x2="48" y2="28" stroke="#fff" stroke-width="3"/><line x1="28" y1="18" x2="28" y2="46" stroke="#fff" stroke-width="3"/>
 `),
 obsidian:gtile('ob','#7c3aed','#4c1d95',`
  <polygon points="35,11 49,25 43,51 22,47 16,28" fill="#c4b5fd"/>
  <polygon points="35,11 49,25 32,33" fill="#ede9fe"/>
  <polygon points="32,33 49,25 43,51" fill="#8b5cf6"/>
 `),
 canva:gtile('cv','#00C4CC','#7D2AE8',`
  <text x="32" y="41" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="900" font-size="24" fill="#fff">C</text>
 `),
 photoshop:tile('#001E36',`
  <text x="32" y="41" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#31A8FF">Ps</text>
 `,'#31A8FF'),
 premiere:tile('#00005B',`
  <text x="32" y="41" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#9999FF">Pr</text>
 `,'#9999FF'),
 clockapp:gtile('cl','#0ea5e9','#1d4ed8',`
  <circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="3.8"/>
  <path d="M32 21v12l8 4" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
 `),
 recycle:gtile('rb','#64748b','#334155',`
  <path d="M20 22h24l-2 27a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3l-2-27z" fill="#e2e8f0"/>
  <rect x="17" y="16" width="30" height="5" rx="2" fill="#fff"/>
  <rect x="26" y="12" width="12" height="4" rx="2" fill="#cbd5e1"/>
  <g stroke="#64748b" stroke-width="2.6" stroke-linecap="round"><line x1="27" y1="28" x2="27" y2="44"/><line x1="32" y1="28" x2="32" y2="44"/><line x1="37" y1="28" x2="37" y2="44"/></g>
 `),
 lockpc:gtile('lk','#f59e0b','#b45309',`
  <rect x="18" y="29" width="28" height="21" rx="5" fill="#fff"/>
  <path d="M23 29v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="39" r="3" fill="#b45309"/>
 `),
 // --- Developer Apps, Cloud Tools & Hotkeys ---
 cursorapp:tile('#14151a',`
  <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="32,10 51,21 32,32 13,21" fill="#ffffff" opacity=".92"/>
  <polygon points="32,32 51,21 51,43 32,54" fill="#9ca3af" opacity=".65"/>
  <polygon points="32,32 13,21 13,43 32,54" fill="#4b5563" opacity=".8"/>
 `,'#3b3e47'),
 visualstudio:gtile('vs','#7c3aed','#5b21b6',`
  <path d="M46 11l9 4v34l-9 4-22-17-9 7-5-3V24l5-3 9 7 22-17zm0 11L32 32l14 10V22z" fill="#ffffff"/>
 `),
 jetbrains:gtile('jb','#f97316','#db2777',`
  <rect x="13" y="13" width="38" height="38" rx="6" fill="#111827"/>
  <text x="20" y="33" font-family="Arial,sans-serif" font-weight="900" font-size="14" fill="#fff">JB</text>
  <rect x="19" y="40" width="18" height="4" rx="2" fill="#fff"/>
 `),
 androidstudio:gtile('as','#22c55e','#15803d',`
  <circle cx="32" cy="22" r="7" fill="none" stroke="#fff" stroke-width="3.5"/>
  <path d="M27 28L16 50M37 28l11 22M20 41h24" stroke="#fff" stroke-width="3.8" stroke-linecap="round"/>
 `),
 docker:tile('#1D63ED',`
  <g fill="#fff">
   <rect x="17" y="26" width="6" height="5" rx="1"/><rect x="25" y="26" width="6" height="5" rx="1"/><rect x="33" y="26" width="6" height="5" rx="1"/>
   <rect x="25" y="19" width="6" height="5" rx="1"/><rect x="33" y="19" width="6" height="5" rx="1"/>
   <path d="M12 33h36c2 0 4-1 5-3 2 2 2 6 0 9-3 6-10 10-20 10-12 0-21-6-21-16z"/>
  </g>
 `),
 timer:gtile('tmr','#ef4444','#b91c1c',`
  <circle cx="32" cy="35" r="16" fill="none" stroke="#fff" stroke-width="3.6"/>
  <path d="M26 13h12M32 13v6M32 35l8-8" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="32" cy="35" r="2.8" fill="#fef08a"/>
 `),
 ghdesktop:gtile('ghd','#8b5cf6','#6d28d9',`
  <path d="M32 14a18 18 0 0 0-5.7 35.1c.9.2 1.2-.4 1.2-.9v-3.1c-5 1.1-6-2.1-6-2.1-.8-2.1-2-2.6-2-2.6-1.6-1.1.1-1.1.1-1.1 1.8.1 2.8 1.9 2.8 1.9 1.6 2.8 4.2 2 5.2 1.5.2-1.2.6-2 1.1-2.4-4-.5-8.2-2-8.2-8.9 0-2 .7-3.6 1.9-4.9-.2-.5-.8-2.3.2-4.8 0 0 1.5-.5 5 1.9a17 17 0 0 1 9 0c3.5-2.4 5-1.9 5-1.9 1 2.5.4 4.3.2 4.8 1.2 1.3 1.9 2.9 1.9 4.9 0 6.9-4.2 8.4-8.2 8.9.6.5 1.2 1.6 1.2 3.3v4.9c0 .5.3 1.1 1.2.9A18 18 0 0 0 32 14z" fill="#fff"/>
 `),
 figma:tile('#1e1e24',`
  <path d="M22 12h10v13H22a6.5 6.5 0 0 1 0-13z" fill="#F24E1E"/>
  <path d="M32 12h10a6.5 6.5 0 0 1 0 13H32V12z" fill="#FF7262"/>
  <path d="M22 25h10v13H22a6.5 6.5 0 0 1 0-13z" fill="#A259FF"/>
  <circle cx="38.5" cy="31.5" r="6.5" fill="#1ABCFE"/>
  <path d="M22 38h10v6.5a6.5 6.5 0 1 1-10-5.4V38z" fill="#0ACF83"/>
 `,'#3b3d46'),
 postman:tile('#FF6C37',`
  <circle cx="32" cy="32" r="18" fill="#fff"/>
  <path d="M24 38l16-14-4 15-5-3-7 2z" fill="#FF6C37"/>
 `),
 obs:tile('#18191f',`
  <circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="3"/>
  <path d="M32 16a11 11 0 0 1 9 17 11 11 0 0 1-18 0 11 11 0 0 1 9-17z" fill="#fff" opacity=".9"/>
  <circle cx="32" cy="32" r="5" fill="#18191f"/>
 `,'#3d404b'),
 blender:tile('#ffffff',`
  <circle cx="36" cy="35" r="13" fill="none" stroke="#EA7600" stroke-width="5.5"/>
  <circle cx="36" cy="35" r="6" fill="#265787"/>
  <path d="M14 25h22M18 35l10-10M16 44l10-9" stroke="#EA7600" stroke-width="5" stroke-linecap="round"/>
 `),
 unreal:tile('#111216',`
  <circle cx="32" cy="32" r="21" fill="none" stroke="#fff" stroke-width="3"/>
  <text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="29" fill="#fff">U</text>
 `,'#3f4350'),
 spotify:tile('#1DB954',`
  <path d="M17 26c10-3 22-2 30 3M19 34c8-2.5 18-1.5 25 2.5M21 41c7-2 15-1 21 2" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/>
 `),
 gitlab:tile('#292961',`
  <polygon points="32,50 13,34 19,15 26,31 38,31 45,15 51,34" fill="#FC6D26"/>
  <polygon points="32,50 26,31 38,31" fill="#E24329"/>
 `),
 vercel:tile('#0a0a0c','<polygon points="32,16 50,47 14,47" fill="#ffffff"/>','#3b3d44'),
 cloudflare:tile('#F38020',`
  <path d="M16 42h33a7 7 0 0 0 1-14 12 12 0 0 0-23-3 8 8 0 0 0-11 8 7 7 0 0 0 0 9z" fill="#fff"/>
 `),
 supabase:tile('#1c1f24',`
  <path d="M35 12L17 35h15l-3 17 18-23H32l3-17z" fill="#3ECF8E"/>
 `,'#2e4f42'),
 firebase:tile('#1b2230',`
  <path d="M19 46l6-30 9 14 7-7 4 23-13 6-13-6z" fill="#FFCA28"/>
  <path d="M19 46l15-16 11 16-13 6-13-6z" fill="#FFA000"/>
 `),
 aws:tile('#232F3E',`
  <text x="32" y="34" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="16" fill="#fff">AWS</text>
  <path d="M17 42c9 5 21 5 30 0" fill="none" stroke="#FF9900" stroke-width="3.5" stroke-linecap="round"/>
  <polygon points="44,38 50,41 45,46" fill="#FF9900"/>
 `),
 linear:gtile('ln','#5E6AD2','#3b44a8',`
  <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" stroke-width="3.5"/>
  <path d="M18 39l17 7M16 32l24 10M21 24l24 10" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
 `),
 huggingface:tile('#FFD21E',`
  <circle cx="32" cy="31" r="17" fill="#FFBE0B" stroke="#92400e" stroke-width="2"/>
  <circle cx="26" cy="28" r="2.5" fill="#451a03"/><circle cx="38" cy="28" r="2.5" fill="#451a03"/>
  <path d="M25 35c3 4 11 4 14 0" fill="none" stroke="#451a03" stroke-width="3" stroke-linecap="round"/>
 `),
 localhost:gtile('lh','#0ea5e9','#1d4ed8',`
  <text x="32" y="30" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="13" fill="#bae6fd">LOCAL</text>
  <text x="32" y="46" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="16" fill="#ffffff">:3000</text>
 `),
 palette:gtile('pl','#007ACC','#004f8a',`
  <rect x="11" y="16" width="42" height="32" rx="6" fill="#0f172a" stroke="#7dd3fc" stroke-width="2"/>
  <text x="32" y="37" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="18" fill="#38bdf8">&gt;P</text>
 `),
 build:gtile('bd','#f97316','#c2410c',`
  <path d="M22 44l16-16M35 17l12 12-4 4-12-12 4-4z" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="20" cy="44" r="4" fill="#fff"/>
 `),
 debug:gtile('db','#10b981','#047857',`
  <polygon points="22,18 22,46 46,32" fill="#fff"/>
  <text x="48" y="21" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="11" fill="#d1fae5">F5</text>
 `),
 devtools:gtile('dv','#6366f1','#4338ca',`
  <path d="M24 22l-10 10 10 10M40 22l10 10-10 10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="32" y="37" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="12" fill="#e0e7ff">12</text>
 `),
 savekey:gtile('sv','#2563eb','#1e40af',`
  <rect x="15" y="14" width="34" height="36" rx="5" fill="#fff"/>
  <rect x="21" y="14" width="20" height="12" rx="2" fill="#3b82f6"/>
  <rect x="21" y="33" width="22" height="11" rx="2" fill="#93c5fd"/>
 `),
 undo:gtile('un','#8b5cf6','#6d28d9',`
  <path d="M20 28h17a10 10 0 1 1 0 20H24" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
  <polygon points="14,28 25,19 25,37" fill="#fff"/>
 `),
 reopentab:gtile('rt','#0ea5e9','#0369a1',`
  <rect x="12" y="18" width="40" height="28" rx="5" fill="none" stroke="#fff" stroke-width="3.2"/>
  <path d="M24 34a8 8 0 1 1 8 8" fill="none" stroke="#bae6fd" stroke-width="3.5" stroke-linecap="round"/>
  <polygon points="20,31 28,31 24,38" fill="#bae6fd"/>
 `),
 cliphist:gtile('ch','#14b8a6','#0f766e',`
  <rect x="16" y="16" width="32" height="36" rx="5" fill="#fff"/>
  <rect x="24" y="11" width="16" height="8" rx="3" fill="#99f6e4"/>
  <g stroke="#0f766e" stroke-width="3" stroke-linecap="round"><line x1="23" y1="29" x2="41" y2="29"/><line x1="23" y1="37" x2="41" y2="37"/><line x1="23" y1="44" x2="34" y2="44"/></g>
 `),
 // --- Brands & Apps ---
 cursor:tile('#14151a',`
  <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="32,10 51,21 32,32 13,21" fill="#ffffff" opacity=".92"/>
  <polygon points="32,32 51,21 51,43 32,54" fill="#9ca3af" opacity=".65"/>
  <polygon points="32,32 13,21 13,43 32,54" fill="#4b5563" opacity=".8"/>
 `,'#3b3e47'),
 windsurf:gtile('wf','#06b6d4','#0f766e',`
  <path d="M15 44c5-14 14-24 27-27-3 8-3 15 1 22-8-3-16-2-28 5z" fill="#ffffff"/>
  <path d="M22 49c8-5 17-6 27-2" fill="none" stroke="#99f6e4" stroke-width="3.5" stroke-linecap="round"/>
 `),
 grok:tile('#0a0a0c',`
  <circle cx="32" cy="32" r="17" fill="none" stroke="#ffffff" stroke-width="4.2"/>
  <line x1="17" y1="47" x2="49" y2="15" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round"/>
 `,'#3b3d44'),
 copilot:gtile('cp2','#1f2937','#111827',`
  <rect x="13" y="21" width="38" height="24" rx="10" fill="none" stroke="#ffffff" stroke-width="3.4"/>
  <path d="M22 21v-3a10 10 0 0 1 20 0v3" fill="none" stroke="#93c5fd" stroke-width="3.2"/>
  <rect x="21" y="29" width="6" height="8" rx="3" fill="#60a5fa"/>
  <rect x="37" y="29" width="6" height="8" rx="3" fill="#60a5fa"/>
 `),
 code:svg(`
  <path d="M47 7L24 27.5 14 19.5 9 22.5v19l5 3 10-8L47 57l9-4.5v-41L47 7zm0 13.5v23L31.5 32 47 20.5z" fill="#007ACC"/>
  <path d="M47 7l9 4.5v41L47 57V7z" fill="#1F9CF0"/>
  <path d="M47 7L14 44.5l-5-3v-19l5-3L47 57V43.5L23.5 32 47 20.5V7z" fill="#0065A9" opacity=".35"/>
 `),
 kakao:tile('#FEE500',`
  <path d="M32 16c-11.6 0-21 7.4-21 16.5 0 5.8 3.9 10.9 9.7 13.9l-2.4 8.7c-.2.7.6 1.2 1.2.8l10.2-6.8c.7.1 1.5.1 2.3.1 11.6 0 21-7.4 21-16.7S43.6 16 32 16z" fill="#3C1E1E"/>
  <text x="32" y="37" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="11.5" fill="#FEE500" letter-spacing="-.4">TALK</text>
 `),
 agy:svg(`
  <defs><linearGradient id="ag" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#38bdf8"/><stop offset="45%" stop-color="#34d399"/><stop offset="72%" stop-color="#fb923c"/><stop offset="100%" stop-color="#a855f7"/></linearGradient></defs>
  <path d="M12 53C19 29 25 10 32 10s13 19 20 43c-5-8-12-16-20-16s-15 8-20 16z" fill="url(#ag)"/>
 `),
 discord:tile('#5865F2',`
  <path d="M46.5 21.5a30 30 0 0 0-7.4-2.3l-.9 1.9a27 27 0 0 0-12.4 0l-.9-1.9a30 30 0 0 0-7.4 2.3C12.8 28.5 11.5 35.3 12.1 42a30 30 0 0 0 9 4.5l1.9-3.1a19 19 0 0 1-3-1.4l.7-.6a21 21 0 0 0 22.6 0l.7.6a19 19 0 0 1-3 1.4l1.9 3.1a30 30 0 0 0 9-4.5c.7-7.8-1.2-14.5-5.4-20.5zM25.5 37.8c-2 0-3.6-1.8-3.6-4s1.6-4 3.6-4 3.6 1.8 3.6 4-1.6 4-3.6 4zm13 0c-2 0-3.6-1.8-3.6-4s1.6-4 3.6-4 3.6 1.8 3.6 4-1.6 4-3.6 4z" fill="#fff"/>
 `),
 unity:tile('#22242a',`
  <path d="M32 12l17 9.8v19.6L32 51.2 15 41.4V21.8L32 12zm0 5.4L20.5 24 32 30.6 43.5 24 32 17.4zm-12.5 10.6v11l10.2 5.9V34L19.5 28zm25 0L34.3 34v10.9l10.2-5.9V28z" fill="#f3f4f6"/>
 `,'#454a54'),
 chatapp:tile('#121316',`
  <g fill="none" stroke="#ffffff" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">
   <circle cx="32" cy="32" r="7"/>
   <path d="M32 15a8 8 0 0 1 13.8 5.5L38 25M46.7 23.5a8 8 0 0 1-2.2 14.7L37 33.8M46.7 40.5a8 8 0 0 1-11.6 9.2L32 41M32 49a8 8 0 0 1-13.8-5.5L26 39M17.3 40.5a8 8 0 0 1 2.2-14.7L27 30.2M17.3 23.5a8 8 0 0 1 11.6-9.2L32 23"/>
  </g>
 `,'#3b3e47'),
 chat:tile('#10A37F',`
  <g fill="none" stroke="#ffffff" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">
   <circle cx="32" cy="32" r="7"/>
   <path d="M32 15a8 8 0 0 1 13.8 5.5L38 25M46.7 23.5a8 8 0 0 1-2.2 14.7L37 33.8M46.7 40.5a8 8 0 0 1-11.6 9.2L32 41M32 49a8 8 0 0 1-13.8-5.5L26 39M17.3 40.5a8 8 0 0 1 2.2-14.7L27 30.2M17.3 23.5a8 8 0 0 1 11.6-9.2L32 23"/>
  </g>
 `),
 claude:tile('#D97757',`
  <g stroke="#fff" stroke-width="3.6" stroke-linecap="round">
   <line x1="32" y1="14" x2="32" y2="50"/><line x1="14" y1="32" x2="50" y2="32"/>
   <line x1="19" y1="19" x2="45" y2="45"/><line x1="45" y1="19" x2="19" y2="45"/>
   <line x1="25" y1="15.5" x2="39" y2="48.5"/><line x1="48.5" y1="25" x2="15.5" y2="39"/>
  </g>
  <circle cx="32" cy="32" r="4.5" fill="#fff"/>
 `),
 gemini:gtile('gm','#1d4ed8','#7c3aed',`
  <defs><linearGradient id="gs" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#93c5fd"/><stop offset="50%" stop-color="#ffffff"/><stop offset="100%" stop-color="#f0abfc"/></linearGradient></defs>
  <path d="M32 10c2.2 13.2 8.8 19.8 22 22-13.2 2.2-19.8 8.8-22 22-2.2-13.2-8.8-19.8-22-22 13.2-2.2 19.8-8.8 22-22z" fill="url(#gs)"/>
 `),
 perplexity:tile('#1F808D',`
  <g fill="none" stroke="#fff" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
   <path d="M32 14v36M18 22l14 10 14-10M18 42l14-10 14 10"/>
   <rect x="20" y="22" width="24" height="20" rx="2"/>
  </g>
 `),
 studio:gtile('st','#2563eb','#06b6d4',`
  <path d="M26 14c1.6 9.5 6.5 14.4 16 16-9.5 1.6-14.4 6.5-16 16-1.6-9.5-6.5-14.4-16-16 9.5-1.6 14.4-6.5 16-16z" fill="#fff"/>
  <path d="M46 14c.8 4.4 3.2 6.8 7.5 7.5-4.3.8-6.7 3.2-7.5 7.5-.8-4.3-3.2-6.7-7.5-7.5 4.3-.7 6.7-3.1 7.5-7.5z" fill="#bae6fd"/>
 `),
 notebook:gtile('nb','#111827','#1e3a8a',`
  <path d="M16 44a16 16 0 0 1 32 0" fill="none" stroke="#60a5fa" stroke-width="4" stroke-linecap="round"/>
  <path d="M22 44a10 10 0 0 1 20 0" fill="none" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>
  <path d="M28 44a4 4 0 0 1 8 0" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
 `),
 github:tile('#181717',`
  <path d="M32 14a18 18 0 0 0-5.7 35.1c.9.2 1.2-.4 1.2-.9v-3.1c-5 1.1-6-2.1-6-2.1-.8-2.1-2-2.6-2-2.6-1.6-1.1.1-1.1.1-1.1 1.8.1 2.8 1.9 2.8 1.9 1.6 2.8 4.2 2 5.2 1.5.2-1.2.6-2 1.1-2.4-4-.5-8.2-2-8.2-8.9 0-2 .7-3.6 1.9-4.9-.2-.5-.8-2.3.2-4.8 0 0 1.5-.5 5 1.9a17 17 0 0 1 9 0c3.5-2.4 5-1.9 5-1.9 1 2.5.4 4.3.2 4.8 1.2 1.3 1.9 2.9 1.9 4.9 0 6.9-4.2 8.4-8.2 8.9.6.5 1.2 1.6 1.2 3.3v4.9c0 .5.3 1.1 1.2.9A18 18 0 0 0 32 14z" fill="#fff"/>
 `,'#3b3d44'),
 npm:tile('#CB3837',`
  <text x="32" y="40" text-anchor="middle" font-family="Consolas,Arial,sans-serif" font-weight="900" font-size="22" fill="#fff" letter-spacing="-1">npm</text>
 `),
 stack:tile('#ffffff',`
  <path d="M18 39v11h28V39h-4v7H22v-7h-4z" fill="#9ca3af"/>
  <path d="M24 41h16v3.5H24V41zm1-6.5l15.8 3.3-.7 3.4-15.8-3.3.7-3.4zm2.6-6.2l14.6 6.8-1.5 3.1-14.6-6.8 1.5-3.1zm4.6-5.5l12.4 10.3-2.2 2.7-12.4-10.3 2.2-2.7zm7.5-4.3l8.6 13.7-3 1.9-8.6-13.7 3-1.9z" fill="#F48024"/>
 `),
 mdn:tile('#1b1f2a',`
  <path d="M13 44V20h7l6 11 6-11h7v24h-6V30l-5 9h-4l-5-9v14h-6z" fill="#60a5fa"/>
  <rect x="43" y="39" width="9" height="5" rx="1" fill="#ffffff"/>
 `,'#3b82f6'),
 youtube:svg(`
  <rect x="4" y="12" width="56" height="40" rx="12" fill="#FF0000"/>
  <polygon points="26,22 26,42 44,32" fill="#ffffff"/>
 `),
 google:tile('#ffffff',`
  <path d="M49 32.5c0-1.3-.1-2.5-.3-3.7H32v7.2h9.6c-.4 2.2-1.7 4.1-3.6 5.4v4.5h5.8c3.4-3.1 5.2-7.8 5.2-13.4z" fill="#4285F4"/>
  <path d="M32 50c4.8 0 8.8-1.6 11.8-4.1l-5.8-4.5c-1.6 1.1-3.6 1.7-6 1.7-4.6 0-8.5-3.1-9.9-7.3h-6v4.6A18 18 0 0 0 32 50z" fill="#34A853"/>
  <path d="M22.1 35.8a10.8 10.8 0 0 1 0-7.6v-4.6h-6a18 18 0 0 0 0 16.8l6-4.6z" fill="#FBBC05"/>
  <path d="M32 21c2.6 0 5 .9 6.8 2.6l5.1-5.1A17.8 17.8 0 0 0 32 14a18 18 0 0 0-15.9 9.6l6 4.6c1.4-4.2 5.3-7.2 9.9-7.2z" fill="#EA4335"/>
 `),
 gmail:tile('#ffffff',`
  <path d="M13 45V23l6 4.5V45h-6z" fill="#4285F4"/>
  <path d="M51 45V23l-6 4.5V45h6z" fill="#34A853"/>
  <path d="M45 27.5L51 23v-3a3 3 0 0 0-4.8-2.4L45 18.5v9z" fill="#FBBC04"/>
  <path d="M19 27.5l13 9.7 13-9.7v-9l-13 9.7-13-9.7v9z" fill="#EA4335"/>
  <path d="M13 20v3l6 4.5v-9l-1.2-.9A3 3 0 0 0 13 20z" fill="#C5221F"/>
 `),
 drive:tile('#ffffff',`
  <polygon points="24,14 40,14 54,39 38,39" fill="#FBBC04"/>
  <polygon points="10,39 24,14 32,28 18,52" fill="#0F9D58"/>
  <polygon points="18,52 26,39 54,39 46,52" fill="#4285F4"/>
 `),
 calendar:tile('#ffffff',`
  <rect x="14" y="14" width="36" height="9" rx="2" fill="#4285F4"/>
  <rect x="14" y="42" width="26" height="8" rx="2" fill="#34A853"/>
  <rect x="42" y="23" width="8" height="19" fill="#FBBC04"/>
  <polygon points="40,50 50,42 40,42" fill="#EA4335"/>
  <text x="31" y="39" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="16" fill="#1d4ed8">31</text>
 `),
 meet:tile('#ffffff',`
  <rect x="11" y="20" width="28" height="24" rx="5" fill="#00AC47"/>
  <path d="M11 25a5 5 0 0 1 5-5h7v10H11v-5z" fill="#0066DA"/>
  <path d="M39 26l12-8v28l-12-8V26z" fill="#00832D"/>
  <rect x="23" y="20" width="16" height="10" fill="#FFBA00"/>
  <rect x="11" y="34" width="12" height="10" rx="2" fill="#EA4335"/>
 `),
 naver:tile('#03C75A',`
  <path d="M19 46V18h9.5l7.5 13V18H45v28h-9.5L28 33v13h-9z" fill="#ffffff"/>
 `),
 map:tile('#03C75A',`
  <path d="M32 13c-8.3 0-15 6.6-15 14.8C17 38.6 32 52 32 52s15-13.4 15-24.2C47 19.6 40.3 13 32 13z" fill="#ffffff"/>
  <circle cx="32" cy="28" r="6" fill="#03C75A"/>
 `),
 translate:tile('#ffffff',`
  <rect x="10" y="12" width="26" height="28" rx="5" fill="#4285F4"/>
  <text x="23" y="32" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="17" fill="#fff">G</text>
  <rect x="28" y="24" width="26" height="28" rx="5" fill="#e5e7eb" stroke="#cbd5e1"/>
  <text x="41" y="44" text-anchor="middle" font-family="Malgun Gothic,sans-serif" font-weight="800" font-size="16" fill="#374151">문</text>
 `),
 notion:tile('#ffffff',`
  <rect x="14" y="14" width="36" height="36" rx="5" fill="none" stroke="#111827" stroke-width="3.5"/>
  <text x="32" y="41" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="26" fill="#111827">N</text>
 `),
 slack:tile('#ffffff',`
  <rect x="25" y="12" width="6" height="17" rx="3" fill="#36C5F0"/>
  <circle cx="20" cy="26" r="3.2" fill="#36C5F0"/>
  <rect x="35" y="25" width="17" height="6" rx="3" fill="#2EB67D"/>
  <circle cx="38" cy="20" r="3.2" fill="#2EB67D"/>
  <rect x="33" y="35" width="6" height="17" rx="3" fill="#ECB22E"/>
  <circle cx="44" cy="38" r="3.2" fill="#ECB22E"/>
  <rect x="12" y="33" width="17" height="6" rx="3" fill="#E01E5A"/>
  <circle cx="26" cy="44" r="3.2" fill="#E01E5A"/>
 `),
 teams:tile('#505AC9',`
  <circle cx="44" cy="21" r="5" fill="#a5b4fc"/>
  <path d="M38 28h11a4 4 0 0 1 4 4v10a6 6 0 0 1-6 6h-5V28z" fill="#7c86e8"/>
  <rect x="12" y="20" width="26" height="26" rx="5" fill="#3b44a8" stroke="#c7d2fe" stroke-width="1.5"/>
  <text x="25" y="39" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="18" fill="#fff">T</text>
 `),

 // --- System Apps ---
 terminal:gtile('tm','#1f2937','#111827',`
  <rect x="9" y="12" width="46" height="40" rx="6" fill="#0f172a" stroke="#475569" stroke-width="2"/>
  <path d="M18 26l8 6-8 6" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="30" y1="38" x2="44" y2="38" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
 `),
 tasks:gtile('tk','#0284c7','#0369a1',`
  <path d="M8 42l10-16 10 12 10-20 10 14 8-8v24a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6v-6z" fill="#38bdf8"/>
  <path d="M8 42l10-16 10 12 10-20 10 14 8-8" fill="none" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
 `),
 calc:gtile('ca','#334155','#1e293b',`
  <rect x="14" y="12" width="36" height="12" rx="3" fill="#bae6fd"/>
  <g fill="#94a3b8"><rect x="14" y="29" width="9" height="8" rx="2"/><rect x="27" y="29" width="9" height="8" rx="2"/><rect x="14" y="41" width="9" height="9" rx="2"/><rect x="27" y="41" width="9" height="9" rx="2"/></g>
  <rect x="40" y="29" width="10" height="21" rx="3" fill="#38bdf8"/>
 `),
 note:gtile('nt','#38bdf8','#0284c7',`
  <rect x="13" y="11" width="38" height="44" rx="5" fill="#f8fafc"/>
  <rect x="13" y="11" width="38" height="10" rx="4" fill="#0ea5e9"/>
  <g stroke="#94a3b8" stroke-width="3" stroke-linecap="round"><line x1="20" y1="29" x2="44" y2="29"/><line x1="20" y1="37" x2="44" y2="37"/><line x1="20" y1="45" x2="36" y2="45"/></g>
 `),
 paint:gtile('pt','#f8fafc','#dbeafe',`
  <path d="M32 10C19.8 10 10 19.3 10 31s9.8 21 22 21c3.4 0 5.5-2.1 5.5-4.8 0-1.4-.5-2.5-1.2-3.4-.7-.9-.2-2.3 1-2.3h4.2c6.9 0 12.5-5.3 12.5-11.8C54 18.8 44.2 10 32 10z" fill="#fbbf24"/>
  <circle cx="22" cy="25" r="4" fill="#ef4444"/><circle cx="32" cy="19" r="4" fill="#3b82f6"/><circle cx="43" cy="24" r="4" fill="#22c55e"/><circle cx="22" cy="36" r="4" fill="#a855f7"/>
 `),

 // --- Folders (Windows 11 Fluent Style) ---
 folder:folderSvg('#fcd34d','#f59e0b','<rect x="22" y="42" width="20" height="6" rx="3" fill="#0284c7"/>'),
 project:folderSvg('#38bdf8','#0284c7','<path d="M25 33l-5 5 5 5M39 33l5 5-5 5M34 31l-4 14" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
 desktop:gtile('dt','#38bdf8','#1d4ed8',`
  <rect x="10" y="13" width="44" height="30" rx="4" fill="#0f172a" stroke="#e0f2fe" stroke-width="2.5"/>
  <rect x="13" y="16" width="38" height="24" rx="2" fill="#38bdf8"/>
  <rect x="26" y="43" width="12" height="5" fill="#e2e8f0"/><rect x="20" y="48" width="24" height="3.5" rx="1.5" fill="#f8fafc"/>
 `),
 downloads:folderSvg('#60a5fa','#2563eb','<path d="M32 27v16m-7-6l7 7 7-7" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
 docs:folderSvg('#93c5fd','#3b82f6','<g stroke="#fff" stroke-width="3" stroke-linecap="round"><line x1="21" y1="32" x2="43" y2="32"/><line x1="21" y1="39" x2="43" y2="39"/><line x1="21" y1="46" x2="35" y2="46"/></g>'),
 pictures:folderSvg('#2dd4bf','#0d9488','<circle cx="24" cy="31" r="3.5" fill="#fef08a"/><path d="M16 48l10-10 7 6 7-8 8 12H16z" fill="#fff" opacity=".92"/>'),
 movies:folderSvg('#a78bfa','#7c3aed','<polygon points="27,29 27,47 43,38" fill="#fff"/>'),
 music:folderSvg('#f472b6','#db2777','<path d="M26 44V28l15-3v15" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="44" r="4" fill="#fff"/><circle cx="38" cy="41" r="4" fill="#fff"/>'),
 computer:gtile('pc','#64748b','#334155',`
  <rect x="11" y="13" width="42" height="28" rx="4" fill="#38bdf8" stroke="#f1f5f9" stroke-width="2.5"/>
  <rect x="18" y="45" width="28" height="7" rx="3" fill="#e2e8f0"/><circle cx="40" cy="48.5" r="2" fill="#22c55e"/>
 `),
 recent:gtile('rc','#38bdf8','#2563eb',`
  <circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="4"/>
  <path d="M32 21v12l8 5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
 `),

 // --- Media ---
 play:svg(`
  <circle cx="32" cy="32" r="26" fill="#181b22" stroke="#ffffff" stroke-opacity=".28" stroke-width="2.5"/>
  <polygon points="22,20 22,44 37,32" fill="#ffffff"/>
  <rect x="40" y="21" width="5" height="22" rx="2" fill="#ffffff"/>
 `),
 prev:gtile('pv','#4f46e5','#3730a3',`
  <rect x="17" y="20" width="5.5" height="24" rx="2" fill="#fff"/>
  <polygon points="45,20 45,44 25,32" fill="#fff"/>
 `),
 next:gtile('nx','#4f46e5','#3730a3',`
  <polygon points="19,20 19,44 39,32" fill="#fff"/>
  <rect x="41.5" y="20" width="5.5" height="24" rx="2" fill="#fff"/>
 `),
 stopmedia:gtile('sm','#ef4444','#b91c1c','<rect x="21" y="21" width="22" height="22" rx="4" fill="#fff"/>'),
 mute:svg(`
  <circle cx="32" cy="32" r="26" fill="#181b22" stroke="#ffffff" stroke-opacity=".28" stroke-width="2.5"/>
  <path d="M16 26h7l10-8v28l-10-8h-7z" fill="#ffffff"/>
  <path d="M39 26l10 12M49 26L39 38" stroke="#ff6b6b" stroke-width="4" stroke-linecap="round"/>
 `),
 down:gtile('vd','#0ea5e9','#0369a1',`
  <path d="M16 26h7l10-8v28l-10-8h-7z" fill="#fff"/>
  <path d="M40 27a7 7 0 0 1 0 10" fill="none" stroke="#bae6fd" stroke-width="3.6" stroke-linecap="round"/>
 `),
 up:gtile('vu','#10b981','#047857',`
  <path d="M14 26h7l10-8v28l-10-8h-7z" fill="#fff"/>
  <path d="M37 26a8 8 0 0 1 0 12M43 21a14 14 0 0 1 0 22" fill="none" stroke="#d1fae5" stroke-width="3.4" stroke-linecap="round"/>
 `),
 mixer:gtile('mx','#1e293b','#0f172a',`
  <g stroke-width="4" stroke-linecap="round">
   <line x1="20" y1="16" x2="20" y2="48" stroke="#334155"/><line x1="20" y1="30" x2="20" y2="48" stroke="#38bdf8"/><circle cx="20" cy="30" r="4.5" fill="#fff"/>
   <line x1="32" y1="16" x2="32" y2="48" stroke="#334155"/><line x1="32" y1="22" x2="32" y2="48" stroke="#a855f7"/><circle cx="32" cy="22" r="4.5" fill="#fff"/>
   <line x1="44" y1="16" x2="44" y2="48" stroke="#334155"/><line x1="44" y1="36" x2="44" y2="48" stroke="#34d399"/><circle cx="44" cy="36" r="4.5" fill="#fff"/>
  </g>
 `),

 // --- Window Management ---
 showdesk:winSnap('<rect x="16" y="42" width="32" height="5" rx="2" fill="#38bdf8"/>'),
 overview:gtile('ov','#2563eb','#1e40af',`
  <rect x="12" y="14" width="18" height="15" rx="3" fill="#fff"/>
  <rect x="34" y="14" width="18" height="15" rx="3" fill="#93c5fd"/>
  <rect x="12" y="34" width="18" height="15" rx="3" fill="#93c5fd"/>
  <rect x="34" y="34" width="18" height="15" rx="3" fill="#fff"/>
 `),
 left:winSnap('<rect x="14" y="23" width="17" height="24" rx="2" fill="#38bdf8"/>'),
 right:winSnap('<rect x="33" y="23" width="17" height="24" rx="2" fill="#38bdf8"/>'),
 max:winSnap('<rect x="14" y="23" width="36" height="24" rx="2" fill="#38bdf8"/>'),
 min:winSnap('<rect x="20" y="39" width="24" height="5" rx="2" fill="#93c5fd"/>'),
 capture:gtile('cp','#0284c7','#0369a1',`
  <rect x="13" y="14" width="38" height="36" rx="5" fill="none" stroke="#bae6fd" stroke-width="2.5" stroke-dasharray="6 4"/>
  <circle cx="24" cy="40" r="5" fill="none" stroke="#fff" stroke-width="3"/>
  <circle cx="40" cy="40" r="5" fill="none" stroke="#fff" stroke-width="3"/>
  <path d="M27 36l13-16M37 36L24 20" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/>
 `),
 emoji:svg(`
  <defs><radialGradient id="em" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/></radialGradient></defs>
  <circle cx="32" cy="32" r="25" fill="url(#em)"/>
  <circle cx="23" cy="27" r="3.5" fill="#451a03"/><circle cx="41" cy="27" r="3.5" fill="#451a03"/>
  <path d="M21 37c2.8 6 19.2 6 22 0" fill="none" stroke="#451a03" stroke-width="3.8" stroke-linecap="round"/>
 `),
 search:gtile('sr','#38bdf8','#2563eb',`
  <circle cx="28" cy="28" r="13" fill="none" stroke="#fff" stroke-width="4.5"/>
  <line x1="38" y1="38" x2="49" y2="49" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
 `),

 // --- Settings ---
 settings:gtile('sg','#3b82f6','#1d4ed8',`
  <circle cx="32" cy="32" r="16" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="6.5 6.1"/>
  <circle cx="32" cy="32" r="9.5" fill="none" stroke="#fff" stroke-width="4"/>
 `),
 display:gtile('dp','#0ea5e9','#2563eb',`
  <rect x="11" y="14" width="42" height="28" rx="4" fill="none" stroke="#fff" stroke-width="3.5"/>
  <circle cx="32" cy="28" r="6" fill="#fef08a"/>
  <line x1="22" y1="49" x2="42" y2="49" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
 `),
 sound:gtile('sd','#14b8a6','#0f766e',`
  <path d="M15 26h7l10-8v28l-10-8h-7z" fill="#fff"/>
  <path d="M38 25a9 9 0 0 1 0 14M44 20a15 15 0 0 1 0 24" fill="none" stroke="#ccfbf1" stroke-width="3.2" stroke-linecap="round"/>
 `),
 bluetooth:tile('#0082FC',`
  <path d="M23 22l18 18-9 9V15l9 9-18 18" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
 `),
 network:gtile('nw','#0284c7','#1d4ed8',`
  <path d="M14 27a26 26 0 0 1 36 0M20 35a17 17 0 0 1 24 0M26 42a8 8 0 0 1 12 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="48" r="3.5" fill="#fff"/>
 `),
 storage:gtile('st2','#f59e0b','#d97706',`
  <rect x="11" y="20" width="42" height="24" rx="5" fill="#fff"/>
  <rect x="16" y="29" width="22" height="6" rx="3" fill="#f59e0b"/>
  <circle cx="45" cy="32" r="3" fill="#10b981"/>
 `),
 power:gtile('pw','#22c55e','#15803d',`
  <rect x="11" y="21" width="38" height="22" rx="4" fill="none" stroke="#fff" stroke-width="3.5"/>
  <rect x="50" y="27" width="4" height="10" rx="1.5" fill="#fff"/>
  <polygon points="31,24 23,34 30,34 28,41 37,30 30,30" fill="#fef08a"/>
 `),
 updates:gtile('up2','#2563eb','#1e40af',`
  <path d="M47 32a15 15 0 1 1-4.4-10.6" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/>
  <polygon points="46,14 48,26 36,24" fill="#fff"/>
 `),
 mouse:gtile('ms','#64748b','#334155',`
  <rect x="20" y="12" width="24" height="40" rx="12" fill="#f8fafc"/>
  <rect x="30" y="18" width="4" height="10" rx="2" fill="#38bdf8"/>
 `)
}

const HOST_MAP={
 'music.youtube.com':'ytmusic','youtube.com':'youtube','youtu.be':'youtube',
 'mail.google.com':'gmail','gmail.com':'gmail',
 'docs.google.com':'gdocs','sheets.google.com':'gsheets',
 'google.com':'google','drive.google.com':'drive','calendar.google.com':'calendar','meet.google.com':'meet','translate.google.com':'translate',
 'github.com':'github','gitlab.com':'gitlab','npmjs.com':'npm','stackoverflow.com':'stack','developer.mozilla.org':'mdn',
 'vercel.com':'vercel','cloudflare.com':'cloudflare','supabase.com':'supabase','firebase.google.com':'firebase',
 'aws.amazon.com':'aws','linear.app':'linear','huggingface.co':'huggingface','figma.com':'figma',
 'chatgpt.com':'chat','openai.com':'chatapp','claude.ai':'claude','gemini.google.com':'gemini','perplexity.ai':'perplexity',
 'aistudio.google.com':'studio','notebooklm.google.com':'notebook',
 'chzzk.naver.com':'chzzk','map.naver.com':'map','naver.com':'naver','notion.so':'notion',
 'slack.com':'slack','teams.microsoft.com':'teams','discord.com':'discord',
 'netflix.com':'netflix','twitch.tv':'twitch','disneyplus.com':'disney','melon.com':'melon','spotify.com':'spotify',
 'instagram.com':'instagram','x.com':'xtwitter','twitter.com':'xtwitter','reddit.com':'reddit','threads.net':'threads',
 'coupang.com':'coupang','canva.com':'canva','steampowered.com':'steam'
}
function brandForUrl(raw){
 try{
  const host=new URL(raw).hostname.replace(/^www\./,'').toLowerCase()
  for(const [domain,key] of Object.entries(HOST_MAP)){
   if(host===domain||host.endsWith('.'+domain))return BRAND_SVGS[key]
  }
 }catch{}
 return null
}
const CUSTOM_TILE_COLORS={
 globe:['#0284c7','#1d4ed8'],link:['#0ea5e9','#2563eb'],'folder-open':['#fcd34d','#f59e0b'],
 terminal:['#334155','#0f172a'],'code-xml':['#007ACC','#005A9E'],rocket:['#f97316','#ea580c'],
 star:['#eab308','#ca8a04'],bookmark:['#ec4899','#be185d'],play:['#10b981','#047857'],
 'gamepad-2':['#8b5cf6','#6d28d9'],music:['#ec4899','#9d174d'],sparkles:['#6366f1','#4338ca'],
 wrench:['#64748b','#334155'],monitor:['#0ea5e9','#0369a1']
}
const COLOR_GRADIENTS={
 red:['#ef4444','#b91c1c'],orange:['#f97316','#c2410c'],yellow:['#eab308','#a16207'],
 green:['#22c55e','#15803d'],cyan:['#06b6d4','#0e7490'],blue:['#3b82f6','#1d4ed8'],purple:['#a855f7','#7e22ce']
}
function emojiTileSvg(emoji,color){
 const [c1,c2]=COLOR_GRADIENTS[color]||['#334155','#1e293b']
 const safe=String(emoji).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const len=Array.from(String(emoji)).length
 const size=len<=1?32:len===2?24:18
 return gtile('et',c1,c2,`<text x="32" y="${len<=1?43:39}" text-anchor="middle" font-family="Segoe UI Emoji,Apple Color Emoji,Malgun Gothic,Arial,sans-serif" font-weight="800" font-size="${size}" fill="#ffffff">${safe}</text>`)
}
function customTileSvg(iconName,lucideSvgBody,color=''){
 if(!color&&iconName==='folder-open')return BRAND_SVGS.folder
 const [c1,c2]=COLOR_GRADIENTS[color]||CUSTOM_TILE_COLORS[iconName]||['#3b82f6','#1d4ed8']
 const m=String(lucideSvgBody).match(/<svg[^>]*>([\s\S]*?)<\/svg>/i)
 const inner=(m?m[1]:String(lucideSvgBody)).replace(/stroke="currentColor"/g,'stroke="#ffffff"')
 return gtile('ct',c1,c2,`<g transform="translate(14 14) scale(1.5)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`)
}

module.exports={BRAND_SVGS,brandForUrl,customTileSvg,emojiTileSvg}
