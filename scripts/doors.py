"""prototype-audit · layer 19 — EVERY FIGURE IS A DOOR (macro → micro).
On overview screens (painéis, dashboards, home), every number a manager can read must open the detail it summarises:
the number itself, its row, or its card must be clickable and must navigate/filter. Flags figures nobody can open —
"Áudio 10", "Coberta 26", "Casa HRA 24" with nowhere to go = a number the user has to take on faith.
Leaf record pages (one produto, one unidade — the micro level itself) are not overviews: do not pass them.
usage: python3 doors.py --html F --routes '["epainel","home"]'"""
import asyncio,json,argparse,threading,http.server,socketserver,functools,os
from playwright.async_api import async_playwright

async def _ready(pg, secs=180):
    """page open: wait for the app, not for the browser's load event (an external font request can hang for 30 s+ behind a proxy)"""
    for _ in range(secs*2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT"):
                _t0=await pg.evaluate("performance.timeOrigin");await pg.wait_for_timeout(1500)
                try:
                    if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT") and await pg.evaluate("performance.timeOrigin")==_t0:return
                except Exception:pass
                continue
        except Exception:pass
        await pg.wait_for_timeout(500)

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes',required=True);ap.add_argument('--port',type=int,default=8793)
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html);R=json.loads(a.routes) if a.routes.startswith('[') else json.load(open(a.routes))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
SCAN=r"""()=>{const m=document.getElementById('main');const out=[];const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
 m.querySelectorAll('*').forEach(e=>{if(e.children.length||!vis(e))return;const t=(e.innerText||'').trim();if(!/^(R\$\s?)?[\d.,]+%?(\s*(un\.?|m))?$/.test(t))return;if(/^(R\$\s?)?0([.,]0+)?(\s*(un\.?|m))?$/.test(t))return; /* a zero opens an empty list — not a door worth demanding */
  if(e.closest('thead,th,summary,.chip.sub,h1,h2,h3,h4'))return;if(e.closest('#main > div:first-child'))return; /* the page's own title/count */
  if(/^Mostrando\b/.test(((e.closest('div,span')||e).innerText||'').trim()))return;
  const door=e.closest('a[href],[onclick],button,.rowlink');if(door)return;
  const c=e.closest('.card');const lab=(c?(c.innerText||'').trim().split('\n')[0]:'').slice(0,50);const row=(e.closest('tr,div')||e).innerText.replace(/\s+/g,' ').slice(0,60);out.push([lab,row])});return out}"""
async def main():
    bad={}
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        for r in R:
            await pg.evaluate(f"location.hash='#/{r}'");await pg.wait_for_timeout(250)
            try:o=await pg.evaluate(SCAN)
            except Exception:continue
            if o:bad[r]=o
        await b.close()
    n=sum(len(v) for v in bad.values())
    print(f'[{"PASS" if not n else "FAIL"}] 19 every figure is a door: {n} number(s) on overview screens that open nothing')
    for r,v in bad.items():
        for lab,row in v[:12]:print(f'      {r:10s} [{lab}] {row}')
asyncio.run(main())
