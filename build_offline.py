"""Embed the practice app and its assets in one downloadable HTML file."""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
styles = (root / "styles.css").read_text(encoding="utf-8")
hero = b64encode((root / "assets/telescope.webp").read_bytes()).decode("ascii")
styles = styles.replace("assets/telescope.webp", f"data:image/webp;base64,{hero}")
html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-portable="true">')
html = html.replace('<link rel="stylesheet" href="styles.css">', f"<style>\n{styles}</style>")

embedded = []
for path in ("vendor/lucide-icons.js", "exercises.js", "app.js"):
    html = html.replace(f'  <script src="{path}" defer></script>\n', "")
    code = (root / path).read_text(encoding="utf-8")
    embedded.append(f"<script>\n{code}</script>")

license_text = (root / "vendor/LUCIDE-LICENSE.txt").read_text(encoding="utf-8")
inline = "\n".join([f"<!-- Lucide license\n{license_text}\n-->", *embedded])
html = html.replace("</body>", f"{inline}\n</body>")
(root / "focus-island-offline.html").write_text(html, encoding="utf-8")
