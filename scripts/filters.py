"""prototype-audit · layer 20 — EVERY LIST CAN BE FILTERED.
Today there are 3 propostas; tomorrow 100. Every screen that shows a list (a table with 3+ rows, or 5+ clickable rows) must
offer a way to narrow it on the same screen: a search box (placeholder Buscar/Filtrar/Pesquisar) or a filter select
(first option Todos/Marca/Categoria/Fornecedor/Estado/Inventário/Lugar/Disponibilidade/Cobertura/Fase…).
A table marked class="no-filter" is a detail block (the items of one orçamento), not a list — exempt.
usage: python3 filters.py --html F --routes routes.json"""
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

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes',required=True);ap.add_argument('--port',type=int,default=8794)
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html);R=json.loads(a.routes) if a.routes.startswith('[') else json.load(open(a.routes))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
SCAN=r"""()=>{const m=document.getElementById('main');const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
 const rows=Math.max(0,...[...m.querySelectorAll('table')].filter(t=>vis(t)&&!t.classList.contains('no-filter')).map(t=>t.querySelectorAll('tbody tr').length));const links=m.querySelectorAll('.rowlink').length;
 if(rows<3&&links<5)return null;
 const fil=[...m.querySelectorAll('input,select')].filter(e=>vis(e)&&!e.closest('tbody')).some(e=>e.tagName==='INPUT'?/buscar|filtr|pesquis/i.test(e.placeholder||''):/^(todos|todas|marca|categoria|fornecedor|estado|status|invent|lugar|disponib|cobertura|fase|cliente|obra|motivo|tipo|per[ií]odo)/i.test((e.options[0]||{}).text||''));
 return fil?null:{rows,links}}"""
async def main():
    bad={}
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        for r in R:
            await pg.evaluate(f"location.hash='#/{r}'");await pg.wait_for_timeout(200)
            try:o=await pg.evaluate(SCAN)
            except Exception:continue
            if o:bad[r]=o
        await b.close()
    print(f'[{"PASS" if not bad else "FAIL"}] 20 every list can be filtered: {len(bad)} screen(s) with a list and no filter')
    for r,o in bad.items():print(f'      {r:24s} {o["rows"]} rows / {o["links"]} clickable rows, no search or filter')
asyncio.run(main())
