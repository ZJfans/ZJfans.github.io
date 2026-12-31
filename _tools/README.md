# 张三疯的个人网站

GitHub Pages 使用仓库根目录下的静态文件。页面、样式和脚本都不依赖前端打包工具。站内搜索使用 `assets/ink/search.json`，请求演示只运行本地示例，不连接网关。

## 预览和构建

在仓库根目录执行以下命令。构建脚本要求 Python 3.10 或更高版本。

```sh
python3 -m venv ../zjfans-venv
source ../zjfans-venv/bin/activate
python -m pip install beautifulsoup4 Pillow
python _tools/build.py
python _tools/check_links.py
python -m http.server 4173 --bind 127.0.0.1
```

在浏览器访问 `http://127.0.0.1:4173/`。使用右上角的半圆图标切换风格。首页也支持 `/?style=crystal`、`/?style=midnight`、`/?style=ink`。手动选择保存在当前浏览器中。首次访问按系统配色显示透光或深空。

## 更新内容

- 首页、项目页、导航、文章外壳和关于页由 `build.py` 生成。公共样式在 `assets/ink/site.css`，主题选择在 `style.js`，站内搜索和文章交互在 `site.js`。
- 文章保存在 `年/月/日/短名/index.html`。以同目录的已有文章为模板，更新描述、`#seo-header`、`.post-metas` 中的时间与标签，以及 `.markdown-body` 正文。给各级标题加上唯一的 id。脚本会重新生成前后篇、目录、归档、标签、搜索索引、RSS 和站点地图。
- 标签地址 `/tags/ai-gateway/` 会把文章加入 AI 网关开发笔记。项目演示的路径、报文和响应在 `assets/ink/demo.js`。请使用虚构示例，避免加入实际服务凭据、内部地址和运行日志。
- Gateway Atlas 和乡村 Hyrox 独立保存在 `gateway/` 和 `hyrox/`，构建脚本不会改写这些作品。
- 发布前重新构建并检查链接，再检查 Git 差异。站点依赖根路径，直接用文件协议打开 HTML 会影响静态资源和搜索加载。
