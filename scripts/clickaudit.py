"""prototype-audit · layer 12 — EVERY CONTROL DOES SOMETHING (click, don't call).
Also compiles every inline handler on the page AND in every dialog a click opens: a handler that does not compile is a button
that silently does nothing (e.g. a JSON list with double quotes inside onclick="…"). Clicks every visible button/link/toggle on every route and flags the ones where nothing happens
(no navigation, no DOM change, no data write, no toast/dialog/print/download) or that throw."""
import asyncio,json,sys,threading,http.server,socketserver,functools,re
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

import argparse,os
ap=argparse.ArgumentParser(description='Clicks every visible button/link/row/menu item on every route; flags controls with no effect, controls that throw, and toast-only fakes.')
ap.add_argument('--html',required=True);ap.add_argument('--routes',help='JSON list of routes (default: every SCREENS key + one detail per family found by links)');ap.add_argument('--out',default='click_out.json');ap.add_argument('--port',type=int,default=8870);ap.add_argument('--slice',default='0/1',help='i/n — run slice i of n (run n in parallel for big prototypes)')
A_=ap.parse_args();FILE=os.path.basename(A_.html);DIR=os.path.dirname(os.path.abspath(A_.html));OUT=A_.out;PORT=A_.port;SI,SN=map(int,A_.slice.split('/'))
ROUTES=json.load(open(A_.routes)) if A_.routes else None
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',PORT),functools.partial(Q,directory=DIR)) as s: s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
COMPILE=r"""()=>{const bad=[];document.querySelectorAll('*').forEach(e=>{for(const at of e.attributes){if(!/^on/.test(at.name))continue;try{new Function('event',at.value)}catch(err){bad.push(((e.innerText||e.value||e.title||e.tagName)+'').trim().slice(0,40)+' · '+at.name+' · '+err.message.slice(0,60))}}});return [...new Set(bad)]}"""
INSTR=r"""()=>{if(window.__dc)return;window.__dc={mut:0,writes:0,open:0,print:0,dl:0,scroll:0};const _siv=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){__dc.scroll++;return _siv.apply(this,arguments)};window.addEventListener('scroll',()=>{__dc.scroll++},true);new MutationObserver(m=>{__dc.mut+=m.length}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});__dc.ren=0;const _rm=window.renderMain,_rn=window.render;window.renderMain=function(){__dc.ren++;return _rm.apply(this,arguments)};window.render=function(){__dc.ren++;return _rn.apply(this,arguments)};
 const _s=window.save;if(typeof _s==='function')window.save=function(){__dc.writes++;return _s.apply(this,arguments)};window.open=function(){__dc.open++;return null};window.print=function(){__dc.print++};
 const _ac=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download')||/^blob:|^data:/.test(this.href||''))__dc.dl++;return _ac.apply(this,arguments)};const _ic=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file')__dc.dl++;return _ic.apply(this,arguments)};const _r=location.reload.bind(location);window.__noReload=true;try{location.reload=function(){__dc.open++}}catch(e){}
 window.reset=function(){__dc.writes++}}"""
LIST=r"""(route)=>{const norm=s=>(s||'').replace(/'[^']*'/g,"'_'").replace(/\d+/g,'0').slice(0,160);const seen={};const out=[];
 const els=[...document.querySelectorAll('#main button,#main a,#main [onclick],#main [data-bs-toggle],#main summary,#main [role=button],#main tr.rowlink,#subnav a,#topbar button,header button')];
 els.push(...document.querySelectorAll('#main .dropdown-menu a'));els.forEach((e,i)=>{const r=e.getBoundingClientRect();const inMenu=!!e.closest('.dropdown-menu');if(!inMenu&&(r.width<2||r.height<2))return;if(!inMenu&&getComputedStyle(e).visibility==='hidden')return;if(e.closest('[disabled]')||e.disabled)return;
  if(e.tagName==='A'&&e.closest('button'))return;const txt=(e.innerText||e.title||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,50);
  const sig=norm(e.getAttribute('onclick')||e.getAttribute('href')||e.getAttribute('data-bs-toggle')||'')+'|'+txt.replace(/\d+/g,'0');seen[sig]=(seen[sig]||0)+1;if(seen[sig]>2)return;
  const key=sig+'#'+seen[sig];e.setAttribute('data-dck',key);out.push({i,key,txt,tag:e.tagName,oc:(e.getAttribute('onclick')||'').slice(0,140),href:e.getAttribute('href')||'',bs:e.getAttribute('data-bs-toggle')||''})});return out.slice(0,70)}"""
