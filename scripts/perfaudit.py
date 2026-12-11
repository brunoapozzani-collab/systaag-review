"""prototype-audit · layer 26 — SPEED (adapted from addyosmani/agent-skills · performance-optimization, MIT).

The rule, from that skill: MEASURE → IDENTIFY → FIX → VERIFY → GUARD. Never "make it faster" by guessing.
This script is the MEASURE + IDENTIFY + VERIFY + GUARD part, so the fix is aimed at the real bottleneck and proven by numbers.

What it measures, on desktop AND on a phone (390 px, CPU slowed 4×), in a fresh browser with all outside network blocked:
  26a weight       — bytes the page downloads before it works (HTML + every local script/style), the 10 heaviest files.   info
  26b first open   — seconds from opening the link to the app being usable (S.db ready and #main drawn) + the largest paint (LCP).
                     Good ≤ 2,5 s · needs work ≤ 4 s · FAIL > 4 s  (Core Web Vitals LCP thresholds).
  26c every screen — for EVERY route: ms from the click (hash change) until the screen is drawn. Good ≤ 200 ms · needs work ≤ 500 ms ·
                     FAIL > 500 ms (Core Web Vitals INP thresholds). Prints the 10 slowest = where to fix first.
  26d frozen page  — long tasks (> 50 ms) during boot and navigation: the longest ones and their total. info
  26e storage      — how full localStorage is after boot. FAIL above 80 % of the 5 MB a browser gives one site (past 100 % saving silently fails).
  26f screen size  — DOM elements on each screen. FAIL above 15.000 on one screen (that is when scrolling and typing start to lag). info under it.
  GUARD            — with --baseline (default audit_out/perf_baseline.json): FAIL when any measure got more than 25 % AND 100 ms slower than the
                     last accepted run. --accept writes the current run as the new baseline (do it only after a fix is verified).

Numbers depend on the machine: compare runs on the SAME machine. The phone run is a simulation (CPU 4× slower), not a real phone.
usage: python3 perfaudit.py --html F [--routes routes.json] [--baseline file] [--accept] [--out perf.json] [--no-phone]
"""
import argparse,asyncio,functools,http.server,json,os,socketserver,sys,threading,time
from playwright.async_api import async_playwright

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes',default='');ap.add_argument('--port',type=int,default=0)
ap.add_argument('--baseline',default='audit_out/perf_baseline.json');ap.add_argument('--accept',action='store_true');ap.add_argument('--out',default='audit_out/perf.json');ap.add_argument('--no-phone',action='store_true');ap.add_argument('--phone-n',type=int,default=20);ap.add_argument('--reuse-desktop',default='',help='debug aid: reuse the desktop half of an earlier perf.json')
a=ap.parse_args();HTML=os.path.abspath(a.html);D=os.path.dirname(HTML);F=os.path.basename(HTML)
os.makedirs(os.path.dirname(os.path.abspath(a.out)),exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D));a.port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
LCP_GOOD,LCP_BAD=2500,4000;INP_GOOD,INP_BAD=200,500;DOM_BAD=15000;LS_LIMIT=5*1024*1024
OBS=r"""()=>{window.__lt=[];window.__lcp=0;try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})}catch(e){}
 try{new PerformanceObserver(l=>l.getEntries().forEach(e=>{__lcp=Math.max(__lcp,Math.round(e.startTime))})).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}}"""
NAV=r"""async(r)=>{const lt0=__lt.length;const t0=performance.now();const done=new Promise(res=>{addEventListener('hashchange',()=>res(),{once:true});setTimeout(res,30000)});
 location.hash='#/'+r;await done;await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));const ms=Math.round(performance.now()-t0);
 const m=document.getElementById('main');return {ms,dom:m?m.getElementsByTagName('*').length:0,long:__lt.slice(lt0).reduce((s,x)=>s+x[1],0)}}"""
