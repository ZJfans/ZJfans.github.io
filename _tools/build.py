"""Run with Python 3.10+, beautifulsoup4 and Pillow. Article HTML is the source of truth."""
import json
from collections import Counter
from dataclasses import dataclass
from html import escape
from pathlib import Path
from urllib.parse import quote, unquote
from bs4 import BeautifulSoup
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
HOST = "https://zjfans.github.io"
GITHUB = "https://github.com/ZJfans"
MAIL = "zjfanss@gmail.com"
INTRO = "网关开发工程师，专注于 Nginx 与 OpenResty。"
ASSETS = "/assets/ink/"
ICONS = {
    "search": '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
    "moon": '<path d="M20.8 13.7A9 9 0 0 1 10.3 3.2a9 9 0 1 0 10.5 10.5Z"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    "close": '<path d="M5 5l14 14M5 19 19 5"/>',
    "right": '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    "play": '<path d="M6.5 4.5 19 12 6.5 19.5Z"/>',
    "layers": '<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    "terminal": '<rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
    "route": '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M7.5 12h2a3 3 0 0 0 3-3V8a3 3 0 0 1 3-3h1m-9 7h2a3 3 0 0 1 3 3v1a3 3 0 0 0 3 3h1"/>',
    "model": '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M8 4.3l9 5V14"/>',
    "up": '<path d="M12 21V4m-7 7 7-7 7 7"/>',
    "mail": '<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
    "github": '<path stroke="none" fill="currentColor" d="M12 .7C5.7.7.6 5.8.6 12.1c0 5 3.3 9.3 7.8 10.8.6.1.8-.2.8-.5v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.2.7-1.5-2.5-.3-5.2-1.3-5.2-5.6 0-1.2.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.7 0c2.1-1.5 3.1-1.2 3.1-1.2.6 1.5.2 2.7.1 3 .8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.3-5.2 5.6.4.4.8 1.1.8 2.1v3.2c0 .3.2.6.8.5a11.4 11.4 0 0 0-3.8-22.2Z"/>',
}


def icon(name):
    return f'<svg class="icon {name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{ICONS[name]}</svg>'


def write(path, content):
    file = ROOT / path
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(content.rstrip() + "\n", encoding="utf-8", newline="\n")


def url_for(path):
    return "/" + quote(str(path).replace("\\", "/").removesuffix("index.html"))


