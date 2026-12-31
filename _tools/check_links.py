"""Offline GitHub Pages link audit. Run python _tools/check_links.py."""
import argparse
from collections import Counter, defaultdict, deque
from pathlib import Path
import posixpath
import re
from unicodedata import normalize
from urllib.parse import quote, unquote, urljoin, urlsplit

from bs4 import BeautifulSoup

ORIGIN = "https://zjfans.github.io/"
ROOT = Path(__file__).resolve().parents[1]
CSS_ASSET = re.compile(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"]+))\s*\)|@import\s+["']([^"']+)["']""", re.I)

def srcset_urls(value):
    # Candidate URLs may contain commas, notably data:image/...;base64,...
    while value:
        value = value.lstrip(" \n\r\t\f,")
        if not value:
            return
        url = value.split(None, 1)[0]
        value = value[len(url):]
        yield url.rstrip(",")
        if not url.endswith(","):
            value = value.partition(",")[2]


def css_urls(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for match in CSS_ASSET.finditer(css):
        value = next(s for s in match.groups() if s is not None).strip()
        if not value.startswith("#"):  # Referenced from the consuming DOM, not the CSS path.
            yield value


def html_urls(doc):
    for tag in doc.find_all(True):
        pos = tag.sourceline
        for attr in ("href", "src", "action", "poster", "formaction", "xlink:href"):
            if tag.name != "base" and tag.has_attr(attr):
                yield pos, tag[attr]
        if tag.name == "object" and tag.has_attr("data"):
            yield pos, tag["data"]
        for attr in ("srcset", "imagesrcset"):
            if tag.has_attr(attr):
                for item in srcset_urls(tag[attr]):
                    yield pos, item
        if tag.name == "meta" and tag.get("property", tag.get("name")) in (
            "og:image", "og:url", "twitter:image", "og:video", "og:audio"
        ):
            yield pos, tag.get("content", "")
        if tag.name == "style" or tag.has_attr("style"):
            for url in css_urls(tag.get("style", tag.get_text())):
                yield pos, url


def nfc(s):
    return normalize("NFC", s)


def audit(root, dynamic):
    # A manifest keeps filename case significant even on a case-insensitive Mac.
    files = {nfc(f.relative_to(root).as_posix()): f for f in root.rglob("*")
             if f.is_file() and not any(part.startswith((".", "_")) for part in f.relative_to(root).parts)}
    pages = sorted(k for k in files if k.endswith((".html", ".htm")))
    if not pages:
        raise SystemExit(f"No HTML pages under {root}")
    queue = deque()
    anchors = {}
    checked_css = set()
    counts = Counter()
    missing = defaultdict(list)
    for path in pages:
        doc = BeautifulSoup(files[path].read_text("utf-8"), "html.parser")
        anchors[path] = {nfc(t["id"]) for t in doc.find_all(id=True)}
        anchors[path].update(nfc(t["name"]) for t in doc.find_all("a", attrs={"name": True}))
        base = ORIGIN + quote(path.removesuffix("index.html"))
        if doc.base and doc.base.has_attr("href"):
            base = urljoin(base, doc.base["href"])
        for line, raw in html_urls(doc):
            queue.append((path, line, base, raw))
    while queue:
        source, line, base, raw = queue.popleft()
        try:
            url = urlsplit(urljoin(base, raw.strip()))
        except ValueError:
            missing["Malformed URL", raw].append(f"{source}:{line}")
            continue
        if url.scheme not in ("http", "https") or url.hostname != "zjfans.github.io":
            counts["external"] += 1
            continue
        path = nfc(unquote(url.path))
        directory = path.endswith("/")
        path = posixpath.normpath("/" + path.lstrip("/")).lstrip("/")
        if directory or (path not in files and path + "/index.html" in files):
            path = posixpath.join(path, "index.html")
        counts["local"] += 1
        if path not in files:
            missing["File", path].append(f"{source}:{line}")
            continue
        if path.endswith(".css") and path not in checked_css:
            checked_css.add(path)
            css = files[path].read_text("utf-8")
            for asset in css_urls(css):
                queue.append((path, "-", ORIGIN + quote(path), asset))
        fragment = nfc(unquote(url.fragment.split(":~:text=")[0]))
        if path in anchors and fragment and fragment.lower() != "top":
            counts["anchors"] += 1
            if fragment not in anchors[path]:
                if fragment in dynamic or f"{path}#{fragment}" in dynamic:
                    counts["dynamic"] += 1
                else:
                    missing["Fragment", f"{path}#{fragment}"].append(f"{source}:{line}")
    print(f"{len(pages)} HTML files, {len(checked_css)} referenced stylesheets, "
          f"{counts['local']} local references including {counts['anchors']} anchors. "
          f"Skipped {counts['external']} external/non-HTTP references and {counts['dynamic']} runtime IDs.")
    for (kind, dst), refs in sorted(missing.items()):
        print(f"{kind} missing: {dst} ({len(refs)} references)\n  " + "\n  ".join(refs[:4]))
    print(f"{len(missing)} missing targets, {sum(map(len, missing.values()))} broken references.")
    return int(bool(missing))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--dynamic-id", action="append", default=[],
                        help="Ignore a known JS-only fragment ID or html/path/index.html#id. Repeat as needed.")
    args = parser.parse_args()
    raise SystemExit(audit(args.root, set(args.dynamic_id)))
