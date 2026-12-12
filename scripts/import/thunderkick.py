"""
Import Thunderkick slots from the official website (thunderkick.com/games):
name, RTP, reels, paylines, volatility, max exposure, description features,
official demo launcher and the game's share image.
Usage: python3 -I scripts/import/thunderkick.py <cache_dir> <out_json>
"""
import json, re, sys, os, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import fetcher, features, text

cache, out = sys.argv[1], sys.argv[2]
get = fetcher(cache)
listing = get('https://www.thunderkick.com/games/', 'games.html')
urls = sorted(set(re.findall(r'href="(https://www\.thunderkick\.com/games/[a-z0-9-]+/)"', listing)))
VOL = {'low': 'low', 'low-medium': 'low', 'medium': 'medium', 'medium-high': 'high', 'high': 'high', 'very high': 'very-high', 'extreme': 'very-high'}
# Release dates published in the client-area roadmap (others are not stated on the game pages).
ROADMAP = {'beware-of-bear': '2026-12-02', 'chicken-arena': '2026-12-09', 'crush-the-crown': '2027-01-15', 'dirty-deeds': '2027-01-29'}
games = []
for u in urls:
    slug = u.rstrip('/').split('/')[-1]
    s = get(u, f'g-{slug}.html')
    if not s or 'game-details' not in s:
        continue
    det = {text(k).lower(): text(v) for k, v in re.findall(r'game-details__title">(.*?)</span>\s*<span class="game-details__value">(.*?)</span>', s, re.S)}
    m = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
    name = text(m.group(1)) if m else slug.replace('-', ' ').title()
    dm = re.search(r'<div class="game-description">(.*?)</div>', s, re.S)
    desc = text(dm.group(1)) if dm else ''
    pm = re.search(r"data-play-game='(\{.*?\})'", s)
    demo = None
    if pm:
        try:
            demo = json.loads(html.unescape(pm.group(1))).get('d')
        except Exception:
            demo = None
    og = re.search(r'<meta property="og:image" content="([^"]+)"', s)
    g = {'slug': slug, 'name': name, 'url': u, 'features': features(desc)}
    try:
        g['rtp'] = float(det.get('rtp', '').replace('%', '').replace(',', '.').strip())
    except ValueError:
        pass
    vol = det.get('volatility', '').lower()
    if vol in VOL:
        g['volatility'] = VOL[vol]
        g['volatilityNote'] = det['volatility']
    raw = det.get('max exposure', '')
    dm = re.match(r'^\s*(\d+),(\d{1,2})\s*x?\s*$', raw, re.I)  # decimal comma, e.g. "8708,9" = 8,708.9x
    if dm:
        g['maxWin'] = float(f"{dm.group(1)}.{dm.group(2)}")
    else:
        mx = re.sub(r'[^\d]', '', raw)
        if mx:
            g['maxWin'] = int(mx)
    if det.get('reels', '').isdigit():
        g['reels'] = int(det['reels'])
        gm = re.search(r'(\d)\s*[×x]\s*(\d)', desc)
        if gm and int(gm.group(1)) == g['reels']:
            g['rows'] = int(gm.group(2))
    pl = re.sub(r'[^\d]', '', det.get('paylines', '') or det.get('pay lines', ''))
    if pl:
        g['winLines'] = {'type': 'lines', 'count': int(pl)}
    if slug in ROADMAP:
        g['releaseDate'] = ROADMAP[slug]
    if demo:
        g['demo'] = demo
    if og:
        g['thumb'] = og.group(1)
    games.append(g)
json.dump(games, open(out, 'w'), indent=1, ensure_ascii=False)
print(f'{len(urls)} URLs, {len(games)} slots written to {out}')
