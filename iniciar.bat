@echo off
REM ============================================================
REM  EvolueGente - inicia o servidor de dev e abre o navegador
REM ============================================================

cd /d "C:\Claude\EvolueGente"

REM Abre o Chrome no endereco certo apos 5s (da tempo do servidor subir)
start "" /b cmd /c "timeout /t 5 /nobreak >nul && start chrome http://localhost:3000/login"

REM Inicia o servidor de desenvolvimento (mantem esta janela aberta)
echo Iniciando o EvolueGente em http://localhost:3000 ...
echo (Feche esta janela para parar o servidor)
echo.
call npm run dev
