@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\esbuild.cmd (
  call npm ci || goto failed
)
echo http://localhost:3000/
call npm run dev
:failed
pause
