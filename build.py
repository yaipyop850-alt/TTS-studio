"""src/의 네 파일과 vendor/의 부품을 합쳐 index.html과 version.json을 만듭니다. 실행: python3 build.py"""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(path):
    return (ROOT / path).read_text(encoding='utf8')


config = read('src/config.js')
version = re.search(r"version:\s*'([\d.]+)'", config).group(1)
date = re.search(r"date:\s*'([\d-]+)'", config).group(1)
font = base64.b64encode((ROOT / 'vendor/pretendard-1.3.9-subset.woff2').read_bytes()).decode()
lame = read('vendor/lame.min.js')
assert '</script' not in lame.lower()

html = f'''<!doctype html>
<html lang="ko" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>소리 원고 Studio</title>
<script>
{config}</script>
<style>
{read('src/style.css')}</style>
</head>
<body>
{read('src/body.html')}
<script>
{read('src/app.js')}</script>
<!-- 아래는 고칠 일이 없는 외부 부품입니다. 인터넷 주소로 불러오지 않도록 파일 안에 넣었습니다. -->
<!-- MP3 변환기: lamejs 1.2.1 (LGPL-3.0, https://github.com/zhuker/lamejs), npm 배포본 그대로 -->
<script>
{lame}
</script>
<!-- 글꼴: Pretendard 1.3.9 (SIL Open Font License 1.1, https://github.com/orioncactus/pretendard), 자주 쓰는 한글만 추림 -->
<style>
@font-face{{font-family:"Pretendard Variable";font-weight:400 700;font-display:swap;src:url(data:font/woff2;base64,{font}) format("woff2")}}
</style>
</body>
</html>
'''
(ROOT / 'index.html').write_text(html, encoding='utf8')
(ROOT / 'version.json').write_text(json.dumps({'v': version, 'd': date}) + '\n', encoding='utf8')
print(f'v{version} · {date}, {len(html.encode()) // 1024} KB')
