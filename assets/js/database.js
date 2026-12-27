// Base local IndexedDB. No guarda contraseñas ni credenciales.
(() => {
  const DB_NAME = "sig-afv-local";
  const DB_VERSION = 1;
  let dbPromise;

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("pendingRecords")) {
          const store = db.createObjectStore("pendingRecords", { keyPath: "id" });
          store.createIndex("createdAt", "createdAt");
          store.createIndex("status", "status");
        }
        if (!db.objectStoreNames.contains("formDefinitions")) {
          db.createObjectStore("formDefinitions", { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  async function countPending() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction("pendingRecords").objectStore("pendingRecords").count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  window.SIGDatabase = { openDatabase, countPending };
})();
