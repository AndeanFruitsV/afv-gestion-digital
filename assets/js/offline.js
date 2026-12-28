
// Registro del Service Worker y estado de conectividad.
(() => {
  let serviceWorkerRegistration = null;

  async function registerServiceWorker() {
    if (
      "serviceWorker" in navigator &&
      location.protocol.startsWith("http")
    ) {
      try {
        serviceWorkerRegistration =
          await navigator.serviceWorker.register("./service-worker.js");

        return serviceWorkerRegistration;
      } catch (error) {
        console.error(
          "No se pudo registrar el Service Worker:",
          error
        );
      }
    }

    return null;
  }

  // Buscar manualmente una nueva versión del sistema.
  async function checkForUpdates() {
    if (!navigator.onLine) {
      return {
        success: false,
        message: "Sin conexión a internet."
      };
    }

    try {
      if (!serviceWorkerRegistration) {
        serviceWorkerRegistration =
          await navigator.serviceWorker.ready;
      }

      await serviceWorkerRegistration.update();

      return {
        success: true,
        message: "Búsqueda de actualizaciones completada."
      };

    } catch (error) {
      console.error(
        "Error al buscar actualizaciones:",
        error
      );

      return {
        success: false,
        message: "No se pudo buscar actualizaciones."
      };
    }
  }

  window.SIGOffline = {
    registerServiceWorker,
    checkForUpdates
  };
})();
