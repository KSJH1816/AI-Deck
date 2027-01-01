# AI Deck v0.1 작업 이력

현재 기능과 사용법은 [README](README.md), 미구현 제안은 [기능 명세](FEATURES.md)에 있다. 아래는 최초 기획부터 전체화면 추가까지의 기록이다. 초기 계획의 기간과 합격 기준은 목표이며 완료 실적과 구분한다.

## 진행 순서

|단계|결과|
|---|---|
|가능성 확인|이 PC의 Codex와 Antigravity에서 계정 한도 응답을 확인했다. Claude Code는 CLI를 찾지 못해 실제 계정 검증을 보류했다.|
|초기 설계|Windows와 Android, iOS를 대상으로 [기획서](AI-Deck-Plan.md)를 작성하고 [Word](AI-Deck-Plan.docx)와 [PDF](AI-Deck-Plan.pdf)로 내보냈다. 세 파일은 초기 버전을 보존한다.|
|첫 구현|당시 Flutter와 .NET SDK를 명령 경로에서 찾지 못해 Node.js와 모바일 웹으로 먼저 구현했다. 계획한 WebSocket 대신 HTTP 상태 요청을 사용한다.|
|사용량 수집|Codex의 사용률을 잔여율로 환산한다. Antigravity는 그룹별 잔여 비율을 백분율로 바꾼다. 5시간 및 주간 한도의 초기화 시각을 표시한다.|
|폰 연결|로컬 PC에서 일회용 QR을 발급한다. 폰 한 대의 접속과 세션 교체, 연결 해제를 구현했다. 영구 기기 등록과 별도 PC 승인 단계는 아직 없다.|
|PC 제어|PowerShell 실행 정책을 변경하지 않고 C# 실행 파일로 버튼 동작을 처리했다. 6개 슬롯을 PC에서 편집하고 저장한다. CPU와 RAM 표시를 추가했다.|
|디자인|[시안 폴더](../designs/)에 Premium Minimal, Industrial Tech, Futuristic HUD, Nothing OS 이미지와 브라우저 캡처를 보관했다. 시안의 8개 버튼, GPU, 온도 등은 실제 구현 범위와 다르다.|
|기본 테마|어두운 원형 게이지와 입체 버튼을 결합한 Graphite Deck을 추가했다. 기존 선택은 보존한다. [가로 화면](../designs/graphite844.png)과 [세로 화면](../designs/graphite390.png)은 전체화면 버튼 추가 전 캡처다.|
|다중 계정 조사|설치된 agy의 usage와 login 도움말에서 조회 대상 계정을 지정하는 옵션을 찾지 못했다. 로그인 상태는 바꾸지 않았다. 두 계정 동시 조회와 계정별 캐시는 구현하지 않았다.|
|전체화면|상단 버튼, 종료 시 아이콘 복원, 전체화면 미지원 안내와 간편 보기, 작은 세로 화면 레이아웃을 추가했다.|

## 코드와 데이터 위치

