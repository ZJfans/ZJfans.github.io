// Run before the stylesheet to prevent a light flash on dark pages.
(() => {
  const url = new URL(location.href);
  const query = url.searchParams.get("style");
  let saved;
  try {
    saved = localStorage.getItem("zj-style") ||
      (localStorage.getItem("ink-theme") === "dark" ? "midnight" : null);
  } catch {}
  const choices = ["crystal", "midnight", "ink"];
  function apply(value) {
    const d = document.documentElement.dataset;
    d.style = value;
    d.theme = value === "midnight" ? "dark" : "light";
  }
  function select(value) {
    apply(value);
    try { localStorage.setItem("zj-style", value); } catch {}
  }
  if (choices.includes(query)) select(query);
  else {
    const os = matchMedia("(prefers-color-scheme: dark)");
    function followSystem() { apply(os.matches ? "midnight" : "crystal"); }
    if (choices.includes(saved)) apply(saved);
    else followSystem();
  }
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("styles");
    const toggle = document.getElementById("theme");
    const options = picker.querySelectorAll("button");
    const nav = document.getElementById("nav-toggle");
    function sync() {
      for (const option of options) {
        option.setAttribute("aria-pressed", option.value === document.documentElement.dataset.style);
      }
    }
    function menu(open) {
      nav.setAttribute("aria-expanded", open);
      nav.setAttribute("aria-label", open ? "收起导航" : "展开导航");
      document.getElementById("navigation").classList.toggle("open", open);
    }
    function palette(open) {
      picker.hidden = !open;
      toggle.setAttribute("aria-expanded", open);
    }
    sync();
    nav.onclick = event => {
      const open = nav.getAttribute("aria-expanded") !== "true";
      menu(open);
      if (open && event.detail === 0) document.querySelector("#navigation a").focus();
    };
    toggle.onclick = () => palette(picker.hidden);
    for (const option of options) {
      option.onclick = () => {
        select(option.value);
        sync();
        const next = new URL(location.href);
        next.searchParams.set("style", option.value);
        history.replaceState(history.state, "", next);
        document.dispatchEvent(new Event("stylechange"));
        palette(false);
        toggle.focus({preventScroll: true});
      };
    }
    document.addEventListener("click", event => {
      if (!nav.contains(event.target)) menu(false);
      if (!toggle.contains(event.target)) palette(false);
    });
    document.addEventListener("focusin", event => {
      if (!event.target.closest(".style-menu")) palette(false);
      if (!event.target.closest(".bar")) menu(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      if (!picker.hidden) {
        palette(false);
        toggle.focus();
      } else if (nav.getAttribute("aria-expanded") === "true") {
        menu(false);
        nav.focus();
      }
    });
  });
})();
