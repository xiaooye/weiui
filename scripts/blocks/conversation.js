const strings = {
  en: {
    user: "You",
    assistant: "Assistant",
    demo: "Local preview. Replies are simulated. No tools run and no trial starts.",
    reply: [
      "Team includes shared projects ",
      "for up to ten people. ",
      "A team of five can add ",
      "five more people on this plan.",
    ],
    stop: "Stop response",
    streaming: "Responding…",
    complete: "Response complete.",
    stopped: "Response stopped.",
    error: "Response failed.",
    retry: "Retry last message",
    empty: "No response received.",
  },
  zh: {
    user: "你",
    assistant: "助手",
    demo: "本地预览使用模拟回复，不会调用工具或开通试用。",
    reply: [
      "团队版支持共享项目，",
      "最多可供十人使用。",
      "现在团队有五个人，",
      "还可以再加入五个人。",
    ],
    stop: "停止回复",
    streaming: "正在回复…",
    complete: "回复已完成。",
    stopped: "已停止回复。",
    error: "回复失败。",
    retry: "重试上一条消息",
    empty: "没有收到回复。",
  },
};

async function* preview(parts, signal) {
  for (const part of parts) {
    if (signal.aborted) return;
    yield part;
    await new Promise((resolve) => {
      const timer = setTimeout(done, 500);
      function done() {
        clearTimeout(timer);
        signal.removeEventListener("abort", done);
        resolve();
      }
      signal.addEventListener("abort", done, { once: true });
    });
  }
}

// Use the same public Message anatomy for new turns. Only the static template uses Markdown.
function message(role, author) {
  const article = document.createElement("article");
  article.dataset.wuiComponent = "message";
  article.dataset.part = "root";
  article.dataset.role = role;
  article.dataset.state = "complete";
  article.setAttribute("aria-label", author);
  function part(name) {
    const node = document.createElement("div");
    node.dataset.wuiComponent = "message";
    node.dataset.part = name;
    article.append(node);
    return node;
  }
  part("author").textContent = author;
  const body = part("body");
  body.dir = "auto";
  body.className = "turn-text";
  return { article, body };
}

function button(label) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "wui-button wui-button--outline";
  control.textContent = label;
  return control;
}

function draft(field, value) {
  field.setRangeText(value, 0, field.value.length, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus();
}

// respond(message, signal) supplies an async iterable of plain text chunks.
// Delegate to the section so the same handlers work even when the first render is deferred.
export function connect(section, { locale, respond }) {
  const copy = strings[locale];
  const summary = section.querySelector("#problems");
  const status = section.querySelector(':scope > [role="status"]');
  const stop = button(copy.stop);
  const retry = button(copy.retry);
  const connection = new AbortController();
  const options = { signal: connection.signal, capture: true };
  let pending;
  let failed;
  if (!respond) status.textContent = copy.demo;

  function finish(state) {
    const { turn } = pending;
    pending = undefined;
    turn.article.dataset.state = state;
    turn.article.removeAttribute("aria-busy");
    if (state !== "complete") {
      const note = document.createElement("div");
      note.dataset.wuiComponent = "message";
      note.dataset.part = "status";
      note.textContent = copy[state];
      turn.article.append(note);
    }
    status.textContent = copy[state];
    section.removeAttribute("data-streaming");
    if (document.activeElement === stop) section.querySelector("textarea").focus();
    stop.remove();
  }

  function cancel() {
    if (!pending) return;
    pending.controller.abort();
    finish("stopped");
  }

  async function send(field, previous) {
    if (pending || (!previous && !field.value.trim())) return;
    const text = previous?.text ?? field.value;
    const content = section.querySelector(
      '[data-wui-component="message-list"][data-part="content"]',
    );
    const turn = message("assistant", copy.assistant);
    const controller = new AbortController();
    const { signal } = controller;
    pending = { turn, controller };
    failed = undefined;
    summary.hidden = true;
    summary.replaceChildren();
    if (previous) {
      previous.turn.article.replaceWith(turn.article);
      field.focus();
    } else {
      const question = message("user", copy.user);
      question.body.textContent = text;
      content.append(question.article, turn.article);
      draft(field, "");
    }
    turn.article.dataset.state = "streaming";
    turn.article.setAttribute("aria-busy", "true");
    const output = document.createTextNode("");
    turn.body.append(output);
    // The log is silent during token updates. Announce each state transition once.
    const log = content.closest('[role="log"]');
    log.tabIndex = 0;
    log.scrollTop = 0;
    status.textContent = copy.streaming;
    section.setAttribute("data-streaming", "");
    field.form.querySelector('[data-part="toolbar"]').append(stop);
    try {
      const stream = respond ? await respond(text, signal) : preview(copy.reply, signal);
      if (signal.aborted) return;
      for await (const chunk of stream) {
        if (signal.aborted) return;
        if (typeof chunk !== "string") throw new TypeError("Expected a text chunk");
        output.appendData(chunk);
      }
      if (signal.aborted) return;
      if (!output.data.trim()) output.data = copy.empty;
      finish("complete");
    } catch {
      if (signal.aborted) return;
      failed = { text, turn };
      finish("error");
      summary.append(copy.error, " ", retry);
      summary.hidden = false;
      if (section.contains(document.activeElement)) summary.focus();
    }
  }

  section.addEventListener(
    "click",
    (event) => {
      if (event.target === stop) {
        cancel();
        return;
      }
      if (event.target === retry) {
        send(section.querySelector("textarea"), failed);
        return;
      }
      const suggestion = event.target.closest(
        '[data-wui-component="prompt-suggestions"][data-part="item"]',
      );
      if (suggestion && suggestion.getAttribute("aria-disabled") !== "true")
        draft(section.querySelector("textarea"), suggestion.textContent.trim());
    },
    options,
  );

  // Core submits directly on Enter. Capture that key and native form submits before
  // the default clear, so a second attempt during streaming never loses a draft.
  section.addEventListener(
    "keydown",
    (event) => {
      const field = event.target;
      if (
        !field.matches("textarea") ||
        event.isComposing ||
        event.keyCode === 229 ||
        field.hasAttribute("data-composing")
      )
        return;
      if (event.key === "Escape" && pending) {
        event.preventDefault();
        cancel();
      }
      if (
        event.key !== "Enter" ||
        event.altKey ||
        (event.shiftKey && !event.metaKey && !event.ctrlKey)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      send(field);
    },
    options,
  );
  section.addEventListener(
    "submit",
    (event) => {
      if (!event.target.matches("form")) return;
      event.preventDefault();
      event.stopPropagation();
      send(event.target.querySelector("textarea"));
    },
    options,
  );
  return () => {
    connection.abort();
    cancel();
    summary.replaceChildren();
    summary.hidden = true;
    status.textContent = "";
  };
}