async def main():
    res=[];errs=[];seen_bad=set()
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.on('dialog',lambda dlg:asyncio.ensure_future(dlg.dismiss()))
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{PORT}/{FILE}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300);await pg.evaluate(INSTR)
        routes=ROUTES or await pg.evaluate("""(()=>{const ks=Object.keys(SCREENS).filter(Boolean);const det=new Set();ks.forEach(k=>{location.hash='#/'+k;try{render()}catch(e){}document.querySelectorAll('#main a[href^="#/"]').forEach(a=>{const h=a.getAttribute('href').slice(2);if(h.includes('/')&&![...det].some(d=>d.split('/')[0]===h.split('/')[0]))det.add(h)})});return [...ks,...det]})()""")
        routes=routes[SI::SN]
        async def reopen():
            # after a hang the renderer may be gone for good: drop the page and open a fresh one
            nonlocal pg
            try:await asyncio.wait_for(pg.close(),10)
            except Exception:pass
            pg=await b.new_page(viewport={'width':1400,'height':900})
            pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            pg.on('dialog',lambda dlg:asyncio.ensure_future(dlg.dismiss()))
            await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.abort())
            await pg.goto(f'http://127.0.0.1:{PORT}/{FILE}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300);await pg.evaluate(INSTR)
        for route in routes:
            print('route',route,flush=True)
            try:
                await asyncio.wait_for(pg.evaluate(f"location.hash='#/{route}'"),20);await pg.wait_for_timeout(120);await asyncio.wait_for(pg.evaluate("render()"),20)
            except Exception as e:
                errs.append('route hang '+route+' '+str(e)[:80]);await reopen();continue
            try:ctrls=await pg.evaluate(LIST,route)
            except Exception as e:ctrls=[]
            for b_ in await pg.evaluate(COMPILE):
                if b_ not in seen_bad:seen_bad.add(b_);res.append({'route':route,'i':-1,'key':'','txt':b_,'tag':'HANDLER','oc':'','href':'','bs':'','effect':False,'toastonly':False,'toast':'','threw':['handler does not compile: '+b_]})
            async def one(route,c):
                await pg.evaluate(f"location.hash='#/{route}'");await pg.evaluate("document.querySelectorAll('.card[style*=\"position\"],#__dlg').forEach(x=>x.remove());render()");await pg.wait_for_timeout(40)
                await pg.evaluate(LIST,route)
                el=await pg.evaluate_handle("(k)=>[...document.querySelectorAll('[data-dck]')].find(e=>e.getAttribute('data-dck')===k)||null",c['key'])
                el=el.as_element()
                if not el:return
                if not await pg.evaluate("!!window.__dc"):await pg.evaluate(INSTR)
                before=await pg.evaluate("({sc:__dc.scroll,ren:__dc.ren,h:location.hash,m:__dc.mut,w:__dc.writes,o:__dc.open,p:__dc.print,d:__dc.dl,t:document.querySelectorAll('#toasts .tst').length,sel:getSelection().toString()})")
                e0=len(errs)
                await pg.evaluate("()=>{__dc.mut=0}")
                # a row's handler often checks event.target (TD / chevron): click like a user would, on the first cell
                # SVG controls (Início charts) have no .click(): use a real mouse click on them (tool limit, not a site bug)
                if await el.evaluate("e=>typeof (e.tagName==='TR'?(e.querySelector('.chev')||e.querySelector('td')||e):e).click!=='function'"):
                    try:await el.click(timeout=3000,force=True)
                    except Exception as ex:errs.append('click '+str(ex)[:100])
                else:
                    try:await el.evaluate("e=>{const t=e.tagName==='TR'?(e.querySelector('.chev')||e.querySelector('td')||e):e;t.click()}")
                    except Exception as ex:errs.append('click '+str(ex)[:100])
                await pg.wait_for_timeout(90)
                if not await pg.evaluate("!!window.__dc"):
                    await pg.wait_for_timeout(800);await pg.evaluate(INSTR);return
                after=await pg.evaluate("({sc:__dc.scroll,ren:__dc.ren,h:location.hash,m:__dc.mut,w:__dc.writes,o:__dc.open,p:__dc.print,d:__dc.dl,t:document.querySelectorAll('#toasts .tst').length,dlg:!!document.querySelector('#__dlg,.card[style*=\"position\"]'),errtoast:[...document.querySelectorAll('#toasts .tst.err')].map(x=>x.innerText).slice(-1)[0]||''})")
                selfnav=bool(re.search(r"location\.hash\s*=\s*'#/"+re.escape(route)+"'",c['oc'])) or c['href']=='#/'+route
                # a link to the screen we are already on (legacy routes redirect to their live screen) is not a dead control
                tgt=re.search(r"location\.hash\s*=\s*'(#/[^']*)'",c['oc'] or '');selfnav=selfnav or (tgt and tgt.group(1)==before['h']) or (c['href'] and c['href']==before['h'])
                toastonly=(after['t']>before['t']) and not after['errtoast'] and after['h']==before['h'] and after['w']==before['w'] and after['ren']==before['ren'] and not after['dlg'] and after['o']==before['o'] and after['p']==before['p'] and after['d']==before['d']
                if re.fullmatch(r'\s*event\.stopPropagation\(\)\s*;?\s*',c['oc'] or '') or c['href'].startswith('http'):return
                effect=selfnav or after['sc']!=before['sc'] or after['ren']!=before['ren'] or after['h']!=before['h'] or after['m']>0 or after['w']!=before['w'] or after['o']!=before['o'] or after['p']!=before['p'] or after['d']!=before['d'] or after['t']!=before['t'] or after['dlg']
                threw=errs[e0:]
                if after.get('errtoast') and re.search(r'[Ss]elecione|[Mm]arque|[Ee]scolha',after['errtoast']):
                    # the control needs a selection first: select the first row and click it again, so whatever it opens gets tested too
                    await pg.evaluate(f"location.hash='#/{route}'");await pg.evaluate("render()");await pg.wait_for_timeout(40);await pg.evaluate(LIST,route)
                    await pg.evaluate("(()=>{const c=[...document.querySelectorAll('#main input[type=checkbox]')].find(x=>!x.checked&&x.getBoundingClientRect().width>0&&!x.closest('thead'));if(c)c.click()})()");await pg.wait_for_timeout(80)
                    await pg.evaluate(LIST,route);el2=await pg.evaluate_handle("(k)=>[...document.querySelectorAll('[data-dck]')].find(e=>e.getAttribute('data-dck')===k)||null",c['key'])
                    el2=el2.as_element()
                    if el2:
                        try:
                            if await el2.evaluate("e=>typeof e.click!=='function'"):await el2.click(timeout=3000,force=True)
                            else:await el2.evaluate("e=>e.click()")
                        except Exception as ex:errs.append('click '+str(ex)[:100])
                        await pg.wait_for_timeout(120)
                for b_ in await pg.evaluate(COMPILE):
                    if b_ not in seen_bad:seen_bad.add(b_);res.append({'route':route,'i':-1,'key':'','txt':b_,'tag':'HANDLER (in what this click opened)','oc':c['oc'],'href':'','bs':'','effect':False,'toastonly':False,'toast':'','threw':['handler does not compile: '+b_]})
                await pg.evaluate("document.querySelectorAll('.card[style*=\\'position: fixed\\'],.card[style*=\\'position:fixed\\']').forEach(x=>x.remove())")
                if not effect or threw or (toastonly and not c['oc'].startswith('run(')):
                    res.append({'route':route,**c,'effect':effect,'toastonly':toastonly,'toast':(await pg.evaluate("[...document.querySelectorAll('#toasts .tst')].map(x=>x.innerText).slice(-1)[0]||''"))[:120] if toastonly else '','threw':threw[:1]})
            for c in ctrls:
              try:
                await asyncio.wait_for(one(route,c),90)
              except asyncio.TimeoutError:
                res.append({'route':route,**c,'effect':False,'toastonly':False,'toast':'','threw':['HANG: the page stopped answering within 90 s after this click']});await reopen()
              except Exception as ex:
                errs.append('ctrl '+str(ex)[:100])
                try:await reopen()
                except Exception:pass
        await b.close()
    json.dump(res,open(OUT,'w'),ensure_ascii=False,indent=0)
    print(('[PASS]' if not res else '[FAIL]'),'12 every control does something:',len(res),'dead / throwing / toast-only controls')
    for x in res[:40]:print('     ',x['route'],'·',repr(x['txt'][:40]),'·',('THREW '+x['threw'][0][:80]) if x['threw'] else ('toast-only: '+x.get('toast','')[:60]) if x.get('toastonly') else 'no effect','·',(x['oc'] or x['href'] or x['bs'])[:70])
asyncio.run(main())
