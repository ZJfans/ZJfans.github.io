const root = document.documentElement;
const syntax = document.querySelector("#syntax");
const finder = document.querySelector("#finder");
const input = finder.querySelector("input");
const results = finder.querySelector(".results");
let articles;

function syncTheme() {
  const dark = root.dataset.theme === "dark";
  if (syntax) syntax.href = dark ? "/css/highlight-dark.css" : "/css/highlight.css";
  const frame = document.querySelector(".giscus-frame");
  frame?.contentWindow.postMessage({
    giscus: { setConfig: { theme: dark ? "dark" : "light" } }
  }, "https://giscus.app");
}
syncTheme();
document.addEventListener("stylechange", syncTheme);

function message(text) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  results.replaceChildren(paragraph);
}

function showResults() {
  if (!articles) return;
  const query = input.value.trim().toLowerCase();
  const words = query.split(/\s+/);
  const matches = articles.filter(post => words.every(word => post.search.includes(word)));
  if (!matches.length) {
    message("没有匹配的文章，试试其他关键词。");
    return;
  }
  if (query) matches.sort((a, b) => Number(b.title.toLowerCase().includes(query)) - Number(a.title.toLowerCase().includes(query)));
  results.replaceChildren();
  for (const post of query ? matches : matches.slice(0, 5)) {
    const link = document.createElement("a");
    link.href = post.url;
    link.textContent = post.title;
    const summary = document.createElement("small");
    const position = post.text.toLowerCase().indexOf(words[0]);
    const start = Math.max(0, position - 20);
    summary.textContent = !query || position < 0
      ? post.tags.map(tag => "#" + tag).join("　")
      : (start ? "…" : "") + post.text.slice(start, start + 86) + "…";
    link.append(summary);
    results.append(link);
  }
  results.scrollTop = 0;
}

async function search() {
  finder.showModal();
  input.focus();
  input.select();
  if (!articles) {
    message("正在加载文章…");
    try {
      const response = await fetch("/assets/ink/search.json?v=3");
      if (!response.ok) throw new Error();
      const data = await response.json();
      articles = data.map(post => ({
        ...post, search: [post.title, ...post.tags, post.text].join(" ").toLowerCase()
      }));
    } catch {
      message("文章索引加载失败，请关闭后重新搜索。");
      return;
    }
  }
  showResults();
}
document.querySelector("#search").onclick = search;
input.oninput = showResults;
finder.onclick = event => { if (event.target === finder) finder.close(); };
input.onkeydown = event => {
  if (event.isComposing) return;
  if (event.key === "Enter" || event.key === "ArrowDown") {
    event.preventDefault();
    const first = results.querySelector("a");
    if (event.key === "Enter") first?.click();
    else first?.focus();
  }
};
document.addEventListener("keydown", event => {
  if ((event.key === "/" || ((event.metaKey || event.ctrlKey) && event.key === "k")) && !event.isComposing && !event.altKey &&
      !document.querySelector("dialog[open]") && !event.target.matches("input,textarea,[contenteditable]")) {
    event.preventDefault();
    search();
  }
});

results.onkeydown = event => {
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  event.preventDefault();
  const link = event.target;
  const next = event.key === "ArrowUp" ? link.previousElementSibling || input : link.nextElementSibling || link;
  next.focus();
};

function updateNavigation() {
  if (location.pathname !== "/" && location.pathname !== "/index.html") return;
  const current = location.hash === "#works" ? "/#works" : "/";
  for (const link of document.querySelectorAll(".bar nav a")) {
    if (link.getAttribute("href") === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", updateNavigation);
updateNavigation();

const contents = document.querySelector(".reading aside details");
if (contents) {
  if (matchMedia("(max-width: 980px)").matches) contents.open = false;
  const headings = Array.from(contents.querySelectorAll("a"), link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(row => row.heading);
  let active;
  function highlight() {
    const current = headings.findLast(row => row.heading.getBoundingClientRect().top <= 100);
    if (current === active) return;
    active?.link.removeAttribute("aria-current");
    current?.link.setAttribute("aria-current", "location");
    active = current;
  }
  document.addEventListener("scroll", highlight, { passive: true });
  highlight();
}

for (const figure of document.querySelectorAll(".markdown-body figure.highlight, .markdown-body > pre")) {
  const code = figure.matches("pre") ? figure : figure.querySelector("td.code pre");
  if (!code) continue;
  const wrapper = document.createElement("div");
  wrapper.className = "snippet";
  const copy = document.createElement("button");
  copy.className = "copy";
  copy.textContent = "复制";
  copy.setAttribute("aria-label", "复制代码");
  let reset;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.innerText);
      copy.textContent = "已复制";
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(code);
      copy.textContent = "已选中，请手动复制";
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = "复制"; }, 2000);
  };
  figure.before(wrapper);
  wrapper.append(figure, copy);
}

for (const image of document.querySelectorAll(".markdown-body img")) {
  if (image.closest("a")) continue;
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.setAttribute("aria-label", "放大图片 " + image.alt);
  image.onclick = () => {
    const dialog = document.createElement("dialog");
    dialog.className = "zoom";
    dialog.setAttribute("aria-label", "查看大图，点击关闭");
    const preview = new Image();
    preview.src = image.src;
    preview.alt = image.alt;
    dialog.append(preview);
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.onclick = () => dialog.close();
    dialog.showModal();
  };
  image.onkeydown = event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      image.click();
    }
  };
}

const comments = document.querySelector(".giscus");
if (comments) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.crossOrigin = "anonymous";
    script.async = true;
    Object.assign(script.dataset, {
      repo: "ZJfans/ZJfans.github.io", repoId: "R_kgDOLYg-XA",
      category: "Announcements", categoryId: "DIC_kwDOLYg-XM4Ceo1C",
      mapping: "pathname", reactionsEnabled: "1", emitMetadata: "0",
      inputPosition: "bottom", lang: "zh-CN", theme: root.dataset.theme || "light"
    });
    script.onerror = () => {
      const link = document.createElement("a");
      link.href = "https://github.com/ZJfans/ZJfans.github.io/discussions";
      link.textContent = "前往 GitHub Discussions 查看评论";
      comments.replaceChildren(link);
    };
    comments.append(script);
  }, { rootMargin: "400px" });
  observer.observe(comments);
}
