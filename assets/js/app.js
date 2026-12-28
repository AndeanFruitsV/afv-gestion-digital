(() => {
  const home = document.getElementById("home-view");
  const quality = document.getElementById("quality-view");
  const categories = document.getElementById("quality-categories");
  const formats = document.getElementById("quality-formats");
  const formView = document.getElementById("reception-form-view");
  const list = document.getElementById("format-list");

  // AUTENTICACIÓN Y CONTROL DE SESIÓN
  // ==========================================
  const loginView = document.getElementById("login-view");
  const loginForm = document.getElementById("login-form");
  const loginMessage = document.getElementById("login-message");
  const loginButton = document.getElementById("login-button");
  const syncStatus = document.getElementById("sync-status");
  const userDisplay = document.getElementById("user-display");
  const datetimeDisplay = document.getElementById("datetime-display");
  const updateSystemButton = document.getElementById("update-system-button");
  const systemVersionDisplay = document.getElementById("system-version");
  const SESSION_KEY = "sig-afv-session";

  // La URL del backend se configurará cuando terminemos
  // la integración y preparemos el despliegue.
 const API_URL = "https://script.google.com/macros/s/AKfycbyD2hTlBJPcsP3gscnbk1T13E75LrEf-0viwVj92-3sqDMu3pKV_IUYi9MAooWke3tP/exec";

  function getLocalSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  }
// ==========================================
// USUARIO ACTIVO Y RELOJ EN TIEMPO REAL
// ==========================================

function updateTopbarUser() {
  const session = getLocalSession();

  if (userDisplay) {
    userDisplay.textContent =
      session?.usuario?.nombre || "Sin sesión";
  }
}

function updateDateTime() {
  if (!datetimeDisplay) return;

  const now = new Date();

  datetimeDisplay.textContent = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
}

// Mostrar la hora inmediatamente y actualizar cada segundo.
updateDateTime();
setInterval(updateDateTime, 1000);
  // ==========================================
// VERSION DEL SISTEMA - SERVICE WORKER
// ==========================================

async function updateSystemVersion() {
  if (!systemVersionDisplay || !("caches" in window)) return;

  try {
    const cacheNames = await caches.keys();

    const versions = cacheNames.filter(name =>
      name.startsWith("sig-afv-shell-v")
    );

    if (versions.length > 0) {
      const activeCache = versions[versions.length - 1];

      systemVersionDisplay.textContent =
        activeCache.replace("sig-afv-shell-", "v");
    }
  } catch (error) {
    console.error("No se pudo obtener la versión del sistema:", error);
  }
}

updateSystemVersion();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.ready.then(updateSystemVersion);

  navigator.serviceWorker.addEventListener(
    "controllerchange",
    updateSystemVersion
  );
}
  
  // ==========================================
  // ACTUALIZACIÓN MANUAL DEL SISTEMA
  // ==========================================

  if (updateSystemButton) {
    updateSystemButton.addEventListener("click", async () => {
      if (!navigator.onLine) {
        alert("Necesitas conexión a internet para actualizar el sistema.");
        return;
      }

      updateSystemButton.disabled = true;
      updateSystemButton.textContent = "Buscando actualizaciones...";

      try {
        const registration = await navigator.serviceWorker.ready;
        const previousActive = registration.active;
        const previousController = navigator.serviceWorker.controller;

        const result = await window.SIGOffline.checkForUpdates();

        if (!result.success) {
          throw new Error(result.message);
        }

        let worker = registration.installing;

        if (worker) {
          updateSystemButton.textContent = "Descargando actualización...";

          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error("La actualización está demorando demasiado."));
            }, 60000);

            function checkState() {
              if (worker.state === "activated") {
                clearTimeout(timeout);
                resolve();
              } else if (worker.state === "redundant") {
                clearTimeout(timeout);
                reject(new Error("No se pudo instalar la actualización."));
              }
            }

            worker.addEventListener("statechange", checkState);
            checkState();
          });
        }

        // Comprobar si realmente se activó una versión nueva.
        if (registration.active !== previousActive) {
          updateSystemButton.textContent = "Actualizando...";

          // Esperar a que la nueva versión controle esta página.
          if (
            navigator.serviceWorker.controller === previousController
          ) {
            await new Promise(resolve => {
              const timeout = setTimeout(resolve, 10000);

              navigator.serviceWorker.addEventListener(
                "controllerchange",
                () => {
                  clearTimeout(timeout);
                  resolve();
                },
                { once: true }
              );
            });
          }

          location.reload();
          return;
        }

        updateSystemButton.textContent = "Sistema actualizado";

        await updateSystemVersion();

        setTimeout(() => {
          updateSystemButton.textContent = "↻ Actualizar sistema";
          updateSystemButton.disabled = false;
        }, 3000);

      } catch (error) {
        console.error("Error al actualizar el sistema:", error);

        alert(error.message || "No se pudo actualizar el sistema.");

        updateSystemButton.textContent = "↻ Actualizar sistema";
        updateSystemButton.disabled = false;
      }
    });
  }

  function saveLocalSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function clearLocalSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  async function apiRequest(payload) {
    if (!API_URL) {
      throw new Error("El backend todavía no está configurado.");
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error("No se pudo comunicar con el servidor.");
    }

    return await response.json();
  }

