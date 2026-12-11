"""prototype-audit · layer 13 — FULL DRIVE library. SYSTAAG full drive — clicks the real buttons on the real screens, answers the real dialogs, and checks every screen that should change.
Each step is a click (the button a person would press), a fill, or an engine call (only where no button exists; flagged)."""
import asyncio,json,sys,threading,http.server,socketserver,functools,re,os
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

PORT=int(os.environ.get('PORT','8830'));FILE=os.environ.get('FILE','merged.html')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',PORT),functools.partial(Q,directory=os.environ.get('DIR','.'))) as s: s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
FIND=r"""(a)=>{const n=t=>(t||'').replace(/\s+/g,' ').trim().toLowerCase();const want=n(a.text);
 const scope=a.scope?document.querySelector(a.scope):document;const els=[...(scope||document).querySelectorAll('button,a,[onclick],label,summary,td,span.chip,div.card')].filter(e=>{const r=e.getBoundingClientRect();const st=getComputedStyle(e);return r.width>0&&r.height>0&&st.visibility!=='hidden'});
 const tx=e=>n(e.innerText||e.textContent);let hits=els.filter(e=>a.exact!==false?tx(e)===want:tx(e).includes(want));
 hits=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)));if(!hits.length)return null;const e=a.first?hits[0]:hits[hits.length-1];e.setAttribute('data-drv','1');return hits.length}"""
class Drive:
    def __init__(s,pg):s.pg=pg;s.log=[];s.errs=[];s.clicks=0;s.engine=0
    async def go(s,route,wait=350):await s.pg.evaluate(f"location.hash='#/{route}'");await s.pg.wait_for_timeout(wait)
    async def click(s,text,exact=True,first=False,scope=None,wait=350):
        """SYSTAAG re-renders often: retry up to 3 times; if the control is gone on a retry after a first attempt reached the DOM, the first click worked."""
        last=None
        for i in range(3):
            try:return await s._click1(text,exact,first,scope,wait)
            except Exception as e:
                last=e
                if i>0 and 'NO BUTTON' in str(e) and getattr(s,'_reached',False):return
                await s.pg.wait_for_timeout(600)
        raise last
    async def _click1(s,text,exact=True,first=False,scope=None,wait=350):
        s._reached=False
        await s.pg.evaluate("document.querySelectorAll('[data-drv]').forEach(e=>e.removeAttribute('data-drv'))")
        n=await s.pg.evaluate(FIND,{'text':text,'exact':exact,'first':first,'scope':scope})
        if not n:raise Exception(f'NO BUTTON "{text}" on #{await s.route()}')
        s._reached=True
        try:await s.pg.click('[data-drv="1"]',timeout=2500)
        except Exception:
            if not await s.pg.evaluate("!!document.querySelector('[data-drv=\"1\"]')"):await s.pg.evaluate(FIND,{'text':text,'exact':exact,'first':first,'scope':scope})
            await s.pg.evaluate("(()=>{const e=document.querySelector('[data-drv=\"1\"]');if(!e)throw new Error('control vanished after re-render');e.click()})()")
        s.clicks+=1;await s.pg.wait_for_timeout(wait)
        t=await s.pg.evaluate("[...document.querySelectorAll('#toasts .tst')].map(e=>(e.classList.contains('err')?'ERR ':'')+e.innerText.replace(/\\s+/g,' ')).slice(-2)")
        s.lasttoast=t
        if any(x.startswith('ERR') for x in t):print('     toast:',t)
    async def clickon(s,sub,wait=350,nth=0):
        n=await s.pg.evaluate("(a)=>{document.querySelectorAll('[data-drv]').forEach(e=>e.removeAttribute('data-drv'));const h=[...document.querySelectorAll('[onclick],a[href]')].filter(e=>(e.getAttribute('onclick')||e.getAttribute('href')||'').includes(a.s)&&e.getBoundingClientRect().width>0);const e=h[a.n<0?h.length+a.n:a.n];if(!e)return 0;e.setAttribute('data-drv','1');return h.length}",{'s':sub,'n':nth})
        if not n:raise Exception(f'NO CONTROL with "{sub}" on {await s.route()}')
        try:await s.pg.click('[data-drv="1"]',timeout=2500)
        except Exception:
            await s.pg.evaluate("(a)=>{if(document.querySelector('[data-drv=\"1\"]'))return;const h=[...document.querySelectorAll('[onclick],a[href]')].filter(e=>(e.getAttribute('onclick')||e.getAttribute('href')||'').includes(a.s)&&e.getBoundingClientRect().width>0);const e=h[a.n<0?h.length+a.n:a.n];if(e)e.setAttribute('data-drv','1')}",{'s':sub,'n':nth})
            await s.pg.evaluate("(()=>{const e=document.querySelector('[data-drv=\"1\"]');if(!e)throw new Error('control vanished after re-render');e.click()})()")
        s.clicks+=1;await s.pg.wait_for_timeout(wait)
        t=await s.pg.evaluate("[...document.querySelectorAll('#toasts .tst')].map(e=>(e.classList.contains('err')?'ERR ':'')+e.innerText.replace(/\\s+/g,' ')).slice(-2)")
        s.lasttoast=t
        if any(x.startswith('ERR') for x in t):print('     toast:',t)
    async def tick(s,sel,wait=250):
        """click a checkbox / selector exactly (counts as a click)"""
        await s.pg.click(sel,timeout=2500);s.clicks+=1;await s.pg.wait_for_timeout(wait)
    async def fillc(s,sel,v,wait=300):
        await s.pg.fill(sel,str(v));await s.pg.dispatch_event(sel,'change');await s.pg.wait_for_timeout(wait)
    async def ans(s,v,wait=350):
        await s.pg.wait_for_selector('#__dlg',timeout=2500)
        if await s.pg.query_selector('#__dlg_in'):await s.pg.fill('#__dlg_in',str(v))
        await s.pg.click('#__dlg_ok');await s.pg.wait_for_timeout(wait)
    async def fill(s,sel,v):await s.pg.fill(sel,str(v))
    async def select(s,sel,v):await s.pg.select_option(sel,str(v))
    async def ff(s,key,v):
        sel=await s.pg.evaluate("(k)=>{const c=[...document.querySelectorAll('.card')].reverse().find(c=>c.querySelector('[id$=\"_'+k+'\"]'));const e=c&&c.querySelector('[id$=\"_'+k+'\"]');return e?'#'+e.id:null}",key)
        if not sel:raise Exception('no form field '+key)
        tag=await s.pg.evaluate(f"document.querySelector('{sel}').tagName")
        if tag=='SELECT':await s.pg.select_option(sel,str(v))
        else:await s.pg.fill(sel,str(v))
    async def js(s,code):s.engine+=1;return await s.pg.evaluate(f"()=>{{{code}}}")
    async def ev(s,expr):return await s.pg.evaluate(f"()=>({expr})")
    async def route(s):return await s.pg.evaluate("location.hash")
    async def text(s):return await s.pg.inner_text('#main')
    async def check(s,name,expr):
        try:v=await s.pg.evaluate(f"()=>({expr})")
        except Exception as e:v='THREW '+str(e).split('\n')[0]
        ok=v is True or (isinstance(v,dict) and v.get('ok') is True)
        det=v if not isinstance(v,bool) else ''
        s.log.append(['CHECK',name,ok,det]);print(('  ✓ ' if ok else '  ✗ ')+name+('' if ok else '  →  '+str(det)[:300]),flush=True);return ok
    async def dump(s,where='both'):
        r=await s.pg.evaluate(r"""()=>{const top=[...document.querySelectorAll('#__dlg,.card[style*="position"],.drawer.open,[data-dealdrawer]')].pop();const f=el=>el?[...el.querySelectorAll('button,a,[onclick],input,select,textarea')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.tagName==='INPUT'||e.tagName==='SELECT'||e.tagName==='TEXTAREA'?`<${e.tagName} id=${e.id} ph=${e.placeholder||''} val=${(e.value||'').slice(0,20)}${e.tagName==='SELECT'?' opts='+[...e.options].map(o=>o.value).slice(0,8).join('|'):''}>`:`[${(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,45)}] ${(e.getAttribute('onclick')||e.getAttribute('href')||'').slice(0,90)}`).filter((x,i,a)=>a.indexOf(x)===i).slice(0,70):[];return {route:location.hash,top:top?f(top):null,main:f(document.getElementById('main')).slice(0,45)}}""")
        print(json.dumps(r,ensure_ascii=False,indent=0)[:6000])
