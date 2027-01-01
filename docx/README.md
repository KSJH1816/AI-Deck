# AI Deck (한국어 가이드)

**AI Deck**은 스마트폰·갤럭시 Z 폴드·태블릿·PC 브라우저에서 **AI 잔여량 모니터링**, **실시간 PC 리소스·온도 확인**, **스트림덱 스타일 PC 원터치 제어**를 사설 LAN 환경에서 안전하게 사용할 수 있는 Windows용 오픈소스 대시보드입니다.

---

## 주요 기능

- **화면 구성 (3가지 중 2개 선택)**: 작은 거치 화면에서도 한눈에 보이도록 `PC 리소스 · 온도`, `AI`, `바로가기` 중 2개를 선택해 배치하고 `↕` 버튼으로 위/아래 순서를 바꿀 수 있습니다.
- **다중 AI 플랫폼 & 다중 계정 모니터링**:
  - **Codex (OpenAI)**: 격리된 `CODEX_HOME` 프로필로 여러 계정을 동시에 등록·전환
  - **Antigravity (Google)**: `Gemini` / `Claude + GPT` 모델 그룹 한도 및 계정별 스냅샷 캐시 전환
  - **11개 AI 플랫폼 지원**: Claude / Claude Code(`claude-statusline.js` 훅), GitHub Copilot, Cursor, Gemini CLI, ChatGPT, Perplexity, Windsurf, Grok (유료 계정은 잔여량 표시, 무료 계정은 `무료 계정 / 한도 표시 불가`)
  - **이력 스파크라인 · 소진 속도 예측 · 에이전트 알림 훅** (`claude-notify.js`)
  - **AI 리소스 조회 주기 선택**: `30초 · 1분 · 3분 · 5분(기본) · 10분 · 30분`
- **실시간 PC 리소스 · 온도 · 오디오 믹서**:
  - CPU 사용률/클럭/온도(LibreHardwareMonitor WMI 또는 HTTP 8085 자동 연동), GPU 사용률/온도/VRAM/전력/팬(`nvidia-smi` 및 AMD/Intel 폴백), RAM, 디스크, 네트워크 속도(`↓/↑ Mbps`), 메모리 상위 프로세스 TOP 6
  - Windows Core Audio **마스터 + 실행 중인 앱별 볼륨 믹서** 및 기본 마이크 음소거 토글
- **스마트 스트림덱 스튜디오**:
  - 개발자·일상용 내장 바로가기 **133종** + 실제 `.exe` 아이콘 추출
  - **6 / 8 / 12 / 15칸(5×3)** 유연한 그리드, 드래그 슬롯 배치, **활성 창 자동 프로필 전환**, 1클릭 추천 프로필 팩 3종
  - 커스텀 버튼 5종(`웹 URL`, `앱·폴더`, `단축키 실시간 녹화`, `텍스트 붙여넣기`, `멀티 액션`), 직접 이미지 업로드(`128×128` PNG), 이모지 배지, 8색 키캡, 최대 16페이지
  - **현재 재생곡 바** & **서버 동기화 포모도로 타이머**
- **모바일·거치대 최적화 및 로컬 보안**:
  - 폴드(커버·펼침)·태블릿·스마트폰 세로/가로 대응, 5종 테마, PWA, 화면 켜짐 유지, OLED 야간 감광 + 픽셀 시프트, 유휴 시계, 햅틱 진동, 설정 백업·복원(`.aideck.json`)
  - 클라우드 중계 없는 사설 LAN 전용 자체 서명 HTTPS, 2분 일회용 QR, DPAPI 암호화 저장, 최대 6대 기기 등록(제어 허용 / 보기 전용), PC↔폰 클립보드 공유

---

## 시작하기

### 방법 1: 설치 파일 / 포터블 실행 (Node.js 불필요)
1. [최신 릴리즈 페이지](https://github.com/KSJH1816/AI-Deck/releases/latest)에서 **`AI-Deck-Setup-x64.exe`**(설치형) 또는 **`win-x64-standalone.zip`**(무설치 포터블)을 다운로드합니다.
2. 설치 후 실행하거나 압축 해제 후 **`AI-Deck-Tray.exe`**를 더블클릭하면 Windows 트레이에서 실행되고 브라우저 대시보드(`http://127.0.0.1:43820`)가 열립니다.

### 방법 2: 오픈소스 코드에서 직접 실행
1. Windows 10/11(x64) + Node.js 22 이상이 설치된 환경에서 클론합니다:
   ```powershell
   git clone https://github.com/KSJH1816/AI-Deck.git
   cd AI-Deck
   npm ci --omit=dev
   ```
2. **`AI-Deck.cmd`**를 더블클릭합니다. (최초 실행 시 `DeckAction.exe`와 `AI-Deck-Tray.exe`를 자동 컴파일합니다.)

### 스마트폰 · 태블릿 연결
1. PC와 같은 공유기(사설망)에 폰/태블릿을 연결합니다.
2. PC 화면 상단 **`폰 연결`** → 사설 IP 선택 → **2분간 유효한 QR 만들기** → 폰 기본 카메라로 스캔합니다.
3. 자체 서명 인증서 안내를 통과하면 자동 연결되며, 브라우저 메뉴에서 **홈 화면에 추가**하면 앱처럼 전체화면으로 사용할 수 있습니다.
4. 공용 Wi-Fi에서는 폰 연결을 사용하지 마시고, 기기 분실 시 PC `폰 연결` 메뉴에서 해당 기기를 즉시 삭제하세요.

---

## CPU 온도 연동 (LibreHardwareMonitor)
Windows 기본 ACPI 온도 센서가 없는 데스크톱 CPU는 [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor)를 **관리자 권한**으로 실행하면 AI Deck이 자동으로 CPU 온도를 표시합니다.
- 트레이 유지 권장 설정: `Options → Start Minimized`, `Minimize To Tray`, `Minimize On Close`, `Run On Windows Startup`
- WMI가 열리지 않는 환경에서는 LHM의 **`Options → Remote Web Server → Run`**(기본 포트 `8085`)을 켜면 HTTP JSON(`127.0.0.1:8085/data.json`)으로 자동 연동됩니다.