LS=r"""()=>{let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+(localStorage.getItem(k)||'').length)*2}return n}"""
async def run(p,phone,only=None):
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':844} if phone else {'width':1400,'height':900},is_mobile=phone,has_touch=phone)
    pg=await ctx.new_page();sizes={}
    if phone:
        cdp=await ctx.new_cdp_session(pg);await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    async def rt(r):
        if r.request.url.startswith(f'http://127.0.0.1:{a.port}'):await r.continue_()
        else:await r.abort()
    await pg.route('**/*',rt)
    def onresp(resp):
        u=resp.url
        if u.startswith(f'http://127.0.0.1:{a.port}'):
            fn=u.split(f':{a.port}/',1)[1].split('?')[0] or F;fp=os.path.join(D,fn)
            if os.path.isfile(fp):sizes[fn]=os.path.getsize(fp)
    pg.on('response',onresp)
    await pg.add_init_script(f"({OBS})()")
    t0=time.time();await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);usable=None
    for _ in range(600):
        try:
            if await pg.evaluate("()=>typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT&&document.getElementById('main').children.length>0"):usable=round((time.time()-t0)*1000);break
        except Exception:pass
        await pg.wait_for_timeout(100)
    for _ in range(600):
        try:
            if await pg.evaluate("document.readyState==='complete'"):break
        except Exception:pass
        await pg.wait_for_timeout(100)
    complete=round((time.time()-t0)*1000);await pg.wait_for_timeout(500)
    lcp=await pg.evaluate("window.__lcp||0");boot_lt=await pg.evaluate("window.__lt.slice()")
    ls=await pg.evaluate(LS)
    routes=json.load(open(a.routes)) if a.routes and os.path.exists(a.routes) else await pg.evaluate("Object.keys(SCREENS).filter(Boolean)")
    if only is not None:routes=[r for r in routes if r in only]
    per={}
    for i,r in enumerate(routes):
        try:per[r]=await asyncio.wait_for(pg.evaluate(NAV,r),35 if not phone else 90)
        except Exception as e:
            per[r]={'ms':99999,'dom':0,'long':0,'err':'froze >35 s' if isinstance(e,asyncio.TimeoutError) else str(e)[:80]}
            try:await pg.close()
            except Exception:pass
            pg=await ctx.new_page();await pg.route('**/*',rt);await pg.add_init_script(f"({OBS})()")
            if phone:
                cdp=await ctx.new_cdp_session(pg);await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
            await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000)
            for _ in range(600):
                try:
                    if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db"):break
                except Exception:pass
                await pg.wait_for_timeout(200)
            await pg.wait_for_timeout(800)
        if i%40==0:print(f'    {"phone" if phone else "desktop"} {i}/{len(routes)} routes',flush=True)
    await b.close()
    return {'usable_ms':usable,'complete_ms':complete,'lcp_ms':lcp,'boot_longtasks':sorted(boot_lt,key=lambda x:-x[1])[:10],'boot_longtask_total':sum(x[1] for x in boot_lt),
            'bytes':sum(sizes.values()),'files':sorted(sizes.items(),key=lambda x:-x[1])[:10],'nfiles':len(sizes),'localStorage_bytes':ls,'routes':per}
async def main():
    async with async_playwright() as p:
        res={'desktop':json.load(open(a.reuse_desktop))['desktop']} if a.reuse_desktop else {'desktop':await run(p,False)}
        json.dump(res,open(a.out,'w'),indent=1)
        if not a.no_phone:
            # phone = first open + the PHONE_N slowest desktop screens (a full 4×-CPU pass over every route takes > 1 h; the report says so)
            top=[k for k,v in sorted([x for x in res['desktop']['routes'].items() if x[1]['ms']<30000],key=lambda x:-x[1]['ms'])[:a.phone_n]]
            res['phone']=await run(p,True,set(top))
    return res
