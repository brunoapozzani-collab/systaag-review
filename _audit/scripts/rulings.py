"""prototype-audit · layer 29 — THE OWNER'S RULINGS ARE STILL TRUE ON SCREEN.
Layers 1-28 ask "does what was built work, agree with itself, and switch on?". None asks "is something on screen that
Bruno already said he does not want?". A ruling is not a bug to any other layer: the banner he ruled out on 09-Nov was
back on the Pipeline for weeks and every layer said PASS (found by him, 15-Dec-2026).
The spec (references/rulings-<product>.json) is the written memory of his rulings. Each entry:
   {"id","date","ruling","routes":[...],            # the screens it applies to ("*" = every route in --routes)
    "open":"<js>",                                   # optional: JS run after the route opens (e.g. open a ficha)
    "open_each":"<js returning a list of ids>","open_one":"<js using ID>",   # optional: repeat for EVERY record, not a sample
    "must_not_text":"<regex>",                       # visible text that must NOT be on the screen
    "must_not_css":"<selector>",                     # a visible element that must NOT exist
    "must_text":"<regex>"}                           # visible text that MUST be there
Only what a person can SEE counts (hidden nodes are ignored). FAIL lists route, ruling id, date and the text found.
RULE: when Bruno rules something out ("take it off", "we don't need this", "I don't want to confirm"), add the entry
to the spec THE SAME DAY, before fixing the screen — run it once to see it FAIL, fix, run it again to see it PASS.
usage: python3 rulings.py --html F --spec references/rulings-systaag.json [--routes routes.json] [--out r.json]"""
import asyncio,json,argparse,threading,http.server,socketserver,functools,os
from playwright.async_api import async_playwright
async def _ready(pg, secs=90):
    for _ in range(secs*2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')"):return
        except Exception:pass
        await pg.wait_for_timeout(500)
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--spec',required=True);ap.add_argument('--routes',default='');ap.add_argument('--port',type=int,default=8797);ap.add_argument('--out',default='');ap.add_argument('--person',default='Bruno Pozzani')
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html)
SPEC=json.load(open(a.spec,encoding='utf-8'));RULES=SPEC['rulings']
ALL=(json.loads(a.routes) if a.routes.startswith('[') else json.load(open(a.routes))) if a.routes else []
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.TCPServer.allow_reuse_address=True
    with socketserver.TCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
VIS=r"""(arg)=>{const vis=e=>{if(!e||!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity!==0};
 const out={};
 if(arg.css){const els=[...document.querySelectorAll(arg.css)].filter(vis);out.css=els.slice(0,3).map(e=>(e.innerText||e.textContent||'').replace(/\s+/g,' ').trim().slice(0,90))}
 if(arg.not||arg.must){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const seen=new Set();let txt='';
   while(w.nextNode()){const p=w.currentNode.parentElement;if(!p||/^(SCRIPT|STYLE|OPTION|TEMPLATE)$/.test(p.tagName))continue;if(!vis(p))continue;txt+=' '+w.currentNode.nodeValue}
   txt=txt.replace(/\s+/g,' ');
   if(arg.not){const m=new RegExp(arg.not,'i').exec(txt);out.not=m?txt.slice(Math.max(0,m.index-20),m.index+m[0].length+40).trim():null}
   if(arg.must){out.must=new RegExp(arg.must,'i').test(txt)}}
 return out}"""
async def check(pg,r):
    arg={'css':r.get('must_not_css'),'not':r.get('must_not_text'),'must':r.get('must_text')}
    o=await pg.evaluate(VIS,arg);bad=[]
    if o.get('css'):bad.append('element on screen: '+' | '.join(o['css']))
    if o.get('not'):bad.append('text on screen: "'+o['not']+'"')
    if arg['must'] and not o.get('must'):bad.append('required text missing: /'+arg['must']+'/')
    return bad
async def main():
    found=[];ran=0;skipped=[]
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit');await _ready(pg);await pg.wait_for_timeout(1500)
        try:
            el=pg.get_by_text(a.person,exact=True).first
            if await el.is_visible():await el.click();await pg.wait_for_timeout(2000)
        except Exception:pass
        for r in RULES:
            routes=ALL if r.get('routes')==['*'] else r.get('routes',[])
            if not routes:skipped.append(r['id']);continue
            for rt in routes:
                await pg.evaluate(f"location.hash='#/{rt}'");await pg.wait_for_timeout(int(r.get('wait_ms',1200)))
                try:
                    if r.get('open_each'):
                        ids=await pg.evaluate(r['open_each']);
                        for i in ids:
                            await pg.evaluate(r['open_one'].replace('ID',json.dumps(i)));await pg.wait_for_timeout(int(r.get('each_wait_ms',300)));ran+=1
                            for x in await check(pg,r):found.append((rt,r,str(i)+' · '+x))
                        if r.get('close'):await pg.evaluate(r['close'])
                    else:
                        if r.get('open'):await pg.evaluate(r['open']);await pg.wait_for_timeout(int(r.get('wait_ms',1200)))
                        ran+=1
                        for x in await check(pg,r):found.append((rt,r,x))
                        if r.get('close'):await pg.evaluate(r['close'])
                except Exception as e:found.append((rt,r,'could not check: '+str(e)[:160]))
        await b.close()
    ok=not found
    print(f'[{"PASS" if ok else "FAIL"}] 29 owner rulings still true: {len(found)} broken · {len(RULES)} rulings · {ran} screen checks'+(f' · NOT CHECKED (no routes): {", ".join(skipped)}' if skipped else ''))
    for rt,r,x in found[:40]:print(f'      #{rt:14s} [{r["id"]} · {r.get("date","")}] {r["ruling"][:70]} -> {x[:200]}')
    if a.out:json.dump([{'route':rt,'id':r['id'],'what':x} for rt,r,x in found],open(a.out,'w'),ensure_ascii=False,indent=1)
    raise SystemExit(0 if ok else 1)
asyncio.run(main())
