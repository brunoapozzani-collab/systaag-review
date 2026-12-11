"""prototype-audit · layer 21 — THE BUSINESS'S QUESTIONS GET ANSWERED.
Layers 1–20 ask "does what was built work and agree with itself?". This one asks "can a manager answer the questions the
business actually asks, by opening a screen?" — e.g. where is serial X now and where was it before, which purchase brought it,
what was bought and has not arrived, how much did we spend this year. A missing capability (no product history, no purchase
history) fails HERE even when every other layer is green.
spec: [{"q":"…", "route_js":"'dbhistorico/'+…" | "route":"areceber", "setup":"js (optional)", "expect":"js → true when the screen answers it"}]
usage: python3 questions.py --html F --spec questions.json"""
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

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--spec',required=True);ap.add_argument('--port',type=int,default=8795)
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html);Q=json.load(open(a.spec))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(H,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
async def main():
    res=[]
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        for q in Q:
            try:
                if q.get('setup'):await pg.evaluate(q['setup'])
                route=q.get('route') or await pg.evaluate(q['route_js'])
                await pg.evaluate(f"location.hash='#/{route}'");await pg.wait_for_timeout(350)
                ok=bool(await pg.evaluate(q['expect']))
            except Exception as e:ok=False;route=q.get('route','?');q['err']=str(e)[:120]
            res.append((ok,q['q'],route,q.get('err','')))
        await b.close()
    bad=[r for r in res if not r[0]]
    print(f'[{"PASS" if not bad else "FAIL"}] 21 the business\'s questions get answered: {len(res)-len(bad)}/{len(res)}')
    for ok,qq,route,err in res:print(f'      {"✓" if ok else "✗"} {qq}  →  #/{route}{"  ("+err+")" if err else ""}')
asyncio.run(main())