function showLogin() {
  loginView.hidden = false;
  home.hidden = true;
  quality.hidden = true;

  if (syncStatus) syncStatus.hidden = true;
  logoutButton.hidden = true;

  updateTopbarUser();
}

function showApp() {
  loginView.hidden = true;
  home.hidden = false;
  quality.hidden = true;

  if (syncStatus) syncStatus.hidden = false;
  logoutButton.hidden = false;

  updateTopbarUser();
  refreshStatus();
}

  // Botón de cierre de sesión
  const logoutButton = document.createElement("button");

  logoutButton.type = "button";
  logoutButton.id = "logout-button";
  logoutButton.textContent = "Cerrar sesión";
  logoutButton.className = "logout-button";

  const topbar = document.querySelector(".topbar");

  if (topbar) {
    topbar.appendChild(logoutButton);
  }

  // INICIO DE SESIÓN
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!navigator.onLine) {
      loginMessage.textContent =
        "Necesitas conexión a internet para iniciar sesión.";
      return;
    }

    const dni = document.getElementById("login-dni").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      loginButton.disabled = true;
      loginButton.textContent = "Verificando...";
      loginMessage.textContent = "";

      const result = await apiRequest({
        action: "LOGIN",
        dni,
        password
      });

      if (!result.success) {
        throw new Error(result.message || "No se pudo iniciar sesión.");
      }

saveLocalSession({
  token: result.token,
  usuario: result.usuario
});

loginForm.reset();
showApp();

