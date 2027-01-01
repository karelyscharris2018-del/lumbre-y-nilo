// Genera el instalador. En Linux lee el desinstalador sin ejecutar el .exe en Wine
// (el mismo camino que electron-builder usa en macOS Catalina). En Windows no cambia nada.
'use strict';
if (process.platform === 'linux') {
  require('app-builder-lib/out/util/macosVersion').isMacOsCatalina = () => true;
}
require('electron-builder').build({ targets: require('electron-builder').Platform.WINDOWS.createTarget('nsis', require('electron-builder').Arch.x64), publish: 'never' })
  .then(f => console.log(f.join('\n')), e => { console.error(e); process.exit(1); });
