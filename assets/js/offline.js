// Registro del Service Worker y estado de conectividad.
(() => {
  async function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      try { await navigator.serviceWorker.register("./service-worker.js"); }
      catch (error) { console.error("No se pudo registrar el Service Worker:", error); }
    }
  }
  window.SIGOffline = { registerServiceWorker };
})();
