; Permite que los celulares de la misma red lleguen al juego (puertos 8734 y 8735)
!macro customInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Lumbre y Nilo - Celulares"'
  nsExec::Exec 'netsh advfirewall firewall add rule name="Lumbre y Nilo - Celulares" dir=in action=allow program="$INSTDIR\${APP_EXECUTABLE_FILENAME}" protocol=TCP localport=8734,8735 remoteip=localsubnet profile=any'
!macroend

!macro customUnInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Lumbre y Nilo - Celulares"'
!macroend
