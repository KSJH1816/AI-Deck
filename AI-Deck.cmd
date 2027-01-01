@echo off
cd /d "%~dp0"
set CSC="%windir%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist DeckAction.exe %CSC% /nologo /platform:x64 /reference:System.Security.dll /reference:System.Management.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll DeckAction.cs
if errorlevel 1 (
 pause
 exit /b 1
)
if not exist node_modules\selfsigned call npm.cmd ci --omit=dev
if errorlevel 1 (
 pause
 exit /b 1
)
if /i "%~1"=="--console" (
 node server.js --open
 if errorlevel 1 pause
 exit /b %errorlevel%
)
if not exist AI-Deck-Tray.exe %CSC% /nologo /target:winexe /platform:x64 /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:AI-Deck-Tray.exe TrayHost.cs
if errorlevel 1 (
 node server.js --open
 if errorlevel 1 pause
 exit /b %errorlevel%
)
start "" "%~dp0AI-Deck-Tray.exe" %*
