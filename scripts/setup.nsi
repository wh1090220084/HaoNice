Unicode true
RequestExecutionLevel user
!ifndef TEST_BUILD
  SetCompressor /SOLID lzma
  SetCompressorDictSize 32
!endif
!include "MUI2.nsh"
!include "x64.nsh"
!define PRODUCT "浩Nice"
!define SOURCE "..\release\HaoNice-${VERSION}-win32-x64"
!ifdef TEST_BUILD
  OutFile "..\test-output\Setup-lock-test.exe"
  !define HOME "$EXEDIR\setup-fixture"
  !define DESK "$EXEDIR\setup-fixture\Desktop"
  !define MENU "$EXEDIR\setup-fixture\Start"
  !define KEY "Software\HaoNiceSetupTest_v200"
  SetCompress off
!else
  OutFile "..\release\HaoNice-${VERSION}-win32-x64-Setup.exe"
  !define HOME "$LOCALAPPDATA\Programs\HaoNice"
  !define DESK "$DESKTOP"
  !define MENU "$SMPROGRAMS"
  !define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\HaoNice"
!endif
Name "浩Nice ${VERSION}"
Icon "..\build\icon.ico"
UninstallIcon "..\build\icon.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "HaoNice"
VIAddVersionKey "CompanyName" "HaoNice"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "浩Nice 安装程序"
VIAddVersionKey "LegalCopyright" "HaoNice"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "欢迎安装浩Nice ${VERSION}"
!define MUI_WELCOMEPAGE_TEXT "安装程序将为当前用户安装浩Nice。$\r$\n$\r$\n请先关闭正在运行的浩Nice窗口。安装不会删除已有文章和历史版本。$\r$\n$\r$\n点击「下一步」选择是否创建桌面快捷方式。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\HaoNice.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动浩Nice"
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "将删除浩Nice程序和快捷方式，保留文章、历史版本和设置。请先保存文章并关闭浩Nice。"
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "需要 64 位 Windows 系统。" /SD IDOK
    Abort
  ${EndIf}
  SetShellVarContext current
  StrCpy $INSTDIR "${HOME}"
  !ifdef TEST_BUILD
    CreateDirectory "${DESK}"
    CreateDirectory "${MENU}"
  !endif
FunctionEnd

Section "浩Nice 主程序及开始菜单快捷方式" main
  SectionIn RO
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r "${SOURCE}\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "${MENU}\浩Nice.lnk" "$INSTDIR\HaoNice.exe" "" "$INSTDIR\HaoNice.exe" 0
  WriteRegStr HKCU "${KEY}" "DisplayName" "浩Nice (HaoNice)"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "Publisher" "HaoNice"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\HaoNice.exe,0"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "创建桌面快捷方式" desktop
  CreateShortcut "${DESK}\浩Nice.lnk" "$INSTDIR\HaoNice.exe" "" "$INSTDIR\HaoNice.exe" 0
SectionEnd
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${main} "为当前用户安装软件，并在开始菜单添加浩Nice。"
  !insertmacro MUI_DESCRIPTION_TEXT ${desktop} "在桌面创建浩Nice快捷方式。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END


Function un.Blocked
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "无法删除以下文件：$\r$\n$1$\r$\n请关闭浩Nice和占用文件的程序，检查目录权限后重试。取消会保留卸载入口。" /SD IDCANCEL IDRETRY retry
  SetErrorLevel 2
  Abort
  retry:
FunctionEnd

Function un.CheckFile
  again:
    ; Probe DELETE access without altering the file. Accept missing files on retry.
    StrCpy $6 0x10000
    ; An executable mapped into a running process can still allow DELETE access.
    StrCmp $1 "$INSTDIR\HaoNice.exe" 0 +2
      StrCpy $6 0x40010000
    System::Call 'kernel32::CreateFileW(w r1, i r6, i 7, p 0, i 3, i 0, p 0) p.r2 ?e'
    Pop $3
    StrCmp $2 -1 failed
    System::Call 'kernel32::CloseHandle(p r2)'
    Return
  failed:
    StrCmp $3 2 done
    StrCmp $3 3 done
    Call un.Blocked
    Goto again
  done:
FunctionEnd

Function un.RemoveFile
  again:
    ClearErrors
    Delete "$1"
    IfErrors 0 done
    Call un.Blocked
    Goto again
  done:
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  SetOutPath "$TEMP"
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  StrCmp $0 "$INSTDIR" +3
    SetErrorLevel 3
    Abort
  !ifndef TEST_BUILD
    StrCmp $INSTDIR "${HOME}" +3
      SetErrorLevel 3
      Abort
  !endif
  !ifdef TEST_BUILD
    StrCpy $4 "$INSTDIR\Desktop\浩Nice.lnk"
    StrCpy $5 "$INSTDIR\Start\浩Nice.lnk"
  !else
    StrCpy $4 "${DESK}\浩Nice.lnk"
    StrCpy $5 "${MENU}\浩Nice.lnk"
  !endif
  StrCpy $1 $4
  Call un.CheckFile
  StrCpy $1 $5
  Call un.CheckFile
  !include "..\test-output\setup-uninstall.nsh"
  StrCpy $1 $4
  Call un.RemoveFile
  StrCpy $1 $5
  Call un.RemoveFile
  !ifdef TEST_BUILD
    RMDir "$INSTDIR\Desktop"
    RMDir "$INSTDIR\Start"
  !endif
  StrCpy $1 "$INSTDIR\Uninstall.exe"
  Call un.RemoveFile
  DeleteRegKey HKCU "${KEY}"
  RMDir "$INSTDIR"
  IfFileExists "$INSTDIR\*.*" 0 done
    MessageBox MB_ICONINFORMATION "程序已移除。安装目录中仍有其他文件，请检查：$\r$\n$INSTDIR" /SD IDOK
  done:
SectionEnd