|파일|담당 기능|
|---|---|
|[AI-Deck.cmd](../AI-Deck.cmd), [package.json](../package.json), [package-lock.json](../package-lock.json)|Windows 실행, 구성 요소 복원, 의존성 버전 관리|
|[server.js](../server.js)|로컬 관리 화면, HTTPS 폰 접속, QR과 세션, PC 상태와 버튼 실행|
|[usage.js](../usage.js)|Codex App Server의 `account/rateLimits/read`, `agy usage --json`, 조회 간격과 메모리 캐시|
|[DeckAction.cs](../DeckAction.cs)|Windows 입력 데스크톱 확인, 등록된 앱과 미디어 키 처리. 빌드 결과는 DeckAction.exe|
|[index.html](../index.html), [ui.js](../ui.js), [ui.css](../ui.css)|화면 구성, 폴링, 버튼 편집, 페어링, 테마, 전체화면|
|[test.js](../test.js), [smoke.js](../smoke.js)|단위 시험과 Edge 연결 시험. 실행 전 [주의사항](README.md#검증) 참고|

PC의 버튼 구성은 `%LOCALAPPDATA%\AI-Deck\keys.json`, 테마는 브라우저의 `deck.theme`에 저장한다. 조회 결과와 서버 세션은 프로세스 메모리에만 보관한다. 캡처에는 PC 이름이나 실제 잔여량이 포함될 수 있다.

## 통신과 제어

- PC 관리 화면은 127.0.0.1의 43820 포트에서 열린다. PC 전용 요청은 QR 발급 `/qr`, 연결 차단 `/stop`, 버튼 저장 `/keys`다.
- QR을 만들면 선택한 사설 IP의 43821 포트에서 자체 서명 HTTPS 서버가 열린다. 폰은 `/pair`로 2분 이내에 일회용 코드를 교환한다. QR 만료만으로 포트가 닫히지는 않는다. 연결 해제 또는 서버 종료가 필요하다.
- PC와 연결된 폰은 `/state`로 상태를 받고 `/run`으로 버튼을 실행한다. 서버는 현재 배치된 동작만 허용하며 동일 요청 ID, 실행 중인 추가 요청, 직전 실행 후 400ms 이내 요청을 거부한다.
- 기존 [Codex 문서](https://developers.openai.com/codex/app-server/), [Antigravity 문서](https://antigravity.google/docs/cli/commands/usage/), [Claude Code 문서](https://code.claude.com/docs/en/statusline)는 연동 방식 검토에 사용했다.

## 검증 기록

|구분|확인 범위|
|---|---|
|실제 계정|Codex와 Antigravity 잔여량 및 초기화 필드 조회 성공. Antigravity의 Gemini와 Claude + GPT 그룹을 별도 카드로 표시|
|단위 시험|Codex 변환, Antigravity 그룹과 누락값, Windows 데스크톱 확인 및 미등록 명령 거부의 세 시험 통과|
|Edge 연동|QR 디코딩, 브라우저 세션 연결과 동일 QR 재사용 거부 확인. 편집창 6칸 확인|
|브라우저 레이아웃|기존 네 테마와 Graphite Deck의 전환 및 선택 유지 확인. 전체화면 추가 후 기본 테마에서 1280×800, 390×844, 844×390, 667×375, 320×640 진입과 종료 확인|
|미지원 환경 모의 시험|Edge에서 전체화면 지원 플래그를 끄고 간편 보기 진입과 복귀 확인|

테마와 전체화면 검사는 개발 중 별도 실행한 브라우저 시험이다. 현재 저장된 자동 시험 두 파일에 모두 포함되지는 않는다.

## 남은 검증

1. Android Chrome과 iPhone Safari 실기기에서 QR, 인증서, 공유기와 방화벽 통과, 전체화면과 홈 화면 실행 후 세션 유지를 확인한다.
2. 설치 경로별 앱 실행과 미디어 제어, PC 잠금 중 차단, 연결 해제 후 이전 폰의 요청 거부를 확인한다.
3. 초기 계획서의 기기별 연결 3회, 버튼 30회와 응답 시간, 2시간 거치, 네트워크 복구 후 재연결 기준을 시험한다.

## 문서 정리

프로젝트 루트의 docx 폴더에 기획서 3종, 사용 설명서, 기능 명세, 작업 이력을 모았다. 실행 파일과 소스 코드, designs 폴더는 프로젝트 루트에 유지한다.

## VS Code 버튼 수정

기존에는 매번 Code.exe를 인자 없이 실행해 빈 창이 생겼다. DeckAction.cs에서 기존 창을 먼저 찾아 복원하고 앞으로 가져오도록 수정하고 DeckAction.exe를 다시 빌드했다. 창이 없으면 Dashboard 폴더를 --reuse-window 옵션으로 연다.

PC의 /run 요청으로 Dashboard 폴더 열기, 최소화 복원, 포커스 전환을 확인했다. 다시 실행한 뒤에도 같은 창 하나가 유지됐다. 단위 시험 3개도 통과했다. 여러 작업 창이 열린 경우와 폰에서 누르는 경로는 별도로 검증하지 않았다.

## 파일 탐색기 바로가기

‘프로젝트’ 버튼의 기존 배치와 동작 ID를 유지하고 이름을 ‘파일 탐색기’로 바꿨다. 경로 인자 없이 explorer.exe를 실행한다. Edge에서 버튼을 눌러 Dashboard 폴더 대신 탐색기 기본 창이 열린 것을 확인했다. VS Code 버튼은 그대로 유지했다.

## AI 계정 표시

Codex는 account/read, Antigravity는 agy login --status로 계정을 확인한다. Antigravity 한도 조회 전후 계정이 다르면 해당 결과를 채택하지 않는다. 서버에서 폰용 주소를 일부 가리고 smoke.js의 로그와 화면 캡처에서 이메일을 제외했다. 서비스 재시작 후 Edge에서 실제 카드 3개의 이메일 표시와 기본 테마 화면 크기 6종을 확인했다. 계정 표시 검사를 포함한 단위 시험 4개를 통과했다.

## 폰 화면 가독성 개선

반복되는 잔여량 문구와 구역 제목을 없애고 편집 및 새로고침 버튼을 상단으로 옮겼다. 주간 수치와 구분되도록 큰 숫자 아래에는 한도 주기만 남겼다. 가로 높이 570px 이하에서는 하단 PC 상태를, 365px 이하에서는 주간 초기화 시간도 숨긴다. 844×390에서 Graphite Deck 게이지 지름은 약 155px, 숫자는 약 51px이다. designs/focus 파일은 계정과 PC 이름을 예시로 바꾼 Edge 캡처다.

## 바로가기와 AI 카드 순서 전환

바로가기를 위에 두는 기본 배치와 상단 순서 전환 버튼을 추가했다. 브라우저별 deck.order 값으로 배치를 복원한다. Edge에서 11가지 화면 크기로 기본 테마의 두 배치를 확인하고 새로고침 후 순서 유지와 버튼 6개 표시를 검증했다. designs/shortcuts844.png의 계정은 예시다.

## 바로가기 확장과 카카오톡

shortcuts.js에 69개 동작과 9페이지 기본 배치를 정의하고 DeckAction.cs에서 등록된 동작만 처리한다. PC에서 이름과 분류로 검색해 현재 페이지 6칸을 편집한다. 이전 단일 페이지와 8페이지 설정은 유지하고 부족한 페이지만 추가한다. 마지막 페이지 번호는 브라우저별 deck.page에 저장한다.

메신저 페이지 첫 칸은 카카오톡이다. 이 PC에서 설치 경로와 실제 /run 실행 요청 성공을 확인했다. Edge에서 9페이지와 6가지 화면 크기, 페이지 복원, 카톡 검색, 모의 저장과 터치 스와이프 시 실행 방지를 확인했다. 단위 시험 5개를 통과했다. 69개 동작 전체 실행과 실기기 터치는 미검증이다.

## 폰 등록 유지와 마이크 제어

- 이전의 메모리 전용 연결 방식을 변경했다. pairing.js에서 인증서, 키, 사설 IP와 세션 토큰 해시를 Windows DPAPI로 보호한다. 서버 재시작 후 같은 주소에서 리스너를 복구하고 영속 쿠키를 확인한다. PC에서 등록 삭제 시 파일을 지우고 리스너를 종료한다.
- DeckAction.cs에서 Windows Core Audio 기본 캡처 장치의 음소거 상태를 조회하고 요청한 상태로 변경한다. 상단과 편집 목록에 마이크를 추가했다. 스피커와 기존 9페이지 배치는 유지한다.
- 격리된 Edge 테스트에서 QR 재사용 거부, 서버 정지 후 자동 복귀, 새로고침 후 인증 유지와 등록 삭제를 확인했다. 실제 기본 마이크 상태를 읽었고 UI 양방향 전환은 요청을 모의 처리했다. 실제 통화나 녹음에 영향을 줄 수 있어 마이크 상태를 바꾸는 시험은 하지 않았다. 실제 폰의 인증서 처리와 장기 쿠키 유지 여부는 기기에서 확인해야 한다.

## 모바일 막대 게이지와 바로가기 확대

폰 크기에서는 5개 테마 모두 주기별 가로 막대를 사용하며 버튼 영역이 남은 높이를 채운다. 넓은 PC 화면은 기존 테마별 계기판을 유지한다. Edge에서 예시 데이터로 화면 크기 13종과 9개 페이지의 넘침 여부를 확인했다. designs/bars844.png와 designs/bars390.png는 예시 수치와 가린 계정으로 만든 미리보기다.

## 게이지 모양 선택

팔레트 메뉴에서 자동, 원형, 가로 막대를 선택한다. 테마와 별개로 deck.gauge에 저장한다. Edge에서 세 모드 전환과 새로고침 후 유지, 5종 테마와 9페이지 표시를 예시 데이터로 확인했다. designs/ring-layout844.png와 designs/bar-layout844.png가 비교 화면이다.

## AI 카드 선택

팔레트에서 표시할 AI를 개별 선택하거나 전체 표시, 바로가기 전용 모드를 선택한다. 서비스와 모델 그룹 이름으로 구분해 deck.cards에 저장한다. 예시 데이터로 Edge에서 2개, 1개, 0개, 전체 복원과 새로고침 후 선택 유지, 단일 카드 수치 및 위치를 6개 화면 크기로 확인했다.

## 요금제 표시

usage.js에서 Codex의 planType을 읽고, Antigravity는 선택 의존성 node-pty와 agy-tier.js를 이용해 일회성 --settings로 [공식 상태 표시줄](https://antigravity.google/docs/cli/statusline/)의 plan_tier를 조회한다. 기존 CLI 설정은 변경하지 않는다. Claude Desktop은 사용자 제공값을 PC의 AppData/Local/AI-Deck/claude-plan.json에 저장하고 잔여율 미연동을 명시한다. 프로필 변경 시 재설정한다.

실제 PC에서 Plus, Google AI Pro와 직접 지정한 무료 계정 표시를 확인했다. 단위 시험 6건, 등록 복원 시험, Edge의 표시 선택과 화면 크기 13종을 확인했다. designs/plans 파일에는 예시 사용량과 계정을 넣었다.

## 다중 계정 지원 (Codex 격리 프로필 + Antigravity 스냅샷 캐시)

- `usage.js`에서 Codex 추가 계정을 `%LOCALAPPDATA%\AI-Deck\codex-profiles\<id>`의 격리된 `CODEX_HOME`(`cli_auth_credentials_store = "file"`)으로 관리하고, 모든 등록 Codex 계정의 한도를 함께 수집하도록 확장했다. 브라우저 로그인 진행 상태, 시크릿 창용 OAuth 링크 추출, PC 기본 계정 중복 감지, 재로그인 및 삭제를 구현했다.
- Antigravity는 CLI 단일 로그인 제약을 유지한 채 계정별 마지막 성공 스냅샷(모델 그룹 한도, 요금제, 조회 시각, 별칭)을 `%LOCALAPPDATA%\AI-Deck\agy-cache.json`에 영구 캐시하고, 폰에는 원본 이메일 대신 마스킹된 주소와 해시 ID(`agy:<hash>`)만 전달하도록 했다.
- `server.js`에 PC 로컬 전용 관리 엔드포인트(`/accounts/codex/start`, `/accounts/codex/cancel`, `/accounts/codex/remove`, `/accounts/agy/remove`, `/accounts/label`)를 추가하고, `ui.js`/`ui.css`/`index.html`에 카드 원터치 계정 전환(`1/2 ⇄`), 상단 **계정** 관리·전환 모달, 별칭 인라인 편집, 세트 동시 전환 버튼을 추가했다.
- 단위 시험 8건(신규 다중 계정·캐시·마스킹·경로 검증 2건 포함)과 기존 `smoke.js`, 그리고 4계정(Codex 2 + Antigravity 2) 모의 데이터 기반 Edge E2E 검증(PC·폰 전환, 재로딩 유지, 폰 원본 이메일 비노출 및 관리 API 403 차단, 5종 해상도 1280/844/667/390/320 무넘침)을 통과했다. 실제 두 번째 GPT 계정으로의 브라우저 OAuth 로그인 흐름은 사용자 환경에서 실사용 확인이 남았다.

## PC 리소스 · 온도 패널 및 2개 필수 화면 구성

- `sysmon.js`를 추가해 CPU(사용률·모델·스레드·클럭), NVIDIA GPU(`nvidia-smi` 사용률·온도·VRAM·전력·팬), RAM(사용/총 GB), 시스템 드라이브 디스크 사용률을 수집하고, `DeckAction.cs`에 `cpu-temp`(LibreHardwareMonitor / OpenHardwareMonitor / Windows ThermalZone 자동 탐색)를 추가해 `DeckAction.exe`를 재빌드했다.
- `index.html`, `ui.js`, `ui.css`에 PC 리소스·온도 3카드 패널(`#monitor`)을 추가하고, 상단 **화면** 창에서 **1. PC 리소스 · 온도**, **2. AI**, **3. 바로가기** 중 **반드시 2개만 선택**할 수 있도록 제한(`2 / 2` 카운터, 3번째 선택 차단 안내, 1탭 빠른 조합 3종, `↕` 위/아래 순서 전환, `deck.panels` 저장)을 구현했다.
- 단위 시험 9건(`sysmon` 파싱·모델명 축약 테스트 추가), `smoke.js`, 그리고 3가지 조합(`바로가기+AI`, `바로가기+PC`, `PC+AI`) × 5종 해상도(`1280×800`, `844×390`, `667×375`, `390×844`, `320×640`) Edge E2E 검증 및 스크린샷 확인을 모두 통과했다.

## 폴드·태블릿·일반폰 전 모드 대응 및 AI 리소스 조회 주기 선택

- `usage.js`와 `server.js`에 허용 주기(`30초·1분·3분·5분·10분·30분`, 기본 5분) 설정 및 `%LOCALAPPDATA%\AI-Deck\settings.json` 영구 저장, `/refresh-interval` 엔드포인트(PC·인증된 폰 모두 변경 가능, 허용 목록 외 403 거부)를 추가했다. `ui.js`에서는 선택한 주기에 맞춰 만료(`이전 값`) 기준(`max(10분, 주기×2)`)과 수동 재조회 쿨다운(30초 주기 시 15초, 그 외 30초)을 동적 적용했다.
- `ui.css`를 확장해 폴드 커버 세로·가로(`280×653`, `344×882`, `653×280`, `882×344`), 폴드 펼침 세로·가로(`717×841`, `841×717`), 태블릿 세로·가로(`768×1024`, `1024×768`, `820×1180`, `1180×820`), 일반폰·대형폰·분할 창(`640×600`)·데스크톱 전 구간에서 원형/막대 게이지가 카드 폭을 넘지 않도록 보정하고 태블릿·폴드 펼침 세로의 3×2 바로가기 배치를 추가했다.
- 단위 시험 10건(조회 주기 허용 목록·재시작 영속성 테스트 추가), `smoke.js`, 그리고 16개 기기 해상도 × 3가지 화면 조합(총 48개 모바일 구성 + PC 구성) Edge E2E 및 스크린샷 검수를 모두 통과했다.

## 스트림덱 스튜디오 및 개발자·일상 바로가기 132종 확장

- **내장 바로가기 132종 확장**: `DeckAction.cs`, `shortcuts.js`, `brand-icons.js`를 확장해 개발 도구(Cursor, Visual Studio, JetBrains, Android Studio, Docker, Figma, Postman, Blender, Unreal, OBS, GitHub Desktop, GitLab, Vercel, Cloudflare, Supabase, Firebase, AWS, Linear, Hugging Face, Localhost:3000 및 개발 단축키 8종)와 개인 일상 프로그램(Chrome/Edge/웨일/Brave, Steam/Battle.net/Riot/Xbox, Netflix/YouTube Music/치지직/Twitch/Disney+/멜론/Spotify, Instagram/X/Reddit/Threads/쿠팡, Word/Excel/PowerPoint/한글/Google 문서·시트/Obsidian/Canva/Photoshop/Premiere Pro, Telegram, PC 잠금, 시계·타이머, 휴지통)을 추가하고 34개 네이티브 앱의 실제 `.exe` 아이콘 추출과 전 항목 컬러 브랜드 SVG를 지원한다.
- **스트림덱 커스텀 스튜디오**: `DeckAction.cs`에 허용 목록 기반 키보드 조합(`hotkey`, `Ctrl+Alt+Del` 차단)과 클립보드 복사/자동 붙여넣기(`paste-text`)를 추가하고, `server.js`·`ui.js`·`ui.css`에 5가지 커스텀 버튼 유형(웹 URL, 앱/폴더, 실시간 키보드 녹화 단축키, 텍스트 입력, 2~6단계 순차 멀티 액션), 직접 이미지 업로드(`128×128` PNG 클라이언트 리사이즈 + 서버 PNG 매직 바이트 검증), 이모지/글자 배지, 8색 키캡 색상, 커스텀 버튼 수정·삭제, 카테고리 필터, 동적 페이지 추가·이름 변경·삭제(1~16페이지)를 구현했다.
- **검증**: `node --test test.js` 단위 시험 16건 전체 통과, `node smoke.js` 페어링/복원/해제 통과, 격리 테스트 서버 기반 Playwright E2E(`verify-streamdeck.js`)에서 132종 내장 동작·실시간 단축키 녹화·PNG 업로드·이모지·멀티 액션·수정·8색 키캡·동적 페이지·폰 403 차단 및 PC/폰 스크린샷 육안 검수를 완료했다.

## AI Deck v1.0.0 전체 고도화

- **스마트 스트림덱**: 활성 창 자동 프로필 전환(`active-window` + 페이지별 앱 매핑·잠금), 6·8·12·15칸(5×3 Stream Deck MK.2 규격) 유연한 그리드 + 드래그·버튼 슬롯 재배치, 1클릭 추천 프로필 팩 3종, 현재 재생곡 바(`now-playing`), 서버 동기화 포모도로 타이머 키(`timer`), Windows Core Audio 마스터·앱별 볼륨 믹서(`audio-list`/`audio-master`/`audio-app`)를 구현했다.
- **실시간 SSE · 다중 기기 · 클립보드 · OLED 거치대**: 인증된 `/events` SSE 푸시 스트림, 최대 6대 모바일·태블릿 동시 등록(기기별 제어 허용/보기 전용·개별 삭제·DPAPI 영속), PC↔폰 양방향 클립보드 공유(`get-clipboard`/`paste-text copy`), OLED 픽셀 시프트·유휴 시계·배터리 표시·햅틱 진동, 보안 미리보기 포함 설정 백업·복원(`.aideck.json`)을 구현했다.
- **AI 분석·알림 & PC 모니터링 확장**: 7일 잔여량 이력(`usage-history.json`)·인라인 스파크라인·소진 속도 예측(ETA)·저잔여량 알림, `claude-notify.js` 로컬 에이전트 알림 훅(`/agent-event` + 1탭 PC 창 포커스), PC 네트워크 속도(Mbps)·CPU/GPU 스파크라인·과열 경고·메모리 상위 프로세스 TOP 6 보기를 구현했다.
- **v1.0 배포 패키징**: `TrayHost.cs` 포터블 `runtime\node.exe` 우선 탐색, `scripts/build-release.ps1`, Inno Setup `installer/ai-deck.iss`, `.github/workflows/release.yml` 릴리즈 자동화를 추가하고 `package.json`을 `1.0.0`으로 업데이트했다.
- **최종 검증**: `DeckAction.exe`/`AI-Deck-Tray.exe` 재빌드, 단위 시험 18건, `smoke.js`, `verify-streamdeck.js`, `verify-v1.js`(SSE 훅 알림·15칸 그리드·타이머·오디오 믹서·다중 기기 보기 전용 403·백업 검수·데스크톱/폴드/태블릿/폰 무넘침 및 5장 스크린샷 육안 검수) 전체 통과.



