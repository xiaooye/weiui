// A host can supply load(period, signal) to replace the local weekly summaries.
export function connect(section, { locale, load }) {
  const zh = locale === "zh";
  const words = zh ? ["已完成", "处理中", "待分配"] : ["Completed", "In progress", "Unassigned"];
  const view = document.createElement("dl"),
    status = section.querySelector(":scope > [role=status]");
  status.after(view);
  view.className = "metrics";
  const buttons = [...section.querySelectorAll("#root button")];
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "wui-button wui-button--outline";
  retry.textContent = zh ? "重试" : "Retry";
  view.after(retry);
  // Only the local example offers a state picker. In an app, the data source owns the state.
  const preview = document.createElement("details");
  if (!load) {
    const summary = document.createElement("summary");
    summary.textContent = zh ? "预览其他状态" : "Preview other states";
    preview.append(summary);
    for (const text of zh
      ? ["加载中", "空数据", "加载失败"]
      : ["Loading", "No data", "Load error"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wui-button wui-button--outline";
      button.textContent = text;
      buttons.push(button);
      preview.append(button);
    }
    retry.after(preview);
  }
  const controller = new AbortController();
  let current,
    period = "week";
  function render(rows) {
    view.replaceChildren();
    view.removeAttribute("aria-busy");
    if (!rows.length) {
      status.textContent = zh ? "该时段没有任务。" : "No tasks in this period.";
      return;
    }
    status.textContent = zh ? "已更新任务统计。" : "Task counts updated.";
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    for (const row of rows) {
      const card = document.createElement("div"),
        label = document.createElement("dt"),
        count = document.createElement("dd"),
        bar = document.createElement("meter");
      card.className = "wui-card wui-card--outlined";
      label.textContent = row.label;
      count.textContent = new Intl.NumberFormat(locale).format(row.count);
      bar.min = 0;
      bar.max = Math.max(1, total);
      bar.value = row.count;
      bar.setAttribute("aria-hidden", "true");
      count.append(bar);
      card.append(label, count);
      view.append(card);
    }
  }
  function failed() {
    view.removeAttribute("aria-busy");
    status.textContent = zh ? "无法加载任务统计。" : "Could not load task counts.";
    retry.hidden = false;
    retry.onclick = () => {
      buttons[period === "week" ? 0 : 1].focus();
      show(period === "week" ? 0 : 1);
    };
  }
  async function show(index) {
    retry.hidden = true;
    current?.abort();
    const request = new AbortController();
    current = request;
    // Previewing a state keeps the selected reporting period and its retry target.
    if (index < 2) period = index === 0 ? "week" : "previous";
    const selected = period === "week" ? 0 : 1;
    for (const [i, button] of buttons.entries())
      button.setAttribute("aria-pressed", String(i < 2 ? i === selected : i === index));
    view.replaceChildren();
    view.setAttribute("aria-busy", "true");
    status.textContent = zh ? "正在加载任务统计…" : "Loading task counts…";
    if (index === 2) return;
    if (index === 3) return render([]);
    if (index === 4) return failed();
    try {
      const rows = load
        ? await load(period, request.signal)
        : words.map((label, i) => ({ label, count: (index === 0 ? [36, 12, 4] : [21, 15, 6])[i] }));
      if (request.signal.aborted) return;
      if (
        !Array.isArray(rows) ||
        rows.some(
          (row) =>
            typeof row?.label !== "string" || !Number.isSafeInteger(row.count) || row.count < 0,
        )
      )
        return failed();
      render(rows);
    } catch {
      if (!request.signal.aborted) failed();
    }
  }
  for (const [index, button] of buttons.entries())
    button.addEventListener("click", () => show(index), { signal: controller.signal });
  show(0);
  return () => {
    controller.abort();
    current?.abort();
    view.remove();
    retry.remove();
    preview.remove();
  };
}
