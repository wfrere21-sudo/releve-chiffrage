Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "Relevé et chiffrage"
OutFile "${SORTIE}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\ReleveChiffrage"
InstallDirRegKey HKCU "Software\ReleveChiffrage" "Dossier"
SetCompressor /SOLID lzma
BrandingText "Relevé et chiffrage ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1036 "ProductName" "Relevé et chiffrage"
VIAddVersionKey /LANG=1036 "FileDescription" "Installation de Relevé et chiffrage"
VIAddVersionKey /LANG=1036 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1036 "LegalCopyright" ""
!define MUI_ICON "icone.ico"
!define MUI_UNICON "icone.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\ReleveChiffrage.exe"
!define CLE "Software\Microsoft\Windows\CurrentVersion\Uninstall\ReleveChiffrage"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Ce logiciel demande Windows 10 ou 11 en 64 bits." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd
Section
  SetOutPath "$INSTDIR"
  ; une mise à jour remplace les fichiers du logiciel, jamais les chantiers (dossier AppData séparé)
  ClearErrors
  IfFileExists "$INSTDIR\ReleveChiffrage.exe" 0 +6
  Delete "$INSTDIR\ReleveChiffrage.exe"
  IfErrors 0 +3
  MessageBox MB_ICONEXCLAMATION "Fermez « Relevé et chiffrage », puis relancez l'installation." /SD IDOK
  Abort
  RMDir /r "$INSTDIR\resources" ; seulement lors d'une mise à jour
  File /r "${MOTIF}"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  CreateShortcut "$SMPROGRAMS\Relevé et chiffrage.lnk" "$INSTDIR\ReleveChiffrage.exe"
  CreateShortcut "$DESKTOP\Relevé et chiffrage.lnk" "$INSTDIR\ReleveChiffrage.exe"
  WriteRegStr HKCU "Software\ReleveChiffrage" "Dossier" "$INSTDIR"
  WriteRegStr HKCU "${CLE}" "DisplayName" "Relevé et chiffrage"
  WriteRegStr HKCU "${CLE}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLE}" "DisplayIcon" "$INSTDIR\ReleveChiffrage.exe"
  WriteRegStr HKCU "${CLE}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLE}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegDWORD HKCU "${CLE}" "NoModify" 1
  WriteRegDWORD HKCU "${CLE}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  ; n'efface que ce que l'installation a posé ; les chantiers restent dans AppData
  !include "${LISTE}"
  Delete "$INSTDIR\Desinstaller.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Relevé et chiffrage.lnk"
  Delete "$DESKTOP\Relevé et chiffrage.lnk"
  DeleteRegKey HKCU "${CLE}"
  DeleteRegKey HKCU "Software\ReleveChiffrage"
SectionEnd
