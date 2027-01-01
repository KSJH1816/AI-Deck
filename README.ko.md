# AI Deck

[![Downloads](https://img.shields.io/github/downloads/KSJH1816/AI-Deck/total?style=for-the-badge&logo=github&label=Downloads&color=22c55e)](https://github.com/KSJH1816/AI-Deck/releases)
[![Latest Release](https://img.shields.io/github/v/release/KSJH1816/AI-Deck?style=for-the-badge&label=Release&color=3b82f6)](https://github.com/KSJH1816/AI-Deck/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/KSJH1816/AI-Deck/ci.yml?style=for-the-badge&label=CI)](https://github.com/KSJH1816/AI-Deck/actions)
[![License: MIT](https://img.shields.io/github/license/KSJH1816/AI-Deck?style=for-the-badge&color=a855f7)](LICENSE)

[English](README.md) · **한국어 (Korean)** · [Windows 설치 / 포터블 다운로드](https://github.com/KSJH1816/AI-Deck/releases/latest) · [보안 모델](SECURITY.md) · [기여 가이드](CONTRIBUTING.md)

**로컬 AI 잔여량 모니터, 실시간 PC 하드웨어·온도·오디오 믹서, 원터치 스트림덱 스타일 컨트롤러** — 거치한 스마트폰, 갤럭시 Z 폴드(커버·펼침), 태블릿, PC 브라우저에서 사설 LAN만으로 안전하게 사용할 수 있습니다.

---

## 다운로드 vs 오픈소스 실행

| 방식 | 추천 대상 | 실행 방법 |
|---|---|---|
| **[Windows 설치 파일 (`AI-Deck-Setup-x64.exe`)](https://github.com/KSJH1816/AI-Deck/releases/latest)** | 일반 사용자 (Node.js 불필요) | `.exe` 다운로드 → 설치 → Windows 트레이 자동 실행 |
| **[무설치 포터블 (`win-x64-standalone.zip`)](https://github.com/KSJH1816/AI-Deck/releases/latest)** | 무설치 / 포터블 선호자 | 압축 해제 → `AI-Deck-Tray.exe` 더블클릭 |
| **오픈소스 직접 실행 (`git clone`)** | 개발자 / 커스터마이징 | 저장소 클론 → `npm ci --omit=dev` → `AI-Deck.cmd` |

---

## 스크린샷

| 15칸 스트림덱 + AI 에이전트 배너 · 재생곡 (`1280×800`) | PC 리소스 · 온도 · AI 스파크라인 (`1280×800`) |
|---|---|
| ![Stream Deck 15-Slot](docs/images/desktop-streamdeck-15.png) | ![Desktop PC and AI](docs/images/desktop-pc-ai.png) |

| Windows Core Audio 앱별 볼륨 믹서 (`1280×800`) | 스마트폰 가로 — 커스텀 키캡 + AI (`844×390`) |
|---|---|
| ![Per-App Audio Mixer](docs/images/audio-mixer.png) | ![Phone Landscape](docs/images/phone-landscape.png) |

| 갤럭시 Z 폴드 펼침 — 15칸 데크 (`717×841`) | 태블릿 세로 — PC + AI (`768×1024`) |
|---|---|
| ![Fold Unfolded](docs/images/fold-unfolded.png) | ![Tablet PC and AI](docs/images/tablet-pc-ai.png) |

---

## 주요 기능

- **화면 구성 (3가지 중 2개 선택)**: 작은 거치 화면에 맞춰 `PC 리소스 · 온도`, `AI 잔여량`, `바로가기` 중 반드시 2개만 선택해 표시하며 1탭 조합 전환과 `↕` 위/아래 순서 전환을 지원합니다.
- **다중 계정 & 11개 AI 플랫폼 모니터링 + 사용량 분석**:
  - **OpenAI Codex**: `PATH`에서 `codex`를 자동 감지하며, 격리된 `CODEX_HOME` 프로필로 **여러 계정을 동시에 등록·전환**할 수 있습니다(PC 기본 CLI 로그인 유지).
  - **Google Antigravity (`agy`)**: `Gemini` 및 `Claude + GPT` 모델 그룹 한도·요금제를 추적하고 **계정별 스냅샷 캐시**로 대시보드에서 계정을 바꿔 볼 수 있습니다.
  - **11개 AI 플랫폼 무료/유료 정책 지원**: Codex, Antigravity(Gemini / Claude + GPT), Claude / Claude Code(`claude-statusline.js` 훅), GitHub Copilot(`gh` CLI 자동 연동), Cursor(로컬 SQLite 요금제 자동 감지), Gemini CLI, ChatGPT, Perplexity, Windsurf, Grok. 유료 계정은 잔여량(지원 시)을 표시하고 무료 계정은 `무료 계정 / 한도 표시 불가`로 명확히 구분합니다.
  - **7일 이력 스파크라인 · 소진 속도 예측 · 에이전트 알림 훅**: `usage-history.json`에 추이를 저장해 인라인 스파크라인과 소진 예상 시간(ETA), 저잔여량 알림(`20%` / `10%`)을 제공하며, [claude-notify.js](claude-notify.js) 훅으로 Claude Code 등의 **승인 대기 / 완료 / 오류** 알림과 1탭 **PC 창 열기**를 지원합니다.
  - **AI 리소스 조회 주기 선택**: PC·폰에서 `30초 · 1분 · 3분 · 5분(기본) · 10분 · 30분` 선택 (`settings.json` 저장).
- **실시간 PC 리소스 · 온도 · 네트워크 · 상위 프로세스**:
  - **CPU** 사용률/스레드/클럭 + 온도(**LibreHardwareMonitor** WMI / HTTP `8085`, OpenHardwareMonitor, Windows ThermalZone 자동 감지) + 인라인 **스파크라인** & **과열 경고**(`CPU ≥ 85°C` / `GPU ≥ 80°C`)
  - **GPU** 사용률·온도(`°C`)·VRAM·전력(`W`)·팬(`%`) (`nvidia-smi` 및 **AMD / Intel GPU** Windows 폴백)
  - **RAM**, **시스템 디스크**, 실시간 **네트워크 속도(`↓/↑ Mbps`)**, 클릭 시 **메모리 상위 프로세스 TOP 6**(읽기 전용)
- **스마트 스트림덱 스튜디오 & 133종 개발자·일상 바로가기**:
  - **내장 바로가기 133종**: 개발 도구(VS Code, Cursor, Visual Studio, JetBrains, Android Studio, Docker, Figma, Postman, Blender, Unreal, OBS 등)와 개인 일상 앱(Chrome/Edge/웨일/Brave, Steam/Battle.net/Riot/Xbox, Netflix/YouTube Music/치지직/Twitch/Disney+/멜론/Spotify, SNS, 오피스, 카카오톡, Discord, PC 잠금, **기본 마이크 음소거**, **서버 동기화 포모도로 타이머**) + 34개 네이티브 앱 `.exe` 아이콘 자동 추출
  - **유연한 그리드(`6 / 8 / 12 / 15칸`, 최대 5×3)** + **드래그 앤 드롭 슬롯 배치** + **1클릭 추천 프로필 팩 3종**(`개발자 풀스택`, `크리에이터 · 방송`, `일상 · 엔터테인먼트`)
  - **활성 창 자동 프로필 전환**: PC에서 VS Code, Unity, OBS, Discord, Steam 등 창을 바꾸면 연결된 페이지로 폰 화면이 자동 전환(페이지별 앱 지정 + 수동 잠금 지원)
  - **현재 재생곡 바 & 앱별 오디오 믹서**: Spotify, YouTube, YouTube Music, Twitch, 치지직, 멜론, VLC 재생 정보와 `⏮⏯⏭` 컨트롤 + Windows Core Audio **마스터 및 실행 앱별 볼륨 슬라이더**
  - **스트림덱 커스텀 버튼 스튜디오**: 최대 60개 커스텀 버튼 × 5가지 유형(`웹 URL`, `앱·폴더`, `키보드 실시간 녹화 단축키`, `텍스트 자동 붙여넣기`, `2~6단계 멀티 액션`), **직접 이미지 업로드(`128×128` PNG)**, 이모지 배지, 14종 아이콘, **8색 키캡**, **1~16 동적 페이지**
- **실시간 SSE · 다중 기기 등록 · 클립보드 공유 · OLED 거치대 모드**:
  - **실시간 SSE (`/events`)** 즉시 동기화, **최대 6대** 폰/폴드/태블릿 동시 등록(기기별 **제어 허용 / 보기 전용** 권한 전환, 개별 삭제, DPAPI 암호화 `phone.dat`, LAN 아이콘 인증, 선택적 **PC ↔ 폰 클립보드 공유**)
  - **전 기기 반응형 & 거치대 모드**: 폴드 커버/펼침, 태블릿, 스마트폰, 데스크톱 대응, **5종 테마**, **PWA**, **화면 켜짐 유지**, **OLED 야간 감광 + 번인 방지 픽셀 시프트**, **유휴 시계 스크린세이버**, **배터리 표시**, **햅틱 진동**, 보안 검수 미리보기 포함 **백업 · 복원(`.aideck.json`)**

---

## 빠른 시작 (Windows)

### 요구 사항 (소스 직접 실행 시)
- **Windows 10 / 11 (x64)** (내장 `.NET Framework 4.x` `csc.exe` 사용 — 별도 .NET SDK 불필요)
- **Node.js 22+** *(릴리즈의 `Setup.exe` 또는 `standalone.zip` 사용 시 불필요)*
- 선택 AI CLI: OpenAI Codex CLI (`@openai/codex`), Google Antigravity CLI (`agy`), Claude Code
- 선택 CPU 온도 연동: 데스크톱 CPU 온도가 Windows 기본 센서로 잡히지 않을 경우 [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor)를 **관리자 권한**으로 실행하거나 LHM에서 **`Options → Remote Web Server → Run`**(포트 `8085`)을 켜면 자동 연동됩니다.

### 실행
1. 저장소 클론 및 의존성 설치:
   ```powershell
   git clone https://github.com/KSJH1816/AI-Deck.git
   cd AI-Deck
   npm ci --omit=dev
   ```
2. **`AI-Deck.cmd`** 더블클릭 (`DeckAction.exe`와 `AI-Deck-Tray.exe`를 자동 컴파일하고 트레이에서 실행 후 `http://127.0.0.1:43820`을 엽니다.)
   - 콘솔 로그가 필요하면 `AI-Deck.cmd --console` 또는 `npm run open`을 실행하세요.
3. 스마트폰 / 태블릿 연결:
   - PC 헤더의 **`폰 연결`** 클릭 → 사설 LAN IP 선택 → 2분간 유효한 QR 생성 → 폰 기본 카메라로 스캔

### 선택 사항: Claude Code 실시간 한도 & 알림 훅 연동
`~/.claude/settings.json`에 아래 설정을 추가하세요(기존 상태줄을 유지하려면 `AI_DECK_CHAIN_STATUSLINE` 환경변수 설정):

```json
{
  "statusLine": {
    "type": "command",
    "command": "node \"C:/path/to/AI-Deck/claude-statusline.js\""
  },
  "hooks": {
    "Notification": [{ "hooks": [{ "type": "command", "command": "node \"C:/path/to/AI-Deck/claude-notify.js\" --status approval --agent \"Claude Code\" --app code" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node \"C:/path/to/AI-Deck/claude-notify.js\" --status done --agent \"Claude Code\" --app code" }] }]
  }
}
```

---

## 테스트

```powershell
# 단위 테스트 (파서, 다중 계정 캐시, 마스킹, 조회 주기, 스트림덱 검증, 이력 분석 등 18건)
npm test

# Edge Playwright 페어링 · 재연결 · 등록 해제 스모크 테스트
npm run smoke
```

---

## 라이선스 및 상표권 고지

- [MIT License](LICENSE)로 배포됩니다. 오픈소스 의존성 및 내장 런타임 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)를 참고하세요.
- **미서명 오픈소스 빌드 안내**: GitHub Releases의 Windows 실행 파일은 유료 EV 코드 서명이 없어 최초 실행 시 Windows SmartScreen 경고가 뜰 수 있습니다(`추가 정보 → 실행`). 소스를 직접 확인하고 `AI-Deck.cmd`로 로컬 컴파일해 실행할 수도 있습니다.
- **상표권 면책**: AI Deck은 독립 오픈소스 프로젝트이며 Corsair/Elgato(Stream Deck®), Microsoft, OpenAI, Google, Anthropic 등 언급된 어떠한 기업과도 공식 제휴 관계가 아닙니다. 모든 제품명·로고·상표는 각 권리자의 자산이며 바로가기 식별 용도로만 사용됩니다.
