import asyncio,json,os,sys,time,http.server,socketserver,threading,functools
from playwright.async_api import async_playwright
HTML=os.path.abspath(sys.argv[1]);OUT=sys.argv[2]
async def _ready(pg, secs=180):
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
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
socketserver.ThreadingTCPServer.daemon_threads=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.dirname(HTML)));PORT=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
DISCOVER=r"""(()=>{const ks=Object.keys(SCREENS).filter(Boolean);const det={};const subs=new Set();
 ks.forEach(k=>{location.hash='#/'+k;try{render()}catch(e){}
  document.querySelectorAll('#main a[href^="#/"],#main [onclick*="location.hash"]').forEach(a=>{const h=(a.getAttribute('href')||((a.getAttribute('onclick')||'').match(/location\.hash\s*=\s*'#\/([^']+)'/)||[,''])[1]||'').replace(/^#\//,'');if(!h)return;const fam=h.split('/')[0];if(h.includes('/')&&!det[fam])det[fam]=h;if(h.includes('?')&&!det[h.split('?')[0]+'?'])det[h.split('?')[0]+'?']=h});
  /* sub-tabs: controls that only change state and re-render (tabs, pills, filter chips) — every one must be clicked by layer 12 */
  document.querySelectorAll('#main button,#main a,#main [onclick]').forEach(e=>{const oc=e.getAttribute('onclick')||'';if(/renderMain\(\)/.test(oc)&&!/location\.hash/.test(oc))subs.add(k+' · '+(e.innerText||'').trim().slice(0,30))})});
 return {routes:[...ks,...Object.values(det)],subtabs:[...subs]}})()"""
async def discover():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{PORT}/{os.path.basename(HTML)}',wait_until='commit',timeout=180000);await _ready(pg);await pg.evaluate("localStorage.clear()");await pg.reload(wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        r=await pg.evaluate(DISCOVER);await b.close();return r,errs
t=time.time();r,errs=asyncio.run(discover())
json.dump(r['routes'],open(OUT,'w'));print('routes',len(r['routes']),'subtabs',len(r['subtabs']),'errs',errs[:5],'secs',round(time.time()-t))
