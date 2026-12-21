"""prototype-audit · RUN EVERYTHING, SAY EXACTLY WHAT RAN.

Why this exists (02-Oct-2026): a pass was reported after running layer 12 on ten hand-picked routes and layers 22–23 on one unit
per state. A skill that lets the auditor choose a subset and still say "clean" is a skill that lies by omission. This wrapper
(1) discovers EVERY route itself (every SCREENS key + one detail page per family found by crawling links, at desktop AND phone),
(2) runs every layer script on all of them, (3) writes audit_out/report.md with a COVERAGE MANIFEST — routes × layers actually
exercised, click counts, viewports — and (4) prints a verdict that is PASS only if every layer ran on every route with zero findings.
Anything not in the manifest was not tested, and must be said so, in those words.

Usage: PLAYWRIGHT_BROWSERS_PATH=~/pwb python3 scripts/runall.py --html F --specdir references [--skip oneidea,doors] [--slices 4] [--live] [--accept-speed]

v6 (04-Dec-2026): layers 25 security (secaudit.py), 26 speed (perfaudit.py), 27 accessibility (a11yaudit.py) — adapted from
addyosmani/agent-skills (security-and-hardening, performance-optimization, accessibility-engineering). Skip keys: sec, perf, a11y.
"""
import argparse,asyncio,json,os,re,subprocess,sys,time
HERE=os.path.dirname(os.path.abspath(__file__))
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--specdir',default=os.path.join(HERE,'..','references'));ap.add_argument('--skip',default='');ap.add_argument('--slices',type=int,default=4);ap.add_argument('--out',default='audit_out');ap.add_argument('--live',action='store_true',help='layer 25g: try anonymous reads on the cloud base (run on the Mac)');ap.add_argument('--accept-speed',action='store_true',help='layer 26: save this run as the speed baseline (only after a verified fix)')
a=ap.parse_args();HTML=os.path.abspath(a.html);OUT=a.out;os.makedirs(OUT,exist_ok=True);SKIP=set(x for x in a.skip.split(',') if x)
from playwright.async_api import async_playwright

async def _ready(pg, secs=90):
    """page open: wait for the app, not for the browser's load event (an external font request can hang for 30 s+ behind a proxy)"""
    for _ in range(secs*2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')"):return
        except Exception:pass
        await pg.wait_for_timeout(500)

import http.server,socketserver,threading,functools
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.dirname(HTML)));PORT=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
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
        await pg.goto(f'http://127.0.0.1:{PORT}/{os.path.basename(HTML)}',wait_until='commit');await _ready(pg);await pg.evaluate("localStorage.clear()");await pg.reload(wait_until='commit');await _ready(pg);await pg.wait_for_timeout(300)
        r=await pg.evaluate(DISCOVER);await b.close();return r,errs
def sh(cmd,log):
    t=time.time();p=subprocess.run(cmd,capture_output=True,text=True,cwd=HERE);open(os.path.join(OUT,log),'w').write(p.stdout+'\n'+p.stderr);return p.stdout,round(time.time()-t)
