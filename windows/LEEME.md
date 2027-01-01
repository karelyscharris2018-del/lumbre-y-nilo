# Lumbre y Nilo para Windows

App de Windows (Electron) equivalente a la de Mac, con control desde el celular.

## Instalar (para quien juega)

1. Doble clic en `Instalar-Lumbre-y-Nilo-8.0.0-Windows.exe`.
2. Si sale "Windows protegió su PC": **Más información** > **Ejecutar de todas formas** (el instalador no está firmado).
3. Acepta el permiso de administrador. Con eso se abre el puerto para los celulares, solo dentro de tu red.

## Celular como control

1. PC y celulares en la misma Wi-Fi.
2. En el juego, botón **CELULARES** y escanea el código con la cámara.
3. Elige FUEGO, AGUA o TIERRA.

Las redes de invitados suelen impedir que los aparatos se vean entre sí.

F11 cambia entre pantalla completa y ventana. Las partidas quedan en `%APPDATA%\Lumbre y Nilo\partidas.json`.

## Construir el instalador

El juego no está en este repositorio. Hacen falta `index.html` (el de la app de Mac v8), `control.html`
(el control completo) y un icono PNG de al menos 256 px:

    npm install
    node scripts/preparar.js ruta/index.html ruta/control.html ruta/icono.png
    npm test
    npm run dist

El instalador queda en `dist/`.
