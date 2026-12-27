
(() => {
  const NAME = "sig-afv-local";
  let promise;

  // ABRIR BASE DE DATOS EXISTENTE
  function openDatabase() {
    if (promise) return promise;

    promise = new Promise((resolve, reject) => {
      const request = indexedDB.open(NAME, 2);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains("pendingRecords")) {
          const store = db.createObjectStore("pendingRecords", {
            keyPath: "id"
          });

          store.createIndex("createdAt", "createdAt");
          store.createIndex("status", "status");
        }

        if (!db.objectStoreNames.contains("formDefinitions")) {
          db.createObjectStore("formDefinitions", {
            keyPath: "id"
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        promise = null;
        reject(request.error);
      };
    });

    return promise;
  }

  // CONTAR REGISTROS PENDIENTES
  async function countPending() {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const tx = db.transaction("pendingRecords", "readonly");
      const request = tx.objectStore("pendingRecords").getAll();

      request.onsuccess = () => {
        const pending = request.result.filter(
          record => record.status !== "SINCRONIZADO"
        );

        resolve(pending.length);
      };

      request.onerror = () => reject(request.error);
    });
  }

  // GUARDAR REGISTRO LOCALMENTE
  async function savePending(record) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const tx = db.transaction("pendingRecords", "readwrite");

      tx.objectStore("pendingRecords").add(record);

      tx.oncomplete = () => resolve(record.id);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  // OBTENER REGISTROS PENDIENTES
  async function getPending() {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const tx = db.transaction("pendingRecords", "readonly");
      const request = tx.objectStore("pendingRecords").getAll();

      request.onsuccess = () => {
        const pending = request.result
          .filter(record => record.status !== "SINCRONIZADO")
          .sort((a, b) =>
            String(a.createdAt).localeCompare(String(b.createdAt))
          );

        resolve(pending);
      };

      request.onerror = () => reject(request.error);
    });
  }

  // MARCAR REGISTRO COMO SINCRONIZADO
  async function markSynced(id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const tx = db.transaction("pendingRecords", "readwrite");
      const store = tx.objectStore("pendingRecords");
      const request = store.get(id);

      let updated = false;

      request.onsuccess = () => {
        const record = request.result;

        if (!record) return;

        record.status = "SINCRONIZADO";
        record.syncedAt = new Date().toISOString();

        store.put(record);
        updated = true;
      };

      request.onerror = () => reject(request.error);

      tx.oncomplete = () => resolve(updated);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  // EXPONER FUNCIONES
  window.SIGDatabase = {
    openDatabase,
    countPending,
    savePending,
    getPending,
    markSynced
  };
})();
