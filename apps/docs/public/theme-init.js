(() => {
  try {
    // biome-ignore lint/correctness/noInnerDeclarations: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    var stored = localStorage.getItem("wui-theme");
    // biome-ignore lint/correctness/noInnerDeclarations: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    var theme = stored || "system";
    // biome-ignore lint/correctness/noInnerDeclarations: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    // biome-ignore lint/correctness/noInnerDeclarations: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    var resolved = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
    document.documentElement.dataset.theme = resolved;
    if (resolved === "dark") document.documentElement.classList.add("dark");
    // biome-ignore lint/correctness/noUnusedVariables: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  } catch (e) {}
})();
