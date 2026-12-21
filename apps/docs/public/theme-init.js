(() => {
  const root = document.documentElement;
  const platform = navigator.userAgentData?.platform || navigator.platform;
  if (/mac|iphone|ipad|ipod|ios/i.test(platform)) root.dataset.apple = "";
  let preference = "system";
  try {
    preference = localStorage.getItem("wui-theme") || preference;
  } catch {
    // Storage can be unavailable. Follow the system setting.
  }
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = preference === "system" ? systemDark : preference === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.preference = preference;
  root.classList.toggle("dark", dark);
})();
