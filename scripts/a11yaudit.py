"""prototype-audit · layer 27 — ACCESSIBILITY (adapted from addyosmani/agent-skills · accessibility-engineering, MIT; engine: axe-core, MPL-2.0).

Can EVERY person on the team use every screen: someone with weaker eyesight, someone on a phone in the sun, someone who
uses the keyboard, a screen reader? The check is WCAG 2.2 level AA, the standard the skill uses, run by axe-core (the same
engine Chrome Lighthouse uses), plus two checks axe cannot see in a prototype like SYSTAAG:

  27a WCAG 2.2 AA  — axe-core on EVERY route (the sidebar/shell once, then #main on each route). FAIL on any critical, serious or
                     moderate violation; minor ones are listed. Typical: text too pale for its background (contrast), a button or
                     icon with no name, a form field with no label, a select with no name.
  27b keyboard doors — every element that does something on click (onclick on a div/span/td/tr/card) must also be reachable with Tab
                     and work with Enter: a real <button>/<a>, or role + tabindex. A door that only a mouse can open is a FAIL.
  27c language     — <html lang> must say Portuguese (pt-BR), so a screen reader reads "R$ 1.234,56" in Portuguese.
  27d zoom         — the page must not block zoom (meta viewport user-scalable=no / maximum-scale<2). FAIL if it does.

Reported grouped by rule: what is wrong in plain words, how many elements, on which screens, one example to fix first.
usage: python3 a11yaudit.py --html F [--routes routes.json] [--out a11y.json]
"""
import argparse,asyncio,functools,http.server,json,os,socketserver,sys,threading
from playwright.async_api import async_playwright

HERE=os.path.dirname(os.path.abspath(__file__));AXE=os.path.join(HERE,'..','references','vendor','axe.min.js')
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes',default='');ap.add_argument('--port',type=int,default=0);ap.add_argument('--out',default='audit_out/a11y.json')
a=ap.parse_args();HTML=os.path.abspath(a.html);D=os.path.dirname(HTML);F=os.path.basename(HTML)
os.makedirs(os.path.dirname(os.path.abspath(a.out)),exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D));a.port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
TAGS=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']
RUN=r"""async(ctx)=>{const r=await axe.run(ctx==='doc'?document:{include:[['#main']]},{runOnly:{type:'tag',values:%s},resultTypes:['violations']});
 return r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,url:v.helpUrl,n:v.nodes.length,ex:v.nodes.slice(0,2).map(x=>({t:(x.target||[]).join(' ').slice(0,90),h:(x.html||'').slice(0,140),f:(x.failureSummary||'').split('\n').slice(1,2).join(' ').slice(0,140)}))}))}""" % json.dumps(TAGS)
MOUSE=r"""()=>{const m=document.getElementById('main')||document.body;const NATIVE=/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION|DETAILS)$/;const out=[];
 m.querySelectorAll('[onclick]').forEach(e=>{if(NATIVE.test(e.tagName))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
  const ti=e.getAttribute('tabindex');const role=e.getAttribute('role');if(ti!==null&&+ti>=0&&role)return;
  if(e.closest('a,button'))return;out.push(e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+' "'+(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,40)+'"')});return out}"""