await syncPendingRecords();

    } catch (error) {
      loginMessage.textContent = error.message;
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "INGRESAR";
    }
  });

  // VALIDAR SESIÓN CON EL SERVIDOR
  async function validateCurrentSession() {
    const session = getLocalSession();

    if (!session || !session.token || !session.usuario) {
      clearLocalSession();
      showLogin();
      return false;
    }

    if (!navigator.onLine) {
      showApp();
      return true;
    }

    try {
      const result = await apiRequest({
        action: "VALIDAR_SESION",
        token: session.token
      });

      if (!result.success) {
        clearLocalSession();
        showLogin();
        loginMessage.textContent =
          "Tu sesión venció. Inicia sesión nuevamente.";
        return false;
      }

saveLocalSession({
  token: session.token,
  usuario: result.usuario
});

showApp();

await syncPendingRecords();

return true;

    } catch (error) {
      // Si no se puede contactar al servidor,
      // se conserva la sesión local para trabajar offline.
      showApp();
      return true;
    }
  }

  // CERRAR SESIÓN SIN BORRAR REGISTROS PENDIENTES
  logoutButton.addEventListener("click", async () => {
    const session = getLocalSession();

    if (session && navigator.onLine) {
      try {
        await apiRequest({
          action: "LOGOUT",
          token: session.token
        });
      } catch (error) {
        console.warn("No se pudo confirmar el cierre en el servidor.");
      }
    }

    clearLocalSession();
    showLogin();
    loginMessage.textContent = "Sesión cerrada.";
  });

  // AL RECUPERAR INTERNET, VALIDAR LA SESIÓN
  window.addEventListener("online", () => {
    validateCurrentSession();
  });

  // CATÁLOGO DE FORMATOS DE CALIDAD
  const catalog = {
    "materia-prima": {
      title: "Reportes de materia prima",
      description: "Selecciona el formato de evaluación de materia prima.",
      items: [
        [
          "Evaluación de recepción de MP",
          "Registro de evaluación durante la recepción de materia prima.",
          "reception"
        ],
[
  "Evaluación de cámaras",
  "Control de maduración por cámara, variedad y fecha de ingreso.",
  "cameras"
],
        [
          "Monitoreo de inyección de etileno",
          "Seguimiento de ciclos, tiempos y estados de las cámaras."
        ]
      ]
    },

    "acondicionado": {
      title: "Reportes de acondicionado",
      description: "Selecciona el formato correspondiente al proceso.",
      items: [
        ["Evaluación de corte", "Registro de medidas de corte, Brix y resultado."],
        ["Verificación de balanzas", "Registro de verificación con pesa patrón."]
      ]
    },

    "producto-terminado": {
      title: "Reportes de producto terminado",
      description: "Formatos pendientes de incorporación.",
      items: []
    }
  };

  // NAVEGACIÓN ENTRE PANTALLAS
  document.getElementById("open-quality").addEventListener("click", async () => {
  const session = getLocalSession();

  if (!session || !session.token || !session.usuario) {
    showLogin();
    return;
  }

  const permisos = session.usuario.permisos;

  // Si no hay internet, utilizar los permisos guardados al iniciar sesión.
  if (!navigator.onLine) {
    if (!permisos?.RECEPCION_MP?.puedeVer) {
      alert("No tienes autorización para ingresar al módulo de Calidad.");
      return;
    }

    home.hidden = true;
    quality.hidden = false;
    window.scrollTo(0, 0);
    return;
  }

  try {
    const respuesta = await apiRequest({
      action: "VERIFICAR_ACCESO",
      token: session.token,
      modulo: "RECEPCION_MP"
    });

    if (!respuesta.success || !respuesta.autorizado) {
      alert(respuesta.message || "No tienes autorización para ingresar.");
      return;
    }

    home.hidden = true;
    quality.hidden = false;
    window.scrollTo(0, 0);

  } catch (error) {
    alert("No se pudo verificar tu autorización. Comprueba tu conexión e inténtalo nuevamente.");
  }
});
  document.getElementById("back-home").addEventListener("click", () => {
    quality.hidden = true;
    home.hidden = false;
    categories.hidden = false;
    formats.hidden = true;
    formView.hidden = true;
    window.scrollTo(0, 0);
  });

  document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      const category = catalog[button.dataset.category];

      document.getElementById("category-title").textContent = category.title;
      document.getElementById("category-description").textContent =
        category.description;

      list.replaceChildren();

      if (category.items.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No hay formatos incorporados todavía.";
        list.appendChild(message);
      }

      category.items.forEach(([name, description, action]) => {
        const card = document.createElement("article");
        card.className = "format-card";

        const icon = document.createElement("span");
        icon.className = "format-icon";
        icon.textContent = "▤";

        const info = document.createElement("div");
        info.className = "format-info";

        const title = document.createElement("strong");
        title.textContent = name;

        const detail = document.createElement("small");
        detail.textContent = description;

        info.append(title, detail);

        
const button = document.createElement("button");
button.type = "button";
button.className =
  action === "reception" || action === "cameras"
    ? "format-open-button"
    : "format-state";

button.textContent =
  action === "reception" || action === "cameras"
    ? "Abrir formulario →"
    : "Por implementar";

if (action === "reception") {
  button.addEventListener("click", openReception);
} else if (action === "cameras") {
  button.addEventListener("click", openCameraEvaluation);
}


        card.append(icon, info, button);
        list.appendChild(card);
      });

      categories.hidden = true;
      formats.hidden = false;
      formView.hidden = true;

      window.scrollTo(0, 0);
    });
  });

  document.getElementById("back-categories").addEventListener("click", () => {
    formats.hidden = true;
    categories.hidden = false;
    formView.hidden = true;
    window.scrollTo(0, 0);
  });

  document.getElementById("back-formats").addEventListener("click", () => {
    formView.hidden = true;
    formats.hidden = false;
    window.scrollTo(0, 0);
  });

