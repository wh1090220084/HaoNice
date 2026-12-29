Unicode true
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!include "MUI2.nsh"
!include "x64.nsh"
!define PRODUCT "浩Nice"
!define SOURCE "..\release\HaoNice-${VERSION}-win32-x64"
!ifdef TEST_BUILD
  OutFile "..\test-output\Setup-test.exe"
  !define HOME "$EXEDIR\setup-fixture"
  !define DESK "$EXEDIR\setup-fixture\Desktop"
  !define MENU "$EXEDIR\setup-fixture\Start"
  !define KEY "Software\HaoNiceSetupTest_v200"
  SetCompressorDictSize 16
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

Section "Uninstall"
  SetShellVarContext current
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  StrCmp $0 "$INSTDIR" +2
    Abort
  !ifdef TEST_BUILD
    Delete "$INSTDIR\Desktop\浩Nice.lnk"
    Delete "$INSTDIR\Start\浩Nice.lnk"
    RMDir "$INSTDIR\Desktop"
    RMDir "$INSTDIR\Start"
  !else
    Delete "${DESK}\浩Nice.lnk"
    Delete "${MENU}\浩Nice.lnk"
  !endif
  !include "..\test-output\setup-uninstall.nsh"
  DeleteRegKey HKCU "${KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
