/**
 * Sistema unificado de feedback visual en UI (toasts y modales de confirmación/entrada)
 * que reemplaza alert() y confirm() nativos del navegador.
 */

let _uiFeedbackToastTimer = null;
let _uiFeedbackActiveResolve = null;

function _uiFeedbackGetToastEl() {
  return document.getElementById("global-toast");
}

export function showUiToast(msg, kind = "info", durationMs = 2600) {
  const el = _uiFeedbackGetToastEl();
  if (!el) return;
  el.textContent = String(msg ?? "");
  el.classList.remove("is-info", "is-success", "is-warn", "is-error");
  const normalizedKind = ["info", "success", "warn", "error"].includes(kind) ? kind : "info";
  el.classList.add(`is-${normalizedKind}`, "is-visible");
  if (_uiFeedbackToastTimer) clearTimeout(_uiFeedbackToastTimer);
  _uiFeedbackToastTimer = setTimeout(() => {
    el.classList.remove("is-visible");
  }, Math.max(1200, Number(durationMs) || 2600));
}

export function isUiDialogOpen() {
  const modal = document.getElementById("ui-dialog-modal");
  return Boolean(modal && !modal.classList.contains("hidden"));
}

function _uiFeedbackFinishDialog(value) {
  const modal = document.getElementById("ui-dialog-modal");
  if (modal) modal.classList.add("hidden");
  const resolver = _uiFeedbackActiveResolve;
  _uiFeedbackActiveResolve = null;
  if (resolver) resolver(value);
}

function _uiFeedbackEscape(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _uiFeedbackEnsureModal() {
  const modal = document.getElementById("ui-dialog-modal");
  if (!modal) return null;
  if (!modal.dataset.uiBound) {
    modal.dataset.uiBound = "1";
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        _uiFeedbackFinishDialog(modal.dataset.uiMode === "confirm" ? false : null);
      }
    });
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        _uiFeedbackFinishDialog(modal.dataset.uiMode === "confirm" ? false : null);
      }
    });
  }
  return modal;
}

export function openUiConfirm({
  title = "Confirmar acción",
  message = "",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  danger = false,
} = {}) {
  const modal = _uiFeedbackEnsureModal();
  if (!modal) return Promise.resolve(false);

  if (_uiFeedbackActiveResolve) _uiFeedbackFinishDialog(false);

  modal.dataset.uiMode = "confirm";
  const titleEl = document.getElementById("ui-dialog-title");
  const msgEl = document.getElementById("ui-dialog-message");
  const fieldsEl = document.getElementById("ui-dialog-fields");
  const cancelBtn = document.getElementById("ui-dialog-cancel");
  const confirmBtn = document.getElementById("ui-dialog-confirm");
  const closeBtn = document.getElementById("ui-dialog-close");

  if (titleEl) titleEl.textContent = title;
  if (msgEl) {
    msgEl.textContent = message;
    msgEl.classList.toggle("hidden", !message);
  }
  if (fieldsEl) {
    fieldsEl.innerHTML = "";
    fieldsEl.classList.add("hidden");
  }
  if (cancelBtn) {
    cancelBtn.textContent = cancelText;
    cancelBtn.classList.remove("hidden");
  }
  if (confirmBtn) {
    confirmBtn.textContent = confirmText;
    confirmBtn.classList.toggle("btn-danger", Boolean(danger));
    confirmBtn.classList.toggle("btn-primary", !danger);
  }

  return new Promise((resolve) => {
    _uiFeedbackActiveResolve = resolve;
    const onCancel = () => _uiFeedbackFinishDialog(false);
    const onConfirm = () => _uiFeedbackFinishDialog(true);
    if (cancelBtn) cancelBtn.onclick = onCancel;
    if (closeBtn) closeBtn.onclick = onCancel;
    if (confirmBtn) confirmBtn.onclick = onConfirm;

    modal.classList.remove("hidden");
    setTimeout(() => {
      if (danger && cancelBtn) cancelBtn.focus();
      else if (confirmBtn) confirmBtn.focus();
    }, 0);
  });
}

export function openUiPrompt({
  title = "Introduce un dato",
  message = "",
  placeholder = "",
  defaultValue = "",
  confirmText = "Guardar",
  cancelText = "Cancelar",
  fields = null,
} = {}) {
  const modal = _uiFeedbackEnsureModal();
  if (!modal) return Promise.resolve(null);

  if (_uiFeedbackActiveResolve) _uiFeedbackFinishDialog(null);

  modal.dataset.uiMode = "prompt";
  const titleEl = document.getElementById("ui-dialog-title");
  const msgEl = document.getElementById("ui-dialog-message");
  const fieldsEl = document.getElementById("ui-dialog-fields");
  const cancelBtn = document.getElementById("ui-dialog-cancel");
  const confirmBtn = document.getElementById("ui-dialog-confirm");
  const closeBtn = document.getElementById("ui-dialog-close");

  const useMulti = Array.isArray(fields) && fields.length > 0;
  const fieldDefs = useMulti
    ? fields
    : [
        {
          name: "value",
          label: "",
          type: "text",
          placeholder,
          value: defaultValue,
        },
      ];

  if (titleEl) titleEl.textContent = title;
  if (msgEl) {
    msgEl.textContent = message;
    msgEl.classList.toggle("hidden", !message);
  }
  if (fieldsEl) {
    fieldsEl.innerHTML = fieldDefs
      .map((f, idx) => {
        const fid = `ui-dialog-input-${idx}`;
        const labelHtml = f.label ? `<label for="${fid}">${_uiFeedbackEscape(f.label)}</label>` : "";
        return `
          <div class="ib-field">
            ${labelHtml}
            <input
              id="${fid}"
              type="${_uiFeedbackEscape(f.type || "text")}"
              class="text-input"
              data-ui-field="${_uiFeedbackEscape(f.name || `f${idx}`)}"
              placeholder="${_uiFeedbackEscape(f.placeholder || "")}"
              value="${_uiFeedbackEscape(f.value ?? "")}"
            />
          </div>
        `;
      })
      .join("");
    fieldsEl.classList.remove("hidden");
  }
  if (cancelBtn) {
    cancelBtn.textContent = cancelText;
    cancelBtn.classList.remove("hidden");
  }
  if (confirmBtn) {
    confirmBtn.textContent = confirmText;
    confirmBtn.classList.remove("btn-danger");
    confirmBtn.classList.add("btn-primary");
  }

  return new Promise((resolve) => {
    _uiFeedbackActiveResolve = resolve;
    const collect = () => {
      if (!fieldsEl) return useMulti ? {} : "";
      if (!useMulti) {
        const inp = fieldsEl.querySelector("input");
        return inp ? inp.value : "";
      }
      const out = {};
      fieldsEl.querySelectorAll("[data-ui-field]").forEach((inp) => {
        out[inp.dataset.uiField] = inp.value;
      });
      return out;
    };
    const onCancel = () => _uiFeedbackFinishDialog(null);
    const onConfirm = () => _uiFeedbackFinishDialog(collect());
    if (cancelBtn) cancelBtn.onclick = onCancel;
    if (closeBtn) closeBtn.onclick = onCancel;
    if (confirmBtn) confirmBtn.onclick = onConfirm;
    if (fieldsEl) {
      fieldsEl.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onConfirm();
          }
        });
      });
    }

    modal.classList.remove("hidden");
    setTimeout(() => {
      const firstInput = fieldsEl?.querySelector("input");
      if (firstInput) {
        firstInput.focus();
        if (firstInput.type === "text" && firstInput.value) firstInput.select();
      }
    }, 0);
  });
}
