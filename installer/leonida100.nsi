; Instalador do Leonida 100% (NSIS 3). Compilar: makensis installer/leonida100.nsi
; Instala por usuário (sem pedir administrador) em %LOCALAPPDATA%\Leonida100.
; Atualizar ou desinstalar NUNCA apaga progresso.json, backups\ ou pacotes\ sem perguntar.
Unicode true
!include "MUI2.nsh"

!ifndef VERSION
  !define VERSION "0.0.0-dev"   ; tools/release.sh passa -DVERSION=<conteúdo do arquivo VERSION>
!endif
!ifdef PESSOAL
  ; Versão pessoal (makensis -DPESSOAL): instalação e porta separadas; na 1ª execução o programa
  ; baixa os ícones do GTA para icones\ no PC do usuário. O instalador não contém essas imagens.
  !define APPNAME "Leonida 100% (ícones GTA)"
  !define APPID "Leonida100-Pessoal"
  !define EXESRC "..\build\pessoal\Leonida100.exe"
  OutFile "..\dist\Leonida100-Pessoal-Instalador.exe"
!else
  !define APPNAME "Leonida 100%"
  !define APPID "Leonida100"
  !define EXESRC "..\Leonida100.exe"
  OutFile "..\dist\Leonida100-Instalador.exe"
!endif

Name "${APPNAME}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1046 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do ${APPNAME} - mapa offline de GTA VI"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1046 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "MIT - Leonida 100% contributors (projeto de fã)"
VIAddVersionKey /LANG=1046 "CompanyName" "Leonida 100% (projeto de código aberto)"
InstallDir "$LOCALAPPDATA\${APPID}"
InstallDirRegKey HKCU "Software\${APPID}" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "${APPNAME} ${VERSION}"

!define MUI_ABORTWARNING
!define MUI_ICON "..\branding\leonida100.ico"
!define MUI_UNICON "..\branding\leonida100.ico"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!ifdef PESSOAL
  !define MUI_WELCOMEFINISHPAGE_BITMAP "..\branding\sidebar-pessoal.bmp"
  !define MUI_UNWELCOMEFINISHPAGE_BITMAP "..\branding\sidebar-pessoal.bmp"
  !define MUI_HEADERIMAGE_BITMAP "..\branding\header-pessoal.bmp"
!else
  !define MUI_WELCOMEFINISHPAGE_BITMAP "..\branding\sidebar.bmp"
  !define MUI_UNWELCOMEFINISHPAGE_BITMAP "..\branding\sidebar.bmp"
  !define MUI_HEADERIMAGE_BITMAP "..\branding\header.bmp"
!endif
!define MUI_WELCOMEPAGE_TITLE "Bem-vindo ao ${APPNAME}"
!define MUI_FINISHPAGE_TITLE "Tudo pronto!"
!define MUI_FINISHPAGE_TEXT "O ${APPNAME} foi instalado. Abra pelo atalho na área de trabalho e deixe a janela do programa aberta enquanto usa o mapa: é ela que salva o seu progresso."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Leonida100.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o mapa agora"
!define MUI_WELCOMEPAGE_TEXT "Mapa offline de Leonida (GTA VI) com filtros de 100% e Platina, progresso salvo automaticamente e rotas otimizadas.$\r$\n$\r$\nSe você já tem o programa instalado, seu progresso será mantido."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"

Section "Programa" SecMain
  SectionIn RO
  SetOutPath "$INSTDIR"
  ; Atualização: troca só os arquivos do programa; progresso.json/backups/pacotes ficam intactos.
  ; Atualizando por cima: se o programa ainda estiver aberto, pede para fechá-lo.
  StrCpy $0 0
  espera:
    ClearErrors
    Delete "$INSTDIR\Leonida100.exe"
    IfErrors 0 liberado
    IntOp $0 $0 + 1
    IntCmp $0 12 0 aguarda
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "O ${APPNAME} está aberto. Feche a janela preta do programa e clique em Repetir." IDRETRY +2
      Abort
      StrCpy $0 0
    aguarda:
    Sleep 250
    Goto espera
  liberado:
  RMDir /r "$INSTDIR\app"
  File "${EXESRC}"
  File "..\README.md"
  File "..\LICENSE"
  File "..\Abrir Leonida 100%.bat"
  File /r "..\app"
  SetOutPath "$INSTDIR\docs"
  File "..\docs\ANALISE-FONTES.md"
  File "..\docs\RELATORIO-VALIDACAO.md"
  File "..\docs\LICENSE-gtadb-CC-BY-4.0.txt"
  SetOutPath "$INSTDIR\pacotes"
  File "..\pacotes\LEIA-ME.txt"
  File "..\pacotes\modelo.csv"
  SetOutPath "$INSTDIR"

  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\Leonida100.exe"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Pasta de pacotes de pontos.lnk" "$INSTDIR\pacotes"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Desinstalar.lnk" "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\Leonida100.exe"

  WriteRegStr HKCU "Software\${APPID}" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  !define UNINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"
  WriteRegStr HKCU "${UNINST}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST}" "Publisher" "Leonida 100% (projeto de fã)"
  WriteRegStr HKCU "${UNINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST}" "DisplayIcon" "$INSTDIR\Leonida100.exe"
  WriteRegStr HKCU "${UNINST}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${UNINST}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\Leonida100.exe"
  Delete "$INSTDIR\README.md"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\Abrir Leonida 100%.bat"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\docs"
  RMDir /r "$INSTDIR\icones"
  Delete "$SMPROGRAMS\${APPNAME}\*.lnk"
  RMDir "$SMPROGRAMS\${APPNAME}"
  Delete "$DESKTOP\${APPNAME}.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"
  IfFileExists "$INSTDIR\progresso.json" 0 done
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Apagar também o seu progresso (progresso.json, backups e pacotes)?$\r$\nEscolha Não para mantê-lo e reutilizar numa próxima instalação." IDNO keep
    Delete "$INSTDIR\progresso.json"
    RMDir /r "$INSTDIR\backups"
    RMDir /r "$INSTDIR\pacotes"
    DeleteRegKey HKCU "Software\${APPID}"
  keep:
  done:
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
SectionEnd
