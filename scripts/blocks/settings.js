const strings = {
  en: {
    dirty: "You have unsaved changes. Save or cancel before leaving this page.",
    clean: "All changes saved.",
    canceled: "Restored your last saved settings.",
    heading: "Check the following fields",
    displayName: "Enter a display name.",
    saving: "Saving…",
    failed: "Settings could not be saved. Your changes are kept. Try again.",
    done: "Settings saved for this session.",
  },
  zh: {
    dirty: "你有未保存的更改。离开前请保存或取消更改。",
    clean: "所有更改均已保存。",
    canceled: "已恢复上次保存的设置。",
    heading: "请检查以下字段",
    displayName: "请输入显示名称。",
    saving: "正在保存…",
    failed: "设置保存失败。你的更改已保留，请重试。",
    done: "设置已保存到本次会话。",
  },
};

function values(data) {
  return {
    displayName: data.get("displayName"),
    language: data.get("language"),
    emailUpdates: data.has("emailUpdates"),
    productNews: data.has("productNews"),
  };
}

export function connect(form, { locale, submit, onDirtyChange }) {
  const copy = strings[locale];
  const summary = form.querySelector("#problems");
  const status = form.querySelector('[role="status"]');
  const doc = form.ownerDocument;
  const view = doc.defaultView;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const fields = form.elements;
  const displayName = fields.namedItem("displayName");
  const read = () => values(new FormData(form));
  let saved = read();
  let dirty = false;
  let pending = false;
  let restoring = false;
  let lockedActions = [];

  function finishSaving() {
    pending = false;
    form.removeAttribute("aria-busy");
    for (const action of lockedActions) action.disabled = false;
    lockedActions = [];
  }

  function beforeLeave(event) {
    event.preventDefault();
    event.returnValue = "";
  }

  function updateDirty() {
    const next = JSON.stringify(read()) !== JSON.stringify(saved);
    if (next !== dirty) {
      dirty = next;
      if (dirty) view.addEventListener("beforeunload", beforeLeave, options);
      else view.removeEventListener("beforeunload", beforeLeave);
      onDirtyChange?.(dirty);
    }
    return dirty;
  }

  function clearError() {
    summary.hidden = true;
    summary.replaceChildren();
    displayName.removeAttribute("aria-invalid");
  }

  function report(message) {
    summary.textContent = message;
    summary.hidden = false;
    summary.focus();
  }

  function changed() {
    if (restoring) return;
    clearError();
    const edited = updateDirty();
    if (!pending && (edited || status.textContent !== copy.canceled))
      status.textContent = edited ? copy.dirty : copy.clean;
  }

  form.addEventListener("input", changed, options);
  form.addEventListener("change", changed, options);

  form.addEventListener(
    "reset",
    (event) => {
      event.preventDefault();
      if (pending) return;
      restoring = true;
      // Route the restored value through the input's runtime event handling.
      // Clicking native choices also updates their component state and styles.
      displayName.value = saved.displayName;
      displayName.dispatchEvent(new Event("input", { bubbles: true }));
      const language = Array.from(form.querySelectorAll('input[name="language"]')).find(
        (radio) => radio.value === saved.language,
      );
      if (language && !language.checked) language.click();
      for (const name of ["emailUpdates", "productNews"]) {
        const input = fields.namedItem(name);
        if (input.checked !== saved[name]) input.click();
      }
      restoring = false;
      clearError();
      updateDirty();
      status.textContent = copy.canceled;
    },
    { ...options, capture: true },
  );

  form.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();
      if (pending) return;
      clearError();
      if (!displayName.validity.valid || !displayName.value.trim()) {
        displayName.setAttribute("aria-invalid", "true");
        const errors = doc.createElement("ul");
        const item = doc.createElement("li");
        const link = doc.createElement("button");
        link.type = "button";
        link.className = "wui-button wui-button--link";
        link.textContent = copy.displayName;
        link.onclick = () => displayName.focus();
        item.append(link);
        errors.append(item);
        summary.append(copy.heading, errors);
        summary.hidden = false;
        summary.focus();
        return;
      }
      const data = new FormData(form);
      const snapshot = values(data);
      lockedActions = Array.from(
        form.querySelectorAll('button[type="submit"]:enabled, button[type="reset"]:enabled'),
      );
      pending = true;
      form.setAttribute("aria-busy", "true");
      for (const action of lockedActions) action.disabled = true;
      status.textContent = copy.saving;
      try {
        if (submit) await submit(data, controller.signal);
        if (controller.signal.aborted) return;
        saved = snapshot;
        status.textContent = updateDirty() ? copy.dirty : submit ? copy.clean : copy.done;
      } catch {
        if (!controller.signal.aborted) {
          status.textContent = updateDirty() ? copy.dirty : "";
          report(copy.failed);
        }
      } finally {
        if (!controller.signal.aborted) finishSaving();
      }
    },
    options,
  );

  return () => {
    // Restore this connection's controls now. A late response must not unlock a new save.
    if (pending) finishSaving();
    controller.abort();
  };
}
