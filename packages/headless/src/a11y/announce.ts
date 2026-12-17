export function announce(message: string, priority: "polite" | "assertive" = "polite"): void {
  const id = `wui-live-region-${priority}`;
  let region = document.getElementById(id);

  if (!region) {
    region = document.createElement("div");
    region.id = id;
    region.setAttribute("role", priority === "assertive" ? "alert" : "status");
    region.setAttribute("aria-live", priority);
    region.setAttribute("aria-atomic", "true");
    region.className = "wui-sr-only";
    document.body.appendChild(region);
  }

  region.textContent = "";
  requestAnimationFrame(() => {
    // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    region!.textContent = message;
  });
}
