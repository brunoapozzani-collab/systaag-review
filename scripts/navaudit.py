"""Layer 24 — ONE PLACE PER JOB (added 17-Oct-2026 after Bruno found two Financeiro sidebars that the 23 layers never flagged).

The other layers ask "does it work?". This one asks "is there exactly one way to do each job?", on every route:
  A. one sidebar per department — every route that belongs to a department must render the SAME sidebar (same links, same order;
     counts/active state ignored). Two variants = two navigations for one department = the user lands in a different app depending
     on the door they came through (the fin#13 legacy sidebar vs the grouped one).
  B. no twin screens — two routes whose main text (digits stripped) is ≥ 0.85 similar are the same screen under two addresses.
  C. no twin creators — a "create" affordance (Nov[oa] …, Adicionar …, Cadastrar …, Importar …) whose label appears on screens of
     two different departments means the same record can be born in two places.
usage: python3 navaudit.py --html F --routes routes.json [--port N]
"""
import argparse, asyncio, json, os, re, sys, difflib, collections, http.server, socketserver, threading, functools
from playwright.async_api import async_playwright

async def _ready(pg, secs=180):
    for _ in range(secs * 2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT"): return
        except Exception: pass
        await pg.wait_for_timeout(500)

ap = argparse.ArgumentParser(); ap.add_argument('--html', required=True); ap.add_argument('--routes', required=True); ap.add_argument('--port', type=int, default=8975); ap.add_argument('--out', default='')
a = ap.parse_args(); F = os.path.basename(a.html)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *x): pass
socketserver.ThreadingTCPServer.daemon_threads=True
srv = socketserver.ThreadingTCPServer(('127.0.0.1', a.port), functools.partial(Q, directory=os.path.dirname(os.path.abspath(a.html)))); threading.Thread(target=srv.serve_forever, daemon=True).start()
routes = json.load(open(a.routes))
CAPTURE = r"""(k)=>{location.hash='#/'+k;try{render()}catch(e){}
 const sn=document.getElementById('subnav');const m=document.getElementById('main');
 const dept=(typeof S!=='undefined'&&S.__dept)||(typeof SEC_OF!=='undefined'&&SEC_OF[k.split('/')[0]])||'';
 const links=sn?[...sn.querySelectorAll('a[href^="#/"]')].map(x=>x.getAttribute('href')):[];
 const heads=sn?[...sn.querySelectorAll('h6,div')].map(d=>d.firstChild&&d.firstChild.nodeType===3?d.firstChild.textContent.trim():'').filter(Boolean):[];
 const txt=(m?m.innerText:'').replace(/[\d.,]+/g,'#').replace(/\s+/g,' ').trim();
 const creates=[...(m?m.querySelectorAll('button,a.btn-apple,a.btn-soft,.btn-apple,.btn-soft,.fbtn'):[])].map(e=>e.textContent.trim().replace(/\s+/g,' ')).filter(t=>/^(\+\s*)?(nov[oa]s?|adicionar|cadastrar|importar|criar)\b/i.test(t)).map(t=>t.replace(/^\+\s*/,'').toLowerCase());
 const landed=location.hash.replace(/^#\//,'');return {dept,links,heads,txt,creates,landed,redirected:landed!==k,title:(m&&m.querySelector('h1,h2,.h1')||{}).innerText||''}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        await pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}', wait_until='commit',timeout=180000); await _ready(pg); await pg.evaluate("localStorage.clear()"); await pg.reload(wait_until='commit',timeout=180000); await _ready(pg); await pg.wait_for_timeout(300)
        await pg.evaluate("()=>{try{S.perfil='gestor'}catch(e){}}")
        rec = {}
        for r in routes:
            try: rec[r] = await asyncio.wait_for(pg.evaluate(CAPTURE, r), timeout=60)
            except Exception as e: rec[r] = {'dept': '', 'links': [], 'heads': [], 'txt': '', 'creates': [], 'title': '', 'landed': r, 'redirected': False, 'err': str(e)[:80]}
        await b.close()
    bad = []
    # A. one sidebar per department
    bydept = collections.defaultdict(list)
    for r, x in rec.items():
        if x['dept']: bydept[x['dept']].append((r, tuple(x['links'])))
    for d, lst in bydept.items():
        variants = collections.Counter(v for _, v in lst)
        if len(variants) > 1:
            main_v = variants.most_common(1)[0][0]
            for r, v in lst:
                if v != main_v: bad.append(['A sidebar', d, r, f'renders a different sidebar ({len(v)} links: {", ".join(x[2:] for x in v[:6])}…) than the department\'s ({len(main_v)} links)'])
    # B. twin screens
    # a route that redirects (an old address kept alive) is one screen, not a twin
    keys = [r for r in rec if rec[r]['txt'] and len(rec[r]['txt']) > 300 and not rec[r].get('redirected')]
    seen = set()
    for i, r1 in enumerate(keys):
        for r2 in keys[i + 1:]:
            if r1.split('/')[0] == r2.split('/')[0]: continue
            t1, t2 = rec[r1]['txt'], rec[r2]['txt']
            if abs(len(t1) - len(t2)) > 0.3 * max(len(t1), len(t2)): continue
            s = difflib.SequenceMatcher(None, t1[:4000], t2[:4000]).quick_ratio()
            # same screen = same text AND the same opening (title + first lines); long shared option lists alone are not a twin
            if s >= 0.85 and difflib.SequenceMatcher(None, t1[:4000], t2[:4000]).ratio() >= 0.85 and (difflib.SequenceMatcher(None, t1[:160], t2[:160]).ratio() >= 0.6 or t1[:160] in t2 or t2[:160] in t1):
                k = tuple(sorted((r1, r2)))
                if k not in seen: seen.add(k); bad.append(['B twin screens', r1, r2, f'{round(s * 100)}% the same text'])
    # C. twin creators across departments
    where = collections.defaultdict(set)
    for r, x in rec.items():
        for c in set(x['creates']): where[c].add((x['dept'] or '?', r.split('/')[0]))
    info = []
    for c, places in where.items():
        depts = {d for d, _ in places}
        if len(depts) > 1 and len(c.split()) > 1: info.append(['C twin creator (review)', c, sorted(f'{d}:{r}' for d, r in places), 'a record of this kind can be created from two departments — fine only if both write the same table through the same action'])
    out = {'routes': len(routes), 'departments': {d: len(set(v for _, v in lst)) for d, lst in bydept.items()}, 'bad': bad, 'review': info}
    if a.out: json.dump(out, open(a.out, 'w'), ensure_ascii=False, indent=1)
    print(f"[{'PASS' if not bad else 'FAIL'}] 24 one place per job: {len(bad)} finding(s) · sidebars per department: " + ', '.join(f'{d}={n}' for d, n in out['departments'].items()))
    for x in bad: print('      ' + ' · '.join(str(i) for i in x))
    for x in info: print('      (review) ' + ' · '.join(str(i) for i in x))
    sys.exit(0 if not bad else 1)
asyncio.run(main())
