const strings = {
  en: {
    heading: "Check the following fields",
    email: "Enter a valid email address.",
    password: "Enter your password.",
    waiting: "Signing in…",
    done: "Fields are valid. This example sends no credentials.",
    failed: "Sign-in failed. Check your details and try again.",
    recovery: "Connect your account recovery page here.",
  },
  zh: {
    heading: "请检查以下字段",
    email: "请输入有效的邮箱地址。",
    password: "请输入密码。",
    waiting: "正在登录…",
    done: "格式检查通过。此示例不会发送登录信息。",
    failed: "登录失败，请检查信息后重试。",
    recovery: "请在应用中配置找回密码的页面。",
  },
};

export function connect(form, { locale, submit, recover }) {
  const copy = strings[locale],
    summary = form.querySelector("#problems"),
    status = form.querySelector('[role="status"]');
  const controller = new AbortController(),
    options = { signal: controller.signal };
  let pending = false;
  function clear() {
    summary.hidden = true;
    summary.replaceChildren();
    for (const input of form.querySelectorAll('[aria-invalid="true"]'))
      input.removeAttribute("aria-invalid");
    status.textContent = "";
  }
  form.addEventListener(
    "input",
    () => {
      if (!pending) clear();
    },
    options,
  );
  form.addEventListener(
    "click",
    (e) => {
      if (!e.target.closest('a[href="#recovery"]')) return;
      e.preventDefault();
      if (recover) recover();
      else status.textContent = copy.recovery;
    },
    options,
  );
  form.addEventListener(
    "submit",
    async (e) => {
      e.preventDefault();
      if (pending) return;
      clear();
      const errors = document.createElement("ul");
      for (const input of form.querySelectorAll("input")) {
        if (input.validity.valid) continue;
        input.setAttribute("aria-invalid", "true");
        const item = document.createElement("li"),
          link = document.createElement("button");
        link.type = "button";
        link.className = "wui-button wui-button--link";
        link.textContent = copy[input.name] ?? input.validationMessage;
        link.onclick = () => input.focus();
        item.append(link);
        errors.append(item);
      }
      if (errors.childElementCount) {
        summary.append(copy.heading, errors);
        summary.hidden = false;
        summary.focus();
        return;
      }
      pending = true;
      form.setAttribute("aria-busy", "true");
      status.textContent = copy.waiting;
      try {
        if (submit) await submit(new FormData(form), controller.signal);
        if (!controller.signal.aborted) status.textContent = submit ? "" : copy.done;
      } catch {
        if (!controller.signal.aborted) {
          status.textContent = "";
          summary.textContent = copy.failed;
          summary.hidden = false;
          summary.focus();
        }
      } finally {
        pending = false;
        form.removeAttribute("aria-busy");
      }
    },
    options,
  );
  return () => controller.abort();
}
