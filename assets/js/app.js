(() => {
  const icon = document.getElementById("sync-icon");
  const label = document.getElementById("sync-label");
  const button = document.getElementById("sync-status");

  async function refreshStatus() {
    if (!navigator.onLine) {
      icon.textContent = "☁";
      label.textContent = "Sin conexión";
      button.dataset.state = "offline";
      return;
    }
    let pending = 0;
    try { pending = await window.SIGDatabase.countPending(); } catch (_) {}
    if (pending > 0) {
      icon.textContent = "⇧";
      label.textContent = `${pending} pendiente(s)`;
      button.dataset.state = "pending";
    } else {
      icon.textContent = "✓";
      label.textContent = "Con conexión";
      button.dataset.state = "online";
    }
  }

  window.addEventListener("online", refreshStatus);
  window.addEventListener("offline", refreshStatus);
  button.addEventListener("click", refreshStatus);
  window.SIGOffline.registerServiceWorker();
  refreshStatus();
})();
