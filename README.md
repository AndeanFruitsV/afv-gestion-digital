# SIG AFV - DIGITAL

Sistema Integral de Gestión AFV - DIGITAL.

## Estructura inicial
- Frontend estático preparado para GitHub Pages.
- PWA con Service Worker para cachear la estructura de la aplicación.
- IndexedDB como base local inicial para registros pendientes y definiciones de formularios.
- Backend inicial de Google Apps Script, aún no habilitado para recibir registros reales.

## Funcionamiento offline acordado
Los usuarios podrán llenar y guardar registros sin internet, siempre que la aplicación y el formulario correspondiente se hayan cargado previamente en el dispositivo. Los reportes requieren conexión. Al recuperar internet, los registros pendientes se enviarán al servidor cuando la sincronización esté implementada y probada.

## Publicación
En GitHub: Settings > Pages > Build and deployment > Deploy from a branch > `main` > `/ (root)`.

## Importante
Esta es una estructura de arranque, no una aplicación productiva. No contiene autenticación funcional ni sincronización real con Google Sheets. No introducir contraseñas, claves, datos personales ni credenciales en el repositorio.