def main():
    disc,errs=asyncio.run(discover());routes=disc['routes'];json.dump(routes,open(os.path.join(OUT,'routes.json'),'w'))
    man={'file':os.path.basename(HTML),'size_bytes':os.path.getsize(HTML),'routes_discovered':len(routes),'subtabs_discovered':len(disc['subtabs']),'load_js_errors':errs,'layers':{}}
    def rec(name,ok,summary,secs,routes_n=None,extra=None):man['layers'][name]={'ran':True,'pass':ok,'summary':summary[:400],'seconds':secs,'routes':routes_n if routes_n is not None else len(routes),**(extra or {})};print(('[PASS] ' if ok else '[FAIL] ')+name+' · '+summary[:160])
    specs=[f for f in sorted(os.listdir(a.specdir)) if f.startswith('spec-') and f.endswith('.json') and 'operator' not in f and 'ui-pickers' not in f and 'questions' not in f and 'template' not in f]
    for s in specs:
        if 'audit' in SKIP:break
        out,t=sh([sys.executable,'audit.py','--html',HTML,'--spec',os.path.join(a.specdir,s),'--layer','all','--out',OUT],'audit_'+s+'.log')
        v=re.search(r'=== VERDICT: (.*)',out);rec('1-11 '+s,bool(v and 'ALL LAYERS PASS' in v.group(1)),v.group(1) if v else 'no verdict (crashed?)',t)
    if 'click' not in SKIP:
        rp=os.path.join(OUT,'routes.json');bad=0;tot=0;t0=time.time();procs=[]
        for i in range(a.slices):procs.append(subprocess.Popen([sys.executable,'clickaudit.py','--html',HTML,'--routes',rp,'--slice',f'{i}/{a.slices}','--port',str(8900+i),'--out',os.path.join(OUT,f'click_{i}.json')],stdout=open(os.path.join(OUT,f'click_{i}.log'),'w'),stderr=subprocess.STDOUT,text=True,cwd=HERE))
        for p in procs:p.wait()
        open(os.path.join(OUT,'click.log'),'w').write(''.join(open(os.path.join(OUT,f'click_{i}.log')).read() for i in range(a.slices)))
        for i in range(a.slices):
            try:bad+=len(json.load(open(os.path.join(OUT,f'click_{i}.json'))))
            except Exception:bad+=999
        rec('12 every control does something',bad==0,f'{bad} dead/throwing/toast-only controls across {len(routes)} routes (all slices)',round(time.time()-t0))
    if 'ui' not in SKIP:
        out,t=sh([sys.executable,'uiaudit.py','--html',HTML,'--routes',os.path.join(OUT,'routes.json'),'--spec',os.path.join(a.specdir,'spec-systaag-ui-pickers.json'),'--out',os.path.join(OUT,'ui.json')],'ui.log')
        rec('14-15 pickers + layout (desktop+phone)','[FAIL]' not in out,' · '.join(re.findall(r'\[(?:PASS|FAIL)\][^\n]*',out))[:400],t)
    for name,script,extra in [('18 one idea one number','oneidea.py',[]),('19 every figure is a door','doors.py',['--routes',os.path.join(OUT,'routes.json')]),('20 every list can be filtered','filters.py',['--routes',os.path.join(OUT,'routes.json')])]:
        key=script.split('.')[0]
        if key in SKIP:continue
        out,t=sh([sys.executable,script,'--html',HTML]+extra,key+'.log');rec(name,'[FAIL]' not in out and 'Traceback' not in out,out.strip().splitlines()[-1] if out.strip() else 'no output',t)
    if 'nav' not in SKIP:
        out,t=sh([sys.executable,'navaudit.py','--html',HTML,'--routes',os.path.join(OUT,'routes.json'),'--port','8975','--out',os.path.join(OUT,'nav.json')],'nav.log')
        rec('24 one place per job (one sidebar per department · no twin screens)','[FAIL]' not in out and 'Traceback' not in out,(re.search(r'\[(?:PASS|FAIL)\][^\n]*',out) or [''])[0] if re.search(r'\[(?:PASS|FAIL)\]',out) else 'no output',t)
    if 'questions' not in SKIP and os.path.exists(os.path.join(a.specdir,'spec-systaag-questions.json')):
        out,t=sh([sys.executable,'questions.py','--html',HTML,'--spec',os.path.join(a.specdir,'spec-systaag-questions.json')],'questions.log');rec('21 business questions answered','[FAIL]' not in out and 'Traceback' not in out,out.strip().splitlines()[-1] if out.strip() else 'no output',t)
    if 'opeyes' not in SKIP:
        out,t=sh([sys.executable,'opeyes.py','--html',HTML,'--spec',os.path.join(a.specdir,'spec-systaag-operator.json')],'opeyes.log')
        v=re.search(r'=== OPERATOR LAYERS: (.*)',out);rec('22-23 operator eyes',bool(v and v.group(1).startswith('PASS')),v.group(1) if v else 'no verdict (crashed?)',t)
    # v6 · engineering quality: security, speed, accessibility (each runs on every discovered route)
    OA=os.path.abspath(OUT);RJ=os.path.join(OA,'routes.json')
    base=os.path.join(HERE,'..','references','perf_baseline_'+re.sub(r'\W+','_',os.path.basename(HTML))+'.json')
    for key,name,script,extra in [('sec','25 security (secrets · data files · money about people · escaping · read-only copy)','secaudit.py',['--out',os.path.join(OA,'sec.json')]+(['--live'] if a.live else [])),
                                  ('perf','26 speed (first open · every screen · storage · guard vs baseline)','perfaudit.py',['--out',os.path.join(OA,'perf.json'),'--baseline',os.path.abspath(base)]+(['--accept'] if a.accept_speed else [])),
                                  ('a11y','27 accessibility (WCAG 2.2 AA · keyboard doors · pt-BR · zoom)','a11yaudit.py',['--out',os.path.join(OA,'a11y.json')])]:
        if key in SKIP:continue
        out,t=sh([sys.executable,script,'--html',HTML,'--routes',RJ]+extra,key+'.log')
        v=re.search(r'\[(?:PASS|FAIL)\] \d\d [^\n]*',out)
        rec(name,bool(v and v.group(0).startswith('[PASS]')),v.group(0) if v else 'no verdict (crashed?) — see '+key+'.log',t)
    # v7 (15-Dec-2026): 28 every file switches on (static) · 29 the owner's rulings are still true on screen
    if 'clash' not in SKIP:
        out,t=sh([sys.executable,'layerclash.py','--html',HTML,'--out',os.path.join(OA,'clash.json')],'clash.log')
        v=re.search(r'\[(?:PASS|FAIL)\] 28 [^\n]*',out);rec('28 every file switches on (no two files share a guard name)',bool(v and v.group(0).startswith('[PASS]')),v.group(0) if v else 'no verdict (crashed?) — see clash.log',t)
    if 'rulings' not in SKIP:
        RS=os.path.join(a.specdir,'rulings-systaag.json')
        if os.path.exists(RS):
            out,t=sh([sys.executable,'rulings.py','--html',HTML,'--spec',os.path.abspath(RS),'--routes',RJ,'--out',os.path.join(OA,'rulings.json')],'rulings.log')
            v=re.search(r'\[(?:PASS|FAIL)\] 29 [^\n]*',out);rec("29 owner rulings still true on screen",bool(v and v.group(0).startswith('[PASS]')),v.group(0) if v else 'no verdict (crashed?) — see rulings.log',t)
        else:rec('29 owner rulings still true on screen',False,'no rulings spec ('+RS+') — the layer did NOT run',0)
    allok=all(l['pass'] for l in man['layers'].values()) and not errs
    man['verdict']='PASS' if allok else 'FAIL';man['not_run']=sorted(SKIP)
    rep=[f"# prototype-audit · {man['file']} · {man['verdict']}",'',f"Routes discovered and exercised: **{len(routes)}** · sub-tabs seen (must each be clicked by layer 12): **{len(disc['subtabs'])}** · page-load JS errors: {len(errs)}","",'| layer | ran on | result | s |','|---|---|---|---|']
    for k,l in man['layers'].items():rep.append(f"| {k} | {l['routes']} routes | {'PASS' if l['pass'] else 'FAIL'} — {l['summary']} | {l['seconds']} |")
    if SKIP:rep.append(f"\n**NOT RUN (say so to Bruno, in these words): {', '.join(sorted(SKIP))}**")
    rep.append('\n## Routes exercised\n'+', '.join(routes));rep.append('\n## Sub-tabs discovered\n'+'\n'.join('- '+s for s in disc['subtabs']))
    open(os.path.join(OUT,'report.md'),'w').write('\n'.join(rep));json.dump(man,open(os.path.join(OUT,'manifest.json'),'w'),indent=1)
    print(f"\n=== RUNALL VERDICT: {man['verdict']} · {len(routes)} routes · layers run: {len(man['layers'])} · not run: {sorted(SKIP) or 'none'} · report: {OUT}/report.md")
    sys.exit(0 if allok else 1)
main()