async def main():
    agg={};mouse={};doc={}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1400,'height':900});pg=await ctx.new_page()
        async def rt(r):
            if r.request.url.startswith(f'http://127.0.0.1:{a.port}'):await r.continue_()
            else:await r.abort()
        await pg.route('**/*',rt)
        async def boot(pg):
            await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000)
            for _ in range(600):
                try:
                    if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT"):break
                except Exception:pass
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(1500);await pg.add_script_tag(content=open(AXE,encoding='utf-8').read())
        frozen=[]
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000)
        for _ in range(600):
            try:
                if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT"):break
            except Exception:pass
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(1500)
        await pg.add_script_tag(content=open(AXE,encoding='utf-8').read())
        doc['lang']=await pg.evaluate("document.documentElement.lang||''")
        doc['viewport']=await pg.evaluate("(document.querySelector('meta[name=viewport]')||{}).content||''")
        routes=json.load(open(a.routes)) if a.routes and os.path.exists(a.routes) else await pg.evaluate("Object.keys(SCREENS).filter(Boolean)")
        def fold(r,vs):
            for v in vs:
                g=agg.setdefault(v['id'],{'impact':v['impact'],'help':v['help'],'url':v['url'],'n':0,'routes':[],'ex':v['ex']});g['n']+=v['n'];g['routes'].append(r)
        try:fold('(shell)',await asyncio.wait_for(pg.evaluate(RUN,'doc'),90))
        except Exception as e:print('    shell run failed',str(e)[:100])
        for i,r in enumerate(routes):
            try:
                await asyncio.wait_for(pg.evaluate(f"location.hash='#/{r}'"),25);await pg.wait_for_timeout(250)
                if not await asyncio.wait_for(pg.evaluate("typeof axe!=='undefined'"),25):await pg.add_script_tag(content=open(AXE,encoding='utf-8').read())
                fold(r,await asyncio.wait_for(pg.evaluate(RUN,'main'),90))
                mm=await asyncio.wait_for(pg.evaluate(MOUSE),25)
                if mm:mouse[r]=mm
            except asyncio.TimeoutError:
                frozen.append(r);print(f'    #/{r} froze — reopening (not audited: say so)',flush=True)
                try:await pg.close()
                except Exception:pass
                pg=await ctx.new_page();await pg.route('**/*',rt);await boot(pg)
            except Exception as e:agg.setdefault('audit-error',{'impact':'serious','help':'axe could not run on this screen','url':'','n':0,'routes':[],'ex':[]});agg['audit-error']['n']+=1;agg['audit-error']['routes'].append(r)
            if i%40==0:print(f'    {i}/{len(routes)} routes',flush=True)
        await b.close()
    doc['frozen']=frozen
    return agg,mouse,doc,routes
agg,mouse,doc,routes=asyncio.run(main())
ORDER={'critical':0,'serious':1,'moderate':2,'minor':3}
fails=[];rows=sorted(agg.items(),key=lambda x:(ORDER.get(x[1]['impact'],9),-x[1]['n']))
print(f"  27a WCAG 2.2 AA on {len(routes)} routes + the shell: {len(agg)} rule(s) broken")
for k,g in rows:
    rs=sorted(set(g['routes']));print(f"      [{g['impact']}] {k}: {g['help']} — {g['n']} element(s) on {len(rs)} screen(s) e.g. {', '.join(rs[:4])}")
    for e in g['ex'][:1]:print(f"           first: {e['t']}  {e['h'][:100]}")
    if g['impact'] in('critical','serious','moderate'):fails.append(f"27a {k} ({g['impact']}): {g['n']} elements on {len(rs)} screens")
nm=sum(len(v) for v in mouse.values())
print(f"  27b keyboard doors: {nm} clickable element(s) on {len(mouse)} screen(s) that only a mouse can open")
for r,v in list(mouse.items())[:6]:print(f"      #/{r}: {len(v)} · e.g. {v[0]}")
if nm:fails.append(f'27b {nm} mouse-only doors on {len(mouse)} screens')
lang=doc.get('lang','');print(f"  27c language: <html lang=\"{lang}\">")
if not lang.lower().startswith('pt'):fails.append(f'27c <html lang="{lang}"> — must be pt-BR')
vp=doc.get('viewport','');import re
blk='user-scalable=no' in vp.replace(' ','').lower() or any(float(x)<2 for x in re.findall(r'maximum-scale\s*=\s*([\d.]+)',vp))
print(f"  27d zoom: viewport \"{vp}\" → {'BLOCKED' if blk else 'allowed'}")
if blk:fails.append('27d the page blocks pinch-zoom')
fz=doc.get('frozen',[])
if fz:print(f"  NOT AUDITED (screen froze >25 s): {', '.join('#/'+x for x in fz)}");fails.append(f'27 {len(fz)} screen(s) could not be audited because they froze: {fz}')
json.dump({'rules':agg,'mouse_only':mouse,'doc':doc,'routes':len(routes)},open(a.out,'w'),indent=1,ensure_ascii=False)
print(f"[{'PASS' if not fails else 'FAIL'}] 27 accessibility: {len(fails)} finding(s) · {sum(g['n'] for g in agg.values())} WCAG element violations · {nm} mouse-only doors · {len(routes)} routes")
sys.exit(0 if not fails else 1)
