@echo off
cd /d "%~dp0"
start "EduAdapt Backend" cmd /k "python -m backend.flask_app"
cd frontend
if not exist node_modules (
  call npm.cmd install
)
call npm.cmd run dev
