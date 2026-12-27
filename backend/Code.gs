/**
 * SIG AFV - DIGITAL
 * Base inicial de Google Apps Script.
 * IMPORTANTE: no desplegar como API pública todavía.
 * Primero se implementarán autenticación, autorización, validación,
 * control de duplicados e idempotencia en el servidor.
 */
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({
      application: "SIG AFV - DIGITAL",
      status: "backend-initial",
      message: "Backend en preparación"
    }))
    .setMimeType(ContentService.MimeType.JSON);
}