def page(path, title, body, section="文章", desc=INTRO, article=False):
    items = [("首页", "/"), ("文章", "/archives/"), ("作品", "/#works"), ("关于", "/about/")]
    nav = ""
    for label, href in items:
        current = ' aria-current="page"' if label == section else ""
        nav += f'<a href="{href}"{current}>{label}</a>'
    title = escape(title + " | 张三疯" if title else "张三疯的个人网站 | ZJfans")
    canonical = HOST + url_for(path)
    styles = '<link rel="stylesheet" href="/css/highlight.css" id="syntax">' if article else ""
    write(path, f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{escape(desc)}">
<meta name="author" content="张三疯">
<link rel="canonical" href="{canonical}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:type" content="{'article' if article else 'website'}">
<meta property="og:url" content="{canonical}">
<link rel="icon" href="{ASSETS}mark.svg">
{styles}
<script>try {{ if (localStorage.getItem("ink-theme") === "dark") document.documentElement.dataset.theme = "dark" }} catch {{}}</script>
<link rel="stylesheet" href="{ASSETS}site.css">
<script defer src="{ASSETS}site.js"></script>
</head>
<body id="top">
<a class="skip" href="#main">跳到正文</a>
<header class="site-head">
 <div class="wrap bar">
  <a class="brand" href="/" aria-label="ZJfans 首页">ZJfans</a>
  <nav aria-label="主导航">{nav}</nav>
  <div class="tools">
   <button id="search" aria-label="搜索文章" title="搜索文章 ( / )">{icon('search')}</button>
   <button id="theme" aria-label="切换深色模式">{icon('moon')}{icon('sun')}</button>
  </div>
 </div>
</header>
<main id="main">{body}</main>
<footer class="wrap bottom"><span>© 张三疯</span><a href="{GITHUB}">GitHub</a><a href="mailto:{MAIL}">邮件</a><a href="#top" aria-label="返回顶部">{icon('up')}</a></footer>
<dialog id="finder" aria-label="搜索文章">
 <form method="dialog">{icon('search')}<input type="search" placeholder="搜索标题、标签或正文" aria-label="搜索标题、标签或正文" autocomplete="off" autofocus><button aria-label="关闭搜索">{icon('close')}</button></form>
 <div class="results" aria-live="polite"></div>
</dialog>
</body></html>""")


@dataclass
class Post:
    path: Path
    title: str
    date: str
    tags: list
    description: str
    body: object

    @property
    def url(self):
        return url_for(self.path)


def load_post(file):
    doc = BeautifulSoup(file.read_text("utf-8"), "html.parser")
    tags = [(a.text.strip().lstrip("#"), a["href"]) for a in doc.select('.post-metas a[href^="/tags/"]')]
    # The original export used two URL casings for the same HTTP tag.
    tags = [("http", "/tags/http/") if url == "/tags/HTTP/" else (name, url) for name, url in tags]
    body = doc.select_one(".markdown-body")
    for image in body.find_all("img"):
        if image.get("srcset") == "/img/loading.gif":
            del image["srcset"]
        image.attrs.pop("lazyload", None)
        image["loading"] = "lazy"
        if image["src"].startswith("/img/") and not image.has_attr("width"):
            with Image.open(ROOT / unquote(image["src"]).lstrip("/")) as source:
                image["width"], image["height"] = source.size
    return Post(file.relative_to(ROOT), doc.select_one("#seo-header").get_text(strip=True),
                doc.select_one("time")["datetime"], tags,
                doc.select_one('meta[name="description"]')["content"], body)


def rows(posts):
    return "".join(f"""<a class="story" href="{p.url}">
      <span>{escape(p.title)}</span><time datetime="{p.date[:10]}">{p.date[:10]}</time>
    </a>""" for p in posts)


def byline(p):
    return "".join(f'<a href="{href}">#{escape(name)}</a>' for name, href in p.tags)


def write_post(p, prev, following):
    headings = p.body.select("h1[id],h2[id],h3[id]")
    toc = "".join(f'<a class="{h.name}" href="#{quote(h["id"])}">{escape(h.get_text(strip=True))}</a>' for h in headings)
    aside = f'<aside><details open><summary>本文目录</summary>{toc}</details></aside>' if toc else ""
    adjacent = ""
    for label, other in [("上一篇", prev), ("下一篇", following)]:
        if other:
            adjacent += f'<a href="{other.url}"><small>{label}</small>{escape(other.title)}</a>'
    page(p.path, p.title, f"""
<div class="wrap reading">
 <article>
  <a class="back" href="/archives/">全部文章</a>
  <h1 id="seo-header">{escape(p.title)}</h1>
  <div class="post-metas"><time datetime="{p.date}">{p.date[:10]}</time>{byline(p)}</div>
  {p.body}
  <p class="license">作者 <a href="/about/">张三疯</a>　本文采用 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> 许可协议。</p>
  <div class="adjacent">{adjacent}</div>
  <section id="comments"><h2>评论</h2><div class="giscus"></div></section>
 </article>
 {aside}
</div>""", desc=p.description, article=True)


def home(posts):
    topology = (ROOT / "_tools/topology.svg").read_text(encoding="utf-8")
    exhibits = [
        ("architecture", "layers", "网关架构"),
        ("runtime", "terminal", "Nginx 与 OpenResty"),
        ("playground", "route", "请求实验场"),
        ("ai", "model", "AI 与 MCP 网关"),
    ]
    links = "".join(f'<a href="/gateway/{slug}.html">{icon(symbol)}{label}</a>'
                    for slug, symbol, label in exhibits)
    page("index.html", "", f"""
<div class="wrap home">
 <header class="intro">
  <div class="identity"><h1>张三疯</h1><span>网关开发工程师</span></div>
  <p>我用 Nginx 和 OpenResty 开发网关，也在这里分享技术实践和排障笔记。</p>
  <a href="{GITHUB}" class="profile">{icon('github')} GitHub</a>
 </header>
 <section id="works" aria-labelledby="atlas-title">
  <div class="feature">
   <div class="copy-block">
    <h2 id="atlas-title">Gateway Atlas</h2>
    <p>我把路由、鉴权和限流做成了交互实验。连续发送几次请求，看看三个实例如何轮流响应。</p>
    <div class="demo-actions">
     <a href="/gateway/">进入实验室 {icon('right')}</a>
     <button type="button" id="send-request" hidden>{icon('play')} 模拟请求</button>
    </div>
   </div>
   <figure class="topology">
    {topology}
    <figcaption aria-live="polite" aria-atomic="true">
     <code>GET /orders</code><span class="route-state">轮询负载均衡</span>
    </figcaption>
   </figure>
  </div>
  <nav class="exhibits" aria-label="网关实验">{links}</nav>
 </section>
 <section>
  <div class="section-head"><h2>最近文章</h2><a href="/archives/">全部文章 {icon('right')}</a></div>
  {rows(posts[:5])}
 </section>
 <section class="other">
  <h2>其他作品</h2>
  <a class="project" href="/hyrox/"><strong>乡村 Hyrox</strong><span>一款把乡间跑步和农活结合起来的小游戏。</span></a>
 </section>
</div>
<script src="/gateway/exhibit/playground.js" defer></script>
<script src="{ASSETS}preview.js" defer></script>""", "首页")


def archives(posts):
    counts = Counter(tag for p in posts for tag in p.tags)
    tags = "".join(f'<a href="{href}">{escape(tag)} <small>{n}</small></a>' for (tag, href), n in counts.most_common())
    for index in ["tags/index.html", "categories/index.html"]:
        page(index, "文章标签", f'<section class="wrap listing"><a class="back" href="/archives/">全部文章</a><h1>文章标签</h1><div class="tags">{tags}</div></section>')

    def listing(path, title, group, page_number=1):
        start = (page_number - 1) * 10
        paged = group[start:start + 10] if page_number > 1 else group
        if not paged:
            raise ValueError(f"Empty archive at {path}")
        links = '<a href="/tags/">浏览标签</a>'
        if path != "archives/index.html":
            links = '<a href="/archives/">全部文章</a>' + links
        content = f'<div class="section-head"><h1>{escape(title)}</h1><div class="filters">{links}</div></div>'
        for year in sorted({p.date[:4] for p in paged}, reverse=True):
            content += f'<h2><a href="/archives/{year}/">{year}</a></h2>'
            content += rows([p for p in paged if p.date.startswith(year)])
        page(path, title, f'<section class="wrap listing">{content}</section>')

    listing("archives/index.html", "技术文章", posts)
    for prefix in {p.date[:4] for p in posts} | {p.date[:7] for p in posts}:
        subset = [p for p in posts if p.date.startswith(prefix)]
        listing(f"archives/{prefix.replace('-', '/')}/index.html", prefix + " 归档", subset)
    for (tag, href) in counts:
        listing(unquote(href).strip("/") + "/index.html", "#" + tag, [p for p in posts if (tag, href) in p.tags])
    for file in ROOT.glob("**/page/*/index.html"):
        relative = file.relative_to(ROOT)
        prefix = "/" + relative.parents[2].as_posix().strip(".")
        group = posts
        if prefix.startswith("/tags/"):
            group = [p for p in posts if any(unquote(url).rstrip("/") == prefix for _, url in p.tags)]
        elif prefix.startswith("/archives/"):
            group = [p for p in posts if p.date.startswith(prefix.split("/")[-1])]
        number = int(relative.parent.name)
        listing(relative.as_posix(), f"文章归档（第 {number} 页）", group, number)


def more_pages():
    page("about/index.html", "关于我", f"""
<section class="wrap about"><h1>关于我</h1>
<p>我是张杰，在这里用「张三疯」这个名字写作。</p>
<p>我做网关中间件开发，主要和 Nginx、OpenResty 打交道。我喜欢顺着一次请求往下追，看看它在哪个进程里醒来，怎么找到上游，又为什么突然变慢。</p>
<p>排查过的问题，我会写成<a href="/archives/">技术文章</a>。有些机制动手试更直观，我把它们放进了 <a href="/gateway/">Gateway Atlas</a>。工作之外，我还做了一个跑步和农活结合的小游戏<a href="/hyrox/">《乡村 Hyrox》</a>。</p>
<div class="contact"><a href="{GITHUB}">{icon('github')} GitHub</a><a href="mailto:{MAIL}">{icon('mail')} {MAIL}</a></div>
</section>""", "关于")
    page("links/index.html", "友情链接", """<section class="wrap about"><h1>友情链接</h1>
    <p><a href="https://hexo.fluid-dev.com/">Fluid Blog</a>　主题博客</p>
    <p><a href="https://hexo.fluid-dev.com/docs/">Fluid Docs</a>　主题使用指南</p>
    <p><a href="https://github.com/fluid-dev/hexo-theme-fluid">Fluid Repo</a>　主题 GitHub 仓库</p></section>""", "")
    page("404.html", "页面未找到", '<section class="wrap about"><h1>404</h1><p>这个地址没有对应的页面。</p><p><a href="/">回到首页</a>　<a href="/archives/">查看全部文章</a></p></section>', "")


def build():
    posts = sorted((load_post(f) for f in sorted(ROOT.glob("20*/*/*/*/index.html"))),
                   key=lambda p: p.date, reverse=True)
    home(posts)
    archives(posts)
    more_pages()
    index = []
    for i, post in enumerate(posts):
        write_post(post, posts[i+1] if i+1 < len(posts) else None, posts[i-1] if i else None)
        index.append({"title": post.title, "url": post.url, "tags": [t for t, _ in post.tags],
                      "text": " ".join(post.body.stripped_strings)})
    write("assets/ink/search.json", json.dumps(index, ensure_ascii=False, separators=(",", ":")))
    print(f"Built {len(posts)} articles, indexes and personal pages.")


if __name__ == "__main__":
    build()
