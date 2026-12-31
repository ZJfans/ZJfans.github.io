"""Run with Python 3.10+, beautifulsoup4 and Pillow. Article HTML is the source of truth."""
import json
from collections import Counter
from copy import deepcopy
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
INTRO = "张三疯的个人网站。用 Nginx 和 OpenResty 开发 AI 网关，分享模型代理、MCP 工具、Agent 会话与网络排障实践。"
ASSETS = "/assets/ink/"
ICONS = {
    "palette": '<circle cx="12" cy="12" r="9"/><path fill="currentColor" stroke="none" d="M12 3a9 9 0 0 0 0 18Z"/>',
    "check": '<path d="m5 12 5 5L20 6"/>',
    "menu": '<path d="M3 6h18M3 12h18M3 18h18"/>',
    "external": '<path d="M5 19 19 5M6 5h13v13"/>',
    "bot": '<path d="M12 3v4M9 3h3M2 12v4M22 12v4"/><rect x="5" y="7" width="14" height="13" rx="3"/><path d="M9.5 12v2m5-2v2"/>',
    "tool": '<path d="m3 12 7-7a4 4 0 0 1 6 5.5L10 17M6 15l7-7a4 4 0 0 1 5.7 5.7L14 18.5l3 3M10 17l-1 1a2.2 2.2 0 1 1-3-3"/>',
    "model-box": '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
    "feed": '<circle cx="5" cy="19" r="1.5"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/>',

    "search": '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
    "close": '<path d="M5 5l14 14M5 19 19 5"/>',
    "right": '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    "play": '<path d="M6.5 4.5 19 12 6.5 19.5Z"/>',
    "layers": '<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    "terminal": '<rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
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
    items = [("首页", "/"), ("AI 网关", "/ai-gateway/"), ("作品", "/#works"), ("文章", "/archives/"), ("关于", "/about/")]
    nav = ""
    for label, href in items:
        current = ' aria-current="page"' if label == section else ""
        nav += f'<a href="{href}"{current}>{label}</a>'
    title = escape(title + " | 张三疯" if title else "张三疯 | AI 网关与技术笔记 · ZJfans")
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
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="{canonical}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:type" content="{'article' if article else 'website'}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{HOST}{ASSETS}crystal.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="张三疯的技术笔记">
<link rel="icon" href="{ASSETS}mark.svg">
{styles}
<script src="{ASSETS}style.js?v=4"></script>
<link rel="stylesheet" href="{ASSETS}site.css?v=4">
<script defer src="{ASSETS}site.js?v=4"></script>
</head>
<body id="top">
<a class="skip" href="#main">跳到正文</a>
<header class="site-head">
 <div class="wrap bar">
  <a class="brand" href="/" aria-label="ZJfans 首页">ZJfans</a>
  <nav id="navigation" aria-label="主导航">{nav}</nav>
  <div class="tools">
   <button id="search" aria-label="搜索文章和项目" title="搜索文章 ( / 或 ⌘K )">{icon('search')}</button>
   <a class="social" href="{GITHUB}" aria-label="张三疯的 GitHub">{icon('github')}</a>
   <div class="style-menu">
    <button id="theme" aria-label="切换网站风格" title="切换网站风格" aria-expanded="false" aria-controls="styles">{icon('palette')}</button>
    <div id="styles" role="group" aria-label="网站风格" hidden>
     <button value="crystal"><i></i>透光{icon('check')}</button>
     <button value="midnight"><i></i>深空{icon('check')}</button>
     <button value="ink"><i></i>青山{icon('check')}</button>
    </div>
   </div>
   <button id="nav-toggle" aria-label="展开导航" aria-controls="navigation" aria-expanded="false">{icon('menu')}{icon('close')}</button>
  </div>
 </div>
</header>
<main id="main">{body}</main>
<footer class="wrap bottom"><span>© 张三疯 <b>·</b> ZJfans</span><a href="/feed.xml" aria-label="RSS 订阅">{icon('feed')} RSS</a><a href="{GITHUB}">GitHub</a><a href="mailto:{MAIL}">邮件</a><a href="#top" aria-label="返回顶部">{icon('up')}</a></footer>
<dialog id="finder" aria-label="搜索文章和项目">
 <form method="dialog">{icon('search')}<input type="search" placeholder="搜索项目、文章或标签" aria-label="搜索项目、文章或标签" autocomplete="off" autofocus><button aria-label="关闭搜索">{icon('close')}</button></form>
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
{'<a class="back topic" href="/ai-gateway/">AI 网关项目</a>' if ('AI 网关', '/tags/ai-gateway/') in p.tags else ''}
  <h1 id="seo-header">{escape(p.title)}</h1>
  <div class="post-metas"><time datetime="{p.date}">{p.date[:10]}</time>{byline(p)}</div>
  {p.body}
  <p class="license">作者 <a href="/about/">张三疯</a>　本文采用 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> 许可协议。</p>
  <div class="adjacent">{adjacent}</div>
  <section id="comments"><h2>评论</h2><div class="giscus"></div></section>
 </article>
 {aside}
</div>""", desc=p.description, article=True)


def demo(detailed=False):
    routes = [
        ("llm", "model-box", "LLM 模型"),
        ("mcp", "tool", "MCP 工具"),
        ("agent", "bot", "Agent 会话")
    ]
    buttons = "".join(f'<button type="button" data-route="{key}" aria-pressed="{str(i == 0).lower()}">{icon(symbol)}{label}</button>'
                      for i,(key,symbol,label) in enumerate(routes))
    if detailed:
        extra = """
  <details class="trace" open>
   <summary>查看请求和响应示例</summary>
   <div class="messages">
    <section><h3>客户端请求</h3><pre id="incoming"></pre></section>
    <section><h3>网关响应</h3><pre id="outgoing">发送请求后，响应会显示在这里。</pre></section>
   </div>
   <p>报文已简化，省略鉴权信息。所有数据均为示例。</p>
  </details>"""
        choice = '<label class="choice">模拟场景<select id="condition"></select></label>'
    else:
        extra = f'<a class="more" href="/ai-gateway/?route=llm#demo">查看报文与异常场景 {icon("right")}</a>'
        choice = ""
    return f"""
<section id="demo" class="lab wrap" aria-labelledby="demo-title">
 <div class="lab-heading"><h2 id="demo-title">{'请求实验室' if detailed else '模拟一次请求'}</h2>
 <p>{'切换场景，观察成功和异常响应。' if detailed else '选择路径，查看处理结果。'}仅在浏览器内运行。</p></div>
 <div class="simulator" data-mode="llm">
  <div class="routes" role="group" aria-label="选择请求路径">{buttons}</div>
  <div class="flow">
    <div class="step"><i>{icon('terminal')}</i><h3>客户端</h3><p data-copy="from">请求对话模型</p></div>
    <div class="wire"></div>
    <div class="step core"><i>{icon('layers')}</i><h3>AI 网关</h3><p data-copy="via">检查授权，选择上游</p></div>
    <div class="wire"></div>
    <div class="step"><i>{icon('model-box')}{icon('tool')}{icon('bot')}</i><h3 data-copy="target">模型服务</h3><p data-copy="to">逐段返回回答</p></div>
  </div>
{choice}
  <div class="request"><code data-copy="path">POST /v1/chat/completions</code><button class="pill primary" id="send" type="button">{icon('play')}发送请求</button></div>
  <div class="response" aria-live="polite" aria-atomic="true"><p data-copy="note">应用只需指定模型名。连续发两次请求，比较上游的选择。</p></div>
{extra}
  <noscript>请启用 JavaScript 体验模拟请求。<a href="/ai-gateway/">阅读网关设计</a></noscript>
 </div>
</section>
<script src="{ASSETS}demo.js?v=4" defer></script>"""


def home(posts):
    page("index.html", "", f"""
<div class="home">
 <section class="hero">
  <div class="wrap hero-body">
   <div class="intro">
    <p class="hello">你好，我是<a href="/about/">张三疯</a><span class="greet-end">。</span></p>
    <h1><span>我在做 </span><strong>AI 网关</strong><span>。</span></h1>
    <p class="summary">用 Nginx 和 OpenResty，<br class="break">让大模型、MCP 工具和 Agent 共用一个入口。</p>
    <div class="actions">
     <a class="pill primary" href="/ai-gateway/">了解 AI 网关{icon('right')}</a>
     <a class="pill secondary" href="#demo">{icon('play')}体验演示</a>
    </div>
   </div>
   <div class="art" aria-hidden="true"></div>
  </div>
 </section>
 <div class="lab-bg">{demo()}</div>
 <section id="works" class="wrap projects">
  <div class="section-head"><h2>其他作品</h2></div>
  <div class="pair">
   <a class="work atlas" href="/gateway/">
    <h3>Gateway Atlas {icon('external')}</h3>
    <p>动手试试路由、<br>鉴权和限流。</p>
   </a>
   <a class="work run" href="/hyrox/">
    <h3>乡村 Hyrox {icon('external')}</h3>
    <p>跑一段乡路，<br>干一场农活。</p>
   </a>
  </div>
 </section>
 <section class="wrap journal">
  <div class="section-head"><h2>最近文章</h2><a href="/archives/">全部文章 {icon('right')}</a></div>
  {rows(posts[:5])}
 </section>
</div>""", "首页")


def gateway(posts):
    notes = [p for p in posts if ("AI 网关", "/tags/ai-gateway/") in p.tags]
    examples = [
        ("model-box", "LLM 模型", "应用只认一个模型名", "客服应用向 team-chat 提问。网关先核对调用权限，再从可用的模型服务中选一个，逐段把回答送回。即便状态码是 200，也要检查流有没有正常结束。", "POST /v1/chat/completions"),
        ("tool", "MCP 工具", "给查单接口加一层授权", "我把已有的订单接口映射成 MCP 工具。调用方只能列出有权使用的工具。真正查单时，网关还会再查一次权限，校验订单号，再把请求交给订单服务。", "POST /mcp/orders"),
        ("bot", "Agent 会话", "断线重连，尽量回到原实例", "用户追问上一条消息时，在绑定仍有效、原实例仍可用的条件下，网关会把同一调用方的会话送回原实例。对话历史由 Agent 服务保存。", "GET /support/sse"),
    ]
    design = "".join(f'<section class="scenario"><div>{icon(symbol)}<b>{category}</b></div><div><h3>{title}</h3><p>{story}</p><code>{path}</code></div></section>'
                     for symbol,category,title,story,path in examples)
    page("ai-gateway/index.html", "AI 网关", f"""
<div class="project-detail">
 <header class="wrap overview">
  <p class="status">开发中</p>
  <h1>AI 网关</h1>
  <p>模型要生成回答，工具要查询订单，Agent 要保持会话。<br>我用 Nginx 和 OpenResty 给这三类请求做了一个统一入口。</p>
  <nav class="actions" aria-label="项目导航"><a class="pill primary" href="#demo">{icon('play')}模拟请求</a><a class="pill secondary" href="#design">设计思路 {icon('right')}</a></nav>
 </header>
 <div class="lab-bg">{demo(detailed=True)}</div>
 <article class="wrap cases" id="design">
  <h2>一张订单，三条请求路径</h2>
  <p>假设你问客服“我的包裹到哪了？”客服应用决定何时查单、何时调用模型。网关负责把每一次请求送到有权访问的服务，三条路径可以独立使用。</p>
  {design}
  <h2>我怎么排查一次调用</h2>
  <p>先用请求 ID 找到处理节点和配置版本，再看这次请求通过了哪些检查、选中了哪个上游。模型回答缺了半句，我会核对流的结束标记。客服忘了上一轮对话，我会先看重连后是否换了实例。</p>
  <p>项目还在开发和回归验证中。上面的路径和返回值都是示例。想继续试试限流或故障切换，可以去 <a href="/gateway/playground.html">Gateway Atlas 请求实验场</a>。</p>
 </article>
 <section class="wrap journal"><div class="section-head"><h2>开发笔记</h2><a href="/tags/ai-gateway/">专题文章 {icon('right')}</a></div>{rows(notes[:4])}</section>
</div>""", "AI 网关", "我的 AI 网关项目，基于 Nginx 与 OpenResty。模拟模型路由、MCP 工具授权和 Agent 会话重连。")


def feeds(posts):
    from datetime import datetime, timedelta, timezone
    from email.utils import format_datetime
    from xml.etree import ElementTree as ET

    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    for name, value in [("title", "张三疯的技术笔记"), ("link", HOST + "/"),
                        ("description", INTRO), ("language", "zh-CN")]:
        ET.SubElement(channel, name).text = value
    for p in posts:
        item = ET.SubElement(channel, "item")
        date = datetime.fromisoformat(p.date)
        if not date.tzinfo:
            date = date.replace(tzinfo=timezone(timedelta(hours=8)))
        for key, val in [("title", p.title), ("description", p.description),
                         ("link", HOST + p.url), ("guid", HOST + p.url),
                         ("pubDate", format_datetime(date))]:
            ET.SubElement(item, key).text = val
    write("feed.xml", ET.tostring(rss, encoding="unicode", xml_declaration=True))
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for path in ["/", "/about/", "/ai-gateway/", "/gateway/", "/hyrox/", "/archives/", "/tags/",
                 *[p.url for p in posts], *sorted({url for p in posts for _, url in p.tags})]:
        ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = HOST + path
    write("sitemap.xml", ET.tostring(sitemap, encoding="unicode", xml_declaration=True))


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
            subset_date = prefix.removeprefix("/archives/").replace("/", "-")
            group = [p for p in posts if p.date.startswith(subset_date)]
        number = int(relative.parent.name)
        listing(relative.as_posix(), f"文章归档（第 {number} 页）", group, number)


def more_pages():
    page("about/index.html", "关于我", f"""
<section class="wrap about">
<header class="portrait"><h1>关于我</h1><p>张杰 · 网关开发工程师</p></header>
<p>你好，我是张杰。写技术笔记时，我用「张三疯」这个名字。</p>
<p>我做网关中间件开发，主要和 Nginx、OpenResty 打交道。我喜欢顺着一次请求往下追，看看它在哪个进程里醒来，怎么找到上游，又为什么突然变慢。</p>
<p>最近我在做 <a href="/ai-gateway/">AI 网关</a>。过去排查 HTTP 请求，我常从状态码入手。换成模型的流式回答，收到 200 之后，问题可能才刚开始。比如，客户端只收到了半句回答，这次调用该算成功吗？网关还有机会换一个上游吗？我在<a href="/2027/01/01/stream-retry/">这篇笔记</a>里拆解了重试的时机。</p>
<p>排查过的问题，我会写成<a href="/archives/">技术文章</a>。有些机制动手试更直观，我把它们放进了 <a href="/gateway/">Gateway Atlas</a>。工作之外，我还做了一个跑步和农活结合的小游戏<a href="/hyrox/">《乡村 Hyrox》</a>。</p>
<div class="contact"><a href="{GITHUB}">{icon('github')} GitHub</a><a href="mailto:{MAIL}">{icon('mail')} {MAIL}</a></div>
</section>""", "关于")
    page("links/index.html", "友情链接", """<section class="wrap about"><h1>友情链接</h1>
    <p><a href="https://hexo.fluid-dev.com/">Fluid Blog</a>　主题博客</p>
    <p><a href="https://hexo.fluid-dev.com/docs/">Fluid Docs</a>　主题使用指南</p>
    <p><a href="https://github.com/fluid-dev/hexo-theme-fluid">Fluid Repo</a>　主题 GitHub 仓库</p></section>""", "")
    page("404.html", "页面未找到", '<section class="wrap about"><h1>404</h1><p>这个地址没有对应的页面。</p><p><a href="/">回到首页</a>　<a href="/archives/">查看全部文章</a></p></section>', "")


def search_text(body):
    # Inline markup (especially syntax highlighting) must not break a search phrase.
    content = deepcopy(body)
    for gutter in content.select("td.gutter"):
        gutter.decompose()
    for block in content.select("p, div, li, h1, h2, h3, h4, h5, h6, td, pre, blockquote, br"):
        block.insert_after(" ")
    return " ".join(content.get_text().split())


def build():
    posts = sorted((load_post(f) for f in sorted(ROOT.glob("20*/*/*/*/index.html"))),
                   key=lambda p: p.date, reverse=True)
    home(posts)
    gateway(posts)
    feeds(posts)
    archives(posts)
    more_pages()
    index = []
    for i, post in enumerate(posts):
        write_post(post, posts[i+1] if i+1 < len(posts) else None, posts[i-1] if i else None)
        index.append({"title": post.title, "url": post.url, "tags": [t for t, _ in post.tags],
                      "text": search_text(post.body)})
    index[:0] = [
        {"title": "AI 网关 · 项目与请求演示", "url": "/ai-gateway/",
         "tags": ["LLM", "MCP", "Agent"], "text": "模型路由、工具授权和会话亲和，在浏览器中模拟请求。"},
        {"title": "Gateway Atlas · 网关实验场", "url": "/gateway/",
         "tags": ["Nginx", "OpenResty"], "text": "网关架构、请求实验、负载均衡与分布式基础设施。"},
        {"title": "乡村 Hyrox", "url": "/hyrox/",
         "tags": ["作品", "小游戏"], "text": "跑步、乡间农活与力量训练。"},
    ]
    write("assets/ink/search.json", json.dumps(index, ensure_ascii=False, separators=(",", ":")))
    print(f"Built {len(posts)} articles, indexes and personal pages.")


if __name__ == "__main__":
    build()
