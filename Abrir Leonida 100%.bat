@echo off
rem Abre o Leonida 100%. Com o Leonida100.exe o progresso fica salvo em progresso.json nesta pasta.
cd /d "%~dp0"
if exist "Leonida100.exe" (
  start "Leonida 100%" "Leonida100.exe"
) else (
  echo Leonida100.exe nao encontrado - abrindo direto no navegador ^(progresso salvo so no navegador^).
  start "" "app\index.html"
)
