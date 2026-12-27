# SIG AFV - DIGITAL | Módulo de Calidad v3

Se conserva la página principal de áreas del sistema y el acceso al módulo de Calidad.

## Incorporado
- Navegación: Página principal > Calidad > Reportes de materia prima > Evaluación de recepción de MP.
- Formulario de recepción con fecha, hora, analista, fruto, variedad, fecha de ingreso y total de unidades.
- Maduración: cantidades por estado y porcentajes automáticos. La suma de verde + pinto + maduro debe coincidir con el total evaluado.
- Defectos: unidades por defecto y porcentaje automático sobre el total. Los defectos se calculan independientemente porque un fruto puede presentar más de uno.
- Calibres capturados como unidades (sin porcentaje automático hasta confirmar ese criterio).
- °Brix, pH y resultado de evaluación.
- Guardado local de registros en IndexedDB con identificador único y estado pendiente de sincronización.

## Importante
Esta versión guarda el registro localmente en el navegador, pero todavía NO lo sincroniza con Google Sheets. La conexión al backend, inicio de sesión y reportes no están habilitados. No usar aún como sistema productivo oficial.