async def pick_bruno(pg):
    """the 'Quem é você?' picker (#qv) covers the page when nobody is logged in: pick Bruno Pozzani by a real click"""
    for _ in range(20):
        if await pg.evaluate("!!document.querySelector('#qv')"):break
        await pg.wait_for_timeout(250)
    if not await pg.evaluate("!!document.querySelector('#qv')"):return
    el=pg.locator('#qv').get_by_text('Bruno Pozzani',exact=False).first
    try:await el.click(timeout=4000)
    except Exception:pass
    await pg.wait_for_timeout(600)
async def run(steps_fn):
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1400,'height':900});pg=await ctx.new_page()
        d=Drive(pg);pg.on('pageerror',lambda e:d.errs.append(str(e)[:300]))
        pg.on('console',lambda m:d.errs.append('console '+m.text[:200]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{PORT}/{FILE}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.clear()");await pg.reload(wait_until="commit",timeout=180000);await _ready(pg);await pg.wait_for_timeout(1400)
        await pick_bruno(pg)
        try:await steps_fn(d)
        except Exception as e:print('!! STOPPED:',str(e)[:500]);d.log.append(['STOP',str(e)[:500],False,''])
        print('JS errors:',d.errs[:8]);print(f'clicks {d.clicks} · engine calls {d.engine}')
        json.dump({'log':d.log,'errs':d.errs,'clicks':d.clicks,'engine':d.engine},open(os.environ.get('OUT','drive-out.json'),'w'),ensure_ascii=False,indent=0)
        await b.close()

# ---- helpers used by the examples ----
LIST=r"""(sel)=>[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.tagName==='INPUT'||e.tagName==='SELECT'||e.tagName==='TEXTAREA'?`<${e.tagName} id=${e.id} ph=${e.placeholder||''} val=${(e.value||'').slice(0,15)} ch=${(e.getAttribute('onchange')||'').slice(0,90)}${e.tagName==='SELECT'?' opts='+[...e.options].map(o=>o.value).slice(0,10).join('|'):''}>`:'['+(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,40)+'] '+(e.getAttribute('onclick')||e.getAttribute('href')||'').slice(0,120)).filter((x,i,a)=>a.indexOf(x)===i).join('\n')"""
async def ls(d,sel='#main button,#main a,#main [onclick],#main input,#main select,#main textarea',n=6000):
    print((await d.pg.evaluate(LIST,sel))[:n])
async def taag_until_proposta(d):
    await d.go('pipeline');await d.click('Nova oportunidade');await d.click('Cliente novo do zero')
    await d.fill('#wz_nome','Rafael e Lúcia Drummond');await d.fill('#wz_cod','RLD');await d.select('#wz_fr','taag');await d.select('#wz_cons','Isabela')
    await d.fill('#wz_arq','Studio Arthur Casas');await d.click('Criar oportunidade')
    await d.click('Montar proposta de Sistema',exact=False)