R=asyncio.run(main());fails=[];notes=[]
kb=lambda n:f'{n/1024/1024:.1f} MB' if n>1024*1024 else f'{n//1024} KB'
d=R['desktop'];print(f"  26a weight: {kb(d['bytes'])} in {d['nfiles']} files before the app works · heaviest: "+' · '.join(f'{f} {kb(s)}' for f,s in d['files'][:5]))
for dev,r in R.items():
    u=max(r['usable_ms'] or 999999,r['complete_ms'] or 0);grade='good' if u<=LCP_GOOD else 'needs work' if u<=LCP_BAD else 'FAIL'
    print(f"  26b first open ({dev}): first screen drawn {(r['usable_ms'] or 0)/1000:.1f} s · every script loaded (all screens exist) {r['complete_ms']/1000:.1f} s · LCP {r['lcp_ms']/1000:.1f} s → {grade}")
    if u>LCP_BAD:fails.append(f'26b {dev}: the app is complete only after {u/1000:.1f} s (limit 4,0 s)')
    if r['lcp_ms']>LCP_BAD:fails.append(f"26b {dev}: largest paint at {r['lcp_ms']/1000:.1f} s (limit 4,0 s)")
    untimed=[k for k,v in r['routes'].items() if v['ms']>=30000];slow=sorted([x for x in r['routes'].items() if x[1]['ms']<30000],key=lambda x:-x[1]['ms']);bad=[x for x in slow if x[1]['ms']>INP_BAD];mid=[x for x in slow if INP_GOOD<x[1]['ms']<=INP_BAD]
    print(f"  26c every screen ({dev}{' — the '+str(len(r['routes']))+' slowest desktop screens only' if dev=='phone' else ''}): {len(r['routes'])} routes · {len(r['routes'])-len(bad)-len(mid)} good ≤200 ms · {len(mid)} need work · {len(bad)} FAIL >500 ms · slowest:")
    for k,v in slow[:10]:print(f"      #/{k:28s} {v['ms']:>6} ms · {v['dom']:>6} elements · {v['long']} ms frozen{' · '+v['err'] if v.get('err') else ''}")
    for k,v in bad:fails.append(f"26c {dev}: #/{k} takes {v['ms']} ms to draw (limit 500 ms)")
    if untimed:print(f"      could not time (froze > 35 s, or no navigation in 30 s): {', '.join('#/'+x for x in untimed)}");fails+= [f"26c {dev}: #/{k} froze or never navigated — not timed" for k in untimed]
    print(f"  26d frozen page ({dev}): boot froze the page {r['boot_longtask_total']} ms in total · longest {r['boot_longtasks'][:3]}")
    big=[x for x in r['routes'].items() if x[1]['dom']>DOM_BAD]
    for k,v in big:fails.append(f"26f {dev}: #/{k} draws {v['dom']} elements (limit 15.000)")
ls=d['localStorage_bytes'];print(f"  26e storage: localStorage {kb(ls)} of ~5 MB ({100*ls/LS_LIMIT:.0f} %)")
if ls>0.8*LS_LIMIT:fails.append(f'26e localStorage is {100*ls/LS_LIMIT:.0f} % full — past 100 % new saves silently fail')
# GUARD
if os.path.exists(a.baseline):
    B=json.load(open(a.baseline))
    for dev,r in R.items():
        if dev not in B:continue
        for key in('usable_ms',):
            o,n=B[dev].get(key) or 0,r.get(key) or 0
            if o and n>o*1.25 and n-o>100:fails.append(f'GUARD {dev}: first open went from {o} ms to {n} ms')
        for k,v in r['routes'].items():
            o=B[dev]['routes'].get(k,{}).get('ms')
            if o and v['ms']>o*1.25 and v['ms']-o>100:fails.append(f"GUARD {dev}: #/{k} went from {o} ms to {v['ms']} ms")
    print(f'  GUARD: compared with baseline {a.baseline}')
else:print(f'  GUARD: no baseline yet ({a.baseline}) — run with --accept once the numbers are verified, so the next run can catch a slowdown')
if a.accept:json.dump(R,open(a.baseline,'w'),indent=1);print(f'  baseline written: {a.baseline}')
json.dump(R,open(a.out,'w'),indent=1)
for f in fails[:25]:print('      ✗ '+f)
if len(fails)>25:print(f'      … +{len(fails)-25} more in {a.out}')
print(f"[{'PASS' if not fails else 'FAIL'}] 26 speed: {len(fails)} finding(s) · first open {max(d['usable_ms'] or 0,d['complete_ms'] or 0)/1000:.1f} s desktop"+(f" / {max(R['phone']['usable_ms'] or 0,R['phone']['complete_ms'] or 0)/1000:.1f} s phone" if 'phone' in R else '')+f" · {len(d['routes'])} routes timed")
sys.exit(0 if not fails else 1)