document.getElementById("back-camera-form").addEventListener("click", () => {
  document.getElementById("camera-form-view").hidden = true;
  formats.hidden = false;
  window.scrollTo(0, 0);
});

  // FORMULARIO DE RECEPCIÓN DE MATERIA PRIMA
  const form = document.getElementById("reception-form");
  const totalInput = document.getElementById("total-unidades");

  const maturityInputs = [
    ...document.querySelectorAll(".maturity-count")
  ];

  const defectInputs = [
    ...document.querySelectorAll(".defect-count")
  ];

 const calibreInputs = [
  ...document.querySelectorAll(".calibre-count")
];

const percentageInputs = [
  ...maturityInputs,
  ...defectInputs,
  ...calibreInputs
];

  const saveButton = form.querySelector('button[type="submit"]');
  function openReception() {
  formats.hidden = true;
  formView.hidden = false;

  setDefaultDateTime();

  const session = getLocalSession();

  document.getElementById("analista-eval").value =
    session?.usuario?.nombre || "";

  updateCalculations();

  window.scrollTo(0, 0);
}
  // ABRIR FORMULARIO DE RECEPCIÓN DE MATERIA PRIMA
function openReception() {
  formats.hidden = true;
  formView.hidden = false;

  setDefaultDateTime();

  const session = getLocalSession();

  document.getElementById("analista-eval").value =
    session?.usuario?.nombre || "";

  updateCalculations();

  window.scrollTo(0, 0);
}
function addCameraLot() {
  const template = document.getElementById("camera-lot-template");
  const container = document.getElementById("camera-lots-container");

  const lot = template.content.cloneNode(true);
  const lotCard = lot.querySelector(".camera-lot-card");

  const lotNumber = container.children.length + 1;

  lotCard.querySelector(".camera-lot-title").textContent =
    `Lote de evaluación ${lotNumber}`;

  const mature = lotCard.querySelector(".camera-mature");
  const pinto = lotCard.querySelector(".camera-pinto");
  const green = lotCard.querySelector(".camera-green");

  function updateLotPercentages() {
    const matureUnits = Number(mature.value) || 0;
    const pintoUnits = Number(pinto.value) || 0;
    const greenUnits = Number(green.value) || 0;

    const total = matureUnits + pintoUnits + greenUnits;

    lotCard.querySelector(".camera-mature-percent").value =
      total ? `${percentage(matureUnits, total).toFixed(1)} %` : "0.0 %";

    lotCard.querySelector(".camera-pinto-percent").value =
      total ? `${percentage(pintoUnits, total).toFixed(1)} %` : "0.0 %";

    lotCard.querySelector(".camera-green-percent").value =
      total ? `${percentage(greenUnits, total).toFixed(1)} %` : "0.0 %";
  }

  [mature, pinto, green].forEach(input => {
    input.addEventListener("input", updateLotPercentages);
  });

  lotCard.querySelector(".remove-camera-lot").addEventListener("click", () => {
    lotCard.remove();
    renumberCameraLots();
  });

  container.appendChild(lot);
}

function renumberCameraLots() {
  document.querySelectorAll(".camera-lot-card").forEach((lot, index) => {
    lot.querySelector(".camera-lot-title").textContent =
      `Lote de evaluación ${index + 1}`;
  });
}

// BOTÓN PARA AGREGAR LOTES
document.getElementById("add-camera-lot").addEventListener("click", () => {
  addCameraLot();
});

// ABRIR EVALUACIÓN DE CÁMARAS
function openCameraEvaluation() {
  formats.hidden = true;
  formView.hidden = true;

  const cameraView = document.getElementById("camera-form-view");
  const lotsContainer = document.getElementById("camera-lots-container");

  if (lotsContainer.children.length === 0) {
    addCameraLot();
  }

  cameraView.hidden = false;

  const now = new Date();
  const localDate = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  );

  document.getElementById("camera-date").value =
    localDate.toISOString().slice(0, 10);

  document.getElementById("camera-time").value =
    localDate.toISOString().slice(11, 16);

  const session = getLocalSession();

  document.getElementById("camera-analyst").value =
    session?.usuario?.nombre || "";

  window.scrollTo(0, 0);
}

  // ==========================================
// GUARDAR EVALUACIÓN DE CÁMARAS EN INDEXEDDB
// ==========================================

const cameraForm = document.getElementById("camera-evaluation-form");

cameraForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!cameraForm.reportValidity()) {
    return;
  }

  const saveButton = document.getElementById("save-camera-evaluation");

  const lots = Array.from(
    document.querySelectorAll("#camera-lots-container .camera-lot-card")
  );

  if (lots.length === 0) {
    alert("Agrega por lo menos un lote para guardar la evaluación.");
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Guardando...";

  try {
    const lotData = lots.map((lot, index) => {
      const maduro = Number(lot.querySelector(".camera-mature").value) || 0;
      const pinto = Number(lot.querySelector(".camera-pinto").value) || 0;
      const verde = Number(lot.querySelector(".camera-green").value) || 0;

      const totalUnidades = maduro + pinto + verde;

      return {
        lote: index + 1,
        fruto: lot.querySelector(".camera-fruit").value.trim(),
        variedad: lot.querySelector(".camera-variety").value.trim(),
        fechaIngreso: lot.querySelector(".camera-entry-date").value,
        pesoNetoKg: Number(lot.querySelector(".camera-net-weight").value),
        maduro,
        pinto,
        verde,
        totalUnidades,
        porcentajeMaduro: percentage(maduro, totalUnidades),
        porcentajePinto: percentage(pinto, totalUnidades),
        porcentajeVerde: percentage(verde, totalUnidades)
      };
    });

    const record = {
      id: window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `CAM-${Date.now()}-${Math.floor(Math.random() * 100000)}`,

      formType: "EVALUACION_CAMARAS",

      createdAt: new Date().toISOString(),

      status: "PENDIENTE_SINCRONIZACION",

      data: {
        fecha: document.getElementById("camera-date").value,
        hora: document.getElementById("camera-time").value,
        analista: document.getElementById("camera-analyst").value.trim(),
        camara: document.getElementById("camera-number").value,
        lotes: lotData
      }
    };

    await window.SIGDatabase.savePending(record);

    alert("Evaluación de cámaras guardada correctamente en este dispositivo.");

    cameraForm.reset();

    document.getElementById("camera-lots-container").replaceChildren();

    document.getElementById("camera-form-view").hidden = true;
    formats.hidden = false;

    window.scrollTo(0, 0);

    await refreshStatus();
    await syncPendingRecords();
  } catch (error) {
    console.error("Error al guardar evaluación de cámaras:", error);

    alert("No se pudo guardar la evaluación. Intenta nuevamente.");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Guardar evaluación";
  }
});
  function setDefaultDateTime() {
    
    const now = new Date();
    const localDate = new Date(
      now.getTime() - now.getTimezoneOffset() * 60000
    );

    document.getElementById("fecha-eval").value =
      localDate.toISOString().slice(0, 10);

    document.getElementById("hora-eval").value =
      localDate.toISOString().slice(11, 16);
  }

  function percentage(units, total) {
    if (!total) return 0;
    return Number(((units / total) * 100).toFixed(1));
  }

  function updateCalculations() {
    const total = Number(totalInput.value) || 0;

    // PORCENTAJES DE MADURACIÓN Y DEFECTOS
    percentageInputs.forEach(input => {
      const units = Number(input.value) || 0;
      const output = document.querySelector(
        `[data-percent="${input.name}"]`
      );

      output.textContent = total
        ? `${percentage(units, total).toFixed(1)} %`
        : "—";

      input.setCustomValidity(
        total && units > total
          ? "La cantidad no puede superar el total de frutos evaluados."
          : ""
      );
    });

    // VALIDACIÓN DE LA SUMA DE MADURACIÓN
    const maturitySum = maturityInputs.reduce(
      (sum, input) => sum + (Number(input.value) || 0),
      0
    );

    const maturityHint = document.getElementById("maturity-validation");

    if (!total) {
      maturityHint.textContent =
        "Ingresa el total y distribuye las unidades por estado.";
      maturityHint.className = "validation-hint";
      totalInput.setCustomValidity("");
    } else if (maturitySum === total) {
      maturityHint.textContent =
        `Distribución correcta: ${maturitySum} de ${total} unidades (100 %).`;
      maturityHint.className = "validation-hint valid";
      totalInput.setCustomValidity("");
    } else {
      maturityHint.textContent =
        `La suma de maduración es ${maturitySum}; debe coincidir con ${total} unidades.`;
      maturityHint.className = "validation-hint warning";
      totalInput.setCustomValidity(
        "La suma de verde, pinto y maduro debe coincidir con el total evaluado."
      );
    }

    // VALIDACIÓN DE CALIBRES: NO SUPERAR EL TOTAL
    calibreInputs.forEach(input => {
      const units = Number(input.value) || 0;

      input.setCustomValidity(
        total && units > total
          ? "La cantidad no puede superar el total de frutos evaluados."
          : ""
      );
    });
    // CALCULAR Y VALIDAR PORCENTAJES DE CALIBRES
const calibreSum = calibreInputs.reduce(
  (sum, input) => sum + (Number(input.value) || 0),
  0
);

const calibreHint = document.getElementById("calibre-validation");

if (calibreHint) {
  if (!total) {
    calibreHint.textContent =
      "La suma de ambos calibres debe coincidir con el total evaluado.";
  } else if (calibreSum === total) {
    calibreHint.textContent =
      `Distribución correcta: ${calibreSum} de ${total} unidades (100 %).`;
  } else {
    calibreHint.textContent =
      `La suma de calibres es ${calibreSum}; debe coincidir con ${total} unidades.`;
  }
}
  }

  totalInput.addEventListener("input", updateCalculations);

  percentageInputs.forEach(input => {
    input.addEventListener("input", updateCalculations);
  });

  calibreInputs.forEach(input => {
    input.addEventListener("input", updateCalculations);
  });

  // CONVERTIR LOS DATOS DEL FORMULARIO A VALORES NUMÉRICOS
  function collectFormData() {
    const data = {};

    for (const [key, value] of new FormData(form).entries()) {
      const field = form.elements[key];

      if (field && field.type === "number") {
        data[key] = value === "" ? null : Number(value);
      } else {
        data[key] = value.trim();
      }
    }

    return data;
  }

  // GUARDAR REGISTRO LOCALMENTE
  form.addEventListener("submit", async event => {
    event.preventDefault();

    updateCalculations();

    if (!form.reportValidity()) {
      return;
    }

    const data = collectFormData();
    const total = data.totalUnidades;

    const maturitySum =
      data.maduracionVerde +
      data.maduracionPinto +
      data.maduracionMaduro;

    if (maturitySum !== total) {
      document.getElementById("maturity-validation").scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
      return;
    }
// VALIDACIÓN DE LA SUMA DE CALIBRES
const calibreSum =
  (Number(data.calibreMenor300) || 0) +
  (Number(data.calibreMayor300) || 0);

if (calibreSum !== total) {
  const calibreHint = document.getElementById("calibre-validation");

  if (calibreHint) {
    calibreHint.textContent =
      `La suma de calibres es ${calibreSum}; debe coincidir con ${total} unidades.`;

    calibreHint.className = "validation-hint warning";

    calibreHint.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }

  return;
}
    // PORCENTAJES QUE SE GUARDARÁN EN LA BASE LOCAL
   const calculations = {
  // PORCENTAJES DE MADURACIÓN
  maduracionVerde: percentage(data.maduracionVerde, total),
  maduracionPinto: percentage(data.maduracionPinto, total),
  maduracionMaduro: percentage(data.maduracionMaduro, total),

  // PORCENTAJES DE CALIBRES
  calibreMenor300: percentage(data.calibreMenor300, total),
  calibreMayor300: percentage(data.calibreMayor300, total),

  // PORCENTAJES DE DEFECTOS
  defectoDanoMecanico: percentage(data.defectoDanoMecanico, total),
  defectoRusset: percentage(data.defectoRusset, total),
  defectoMosca: percentage(data.defectoMosca, total),
  defectoLatex: percentage(data.defectoLatex, total),
  defectoOtros: percentage(data.defectoOtros, total)
};

    const recordId = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `MP-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

    const record = {
      id: recordId,
      formType: "EVALUACION_RECEPCION_MP",
      createdAt: new Date().toISOString(),
      status: "PENDIENTE_SINCRONIZACION",
      data,
      calculations
    };

    try {
      saveButton.disabled = true;
      saveButton.textContent = "Guardando…";

      await window.SIGDatabase.savePending(record);

      document.getElementById("save-message").textContent =
        "Registro guardado correctamente en este dispositivo. Está pendiente de sincronización con Google Sheets.";

      form.reset();
      setDefaultDateTime();
      updateCalculations();
      await refreshStatus();
      await syncPendingRecords()
    } catch (error) {
      document.getElementById("save-message").textContent =
        "No se pudo guardar el registro. Verifica el almacenamiento del navegador e inténtalo nuevamente.";

      console.error("Error al guardar evaluación:", error);

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Guardar registro";
    }
  });

  // ESTADO DE CONEXIÓN Y REGISTROS PENDIENTES
  const syncIcon = document.getElementById("sync-icon");
  const syncLabel = document.getElementById("sync-label");

 async function refreshStatus() {
  let pending = 0;

  try {
    pending = await window.SIGDatabase.countPending();
  } catch (error) {
    console.error("No se pudo consultar la cola local:", error);
  }

 if (!navigator.onLine) {
  syncIcon.textContent = "☁";
  syncLabel.textContent = `PRUEBA: ${pending} REGISTROS`;
  return;
}

  syncIcon.textContent = pending ? "⇧" : "✓";
  syncLabel.textContent = pending
    ? `${pending} pendiente(s)`
    : "Con conexión";
}

  // ==========================================
  // SINCRONIZAR REGISTROS PENDIENTES CON GOOGLE SHEETS
  // ==========================================

  let sincronizando = false;

  async function syncPendingRecords() {
    if (sincronizando || !navigator.onLine) {
      return;
    }

    const session = getLocalSession();

    if (!session || !session.token || !session.usuario) {
      return;
    }

    sincronizando = true;

    try {
      const pendientes = await window.SIGDatabase.getPending();

      if (pendientes.length === 0) {
        return;
      }

      syncIcon.textContent = "⇧";
      syncLabel.textContent = "Sincronizando...";

      // VALIDAR SESIÓN ANTES DE ENVIAR REGISTROS
      const validacion = await apiRequest({
        action: "VALIDAR_SESION",
        token: session.token
      });

      if (!validacion.success) {
        clearLocalSession();
        showLogin();

        loginMessage.textContent =
          "Tu sesión venció. Inicia sesión nuevamente para sincronizar los registros pendientes.";

        return;
      }

      saveLocalSession({
        token: session.token,
        usuario: validacion.usuario
      });

      // ENVIAR LOS REGISTROS UNO POR UNO
      for (const record of pendientes) {

        if (!navigator.onLine) {
          break;
        }

        try {
          const resultado = await apiRequest({
            action: "REGISTRAR",
            token: session.token,
            record: record
          });

          // SOLO MARCAR SI EL SERVIDOR CONFIRMA LA RECEPCIÓN
          if (resultado.success === true) {
            await window.SIGDatabase.markSynced(record.id);
          } else {
            console.warn(
              "Registro pendiente. El servidor no confirmó su recepción:",
              record.id,
              resultado.message
            );

            break;
          }

        } catch (error) {
          console.error(
            "Error al sincronizar el registro:",
            record.id,
            error
          );

          break;
        }
      }

    } catch (error) {
      console.error("Error durante la sincronización:", error);

    } finally {
      sincronizando = false;
      await refreshStatus();
    }
  }

  window.addEventListener("online", refreshStatus);
  window.addEventListener("offline", refreshStatus);

  document.getElementById("sync-status").addEventListener(
    "click",
    refreshStatus
  );

  // INICIALIZACIÓN
  window.SIGOffline.registerServiceWorker();
  setDefaultDateTime();
  updateCalculations();
refreshStatus();
validateCurrentSession();
})();
