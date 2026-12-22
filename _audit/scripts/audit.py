#!/usr/bin/env python3
"""prototype-audit harness.
Usage: python3 audit.py --html path/to/file.html --spec spec.json [--layer all|routes|stubs|vocab|tree|canon|entities|forms|loops|propagate|shots] [--out audit_out]
Serves the HTML on a local port, blocks every other network request, drives it with Playwright (Chromium headless),
and runs the layers declared in the spec. Exit code 1 if any layer fails.
"""
import argparse,asyncio,http.server,json,os,re,socketserver,sys,threading,time
from playwright.async_api import async_playwright

async def _ready(pg, secs=90):
    """page open: wait for the app, not for the browser's load event (an external font request can hang for 30 s+ behind a proxy)"""
    for _ in range(secs*2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')"):break
        except Exception:pass
        await pg.wait_for_timeout(500)
    # v10 (21/12): late layers (≈60 s) still correct the store (lixeira, demo cleanup). Reading the canon before them
    # gave false contradictions (produtos 2112 vs 2102 on Base › Mapa). Wait until the late layers say they are in.
    # Then wait until the store stops changing: same scripts count and same table sizes for 10 s (max 180 s).
    FP="()=>{try{return document.scripts.length+'|'+(typeof window.__v172!=='undefined')+'|'+Object.keys(S.db).map(k=>Array.isArray(S.db[k])?S.db[k].length+':'+S.db[k].reduce((a,r)=>a+String((r&&r.estado)||'').length,0):'').join(',')}catch(e){return 'x'}}"
    last=None;same=0
    for _ in range(90):
        try:fp=await pg.evaluate(FP)
        except Exception:fp='err'
        same=same+1 if (fp==last and '|true|' in fp) else 0;last=fp
        if same>=5:return
        await pg.wait_for_timeout(2000)


def serve(directory):
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):super().__init__(*a,directory=directory,**k)
        def log_message(s,*a):pass
    socketserver.TCPServer.allow_reuse_address=True
    srv=socketserver.TCPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    return srv,srv.server_address[1]

class Audit:
    def __init__(s,pg,spec,out):s.pg=pg;s.spec=spec;s.out=out;s.results={};s.errs=[]
    async def fresh(s):
        # v10: the kit enters as a person, or "Quem é você?" covers the page and real clicks time out
        rs=s.spec.get('reset','localStorage.clear();location.reload()').replace('localStorage.clear()',"localStorage.clear();localStorage.setItem('systaag_quem',"+json.dumps(os.environ.get('PERSON','bruno.pozzani'))+")")
        await s.pg.evaluate(rs);await s.pg.wait_for_timeout(600);await _ready(s.pg,max(10,s.spec.get('reload_wait_ms',1500)//1000+30));await s.pg.wait_for_timeout(400)
    async def go(s,route,wait=300):
        try:
            await s.pg.evaluate(f"location.hash='#/{route}'");await s.pg.wait_for_timeout(wait)
            return await s.pg.inner_text(s.spec.get('main_selector','#main'),timeout=90000)
        except Exception as e:
            # v10: a screen that freezes is a finding, not a crash of the whole audit
            s.errs.append(f'HANG on #/{route}: {str(e)[:120]}');s.hangs=getattr(s,'hangs',[])+[route]
            try:await s.pg.reload(wait_until='commit',timeout=120000);await _ready(s.pg,120)
            except Exception:pass
            return ''
    async def html(s):return await s.pg.inner_html(s.spec.get('main_selector','#main'))
    def ok(s,layer,passed,evidence):s.results[layer]={'pass':bool(passed),'evidence':evidence};print(f"[{'PASS' if passed else 'FAIL'}] {layer}: {json.dumps(evidence,ensure_ascii=False)[:1500]}")

    async def routes(s):
        await s.fresh();bad=[]
        for r in s.spec['routes']:
            n=len(s.errs);t=await s.go(r,250)
            if len(t.strip())<20:await s.pg.wait_for_timeout(1500);t=await s.pg.inner_text(s.spec.get('main_selector','#main'))  # a renamed route redirects first
            if len(s.errs)>n or len(t.strip())<20:bad.append((r,s.errs[n:] or 'empty screen'))
        s.ok('1 routes',not bad,{'routes':len(s.spec['routes']),'bad':bad})

    async def stubs(s):
        await s.fresh();pats=s.spec.get('stub_patterns',['fake','próxima sessão','em breve']);junk=['undefined','NaN','[object','null']
        found={}
        for r in s.spec['routes']:
            t=await s.go(r,200);h=await s.html()
            f={'prompt':len(re.findall(r'\b(?:prompt|confirm)\(',h)),'stubs':[p for p in pats if p in h],'junk':[j for j in junk if re.search(r'(?<![\w.])'+re.escape(j)+r'(?![\w])',t)]}
            if f['prompt'] or f['stubs'] or f['junk']:found[r]=f
        s.ok('2 stubs',not found,found)

    async def vocab(s):
        await s.fresh();words=s.spec.get('banned_words',[]);found={}
        for r in s.spec['routes']:
            t=await s.go(r,200);f=[w for w in words if re.search(w,t)]
            if f:found[r]=f
        s.ok('3 vocab',not found,found)

    async def tree(s):
        sp=s.spec.get('tree')
        if not sp:return s.ok('4 tree',True,'no tree declared')
        await s.fresh()
        r=await s.pg.evaluate(f"""(()=>{{const bad=[];const nodes={sp['nodes']};const cols={json.dumps(sp['cols'])};nodes.forEach(n=>{{const st=({sp['stats']})(n.id);const kids=({sp['children']})(n.id);if(!kids.length)return;cols.forEach(c=>{{const sum=kids.reduce((a,k)=>a+(({sp['stats']})(k.id)[c]||0),0);if(sum!==(st[c]||0))bad.push([n.nome||n.id,c,st[c],sum])}})}});{sp.get('root_check','')}return {{nodes:nodes.length,bad}}}})()""")
        s.ok('4 tree',not r['bad'],r)

    async def canon(s):
        sp=s.spec['canon'];await s.fresh()
        canon=await s.pg.evaluate(sp['expr']);scopes=await s.pg.evaluate(sp.get('scopes','({})'))
        mism=[]
        for r in s.spec['routes']:
            if r in sp.get('skip_routes',[]):continue
            t=await s.go(r,250);scope=canon;label_scope=None
            for k,v in sp.get('route_scopes',{}).items():
                if r==k:scope=scopes[v];label_scope=v
            for pat,key in sp['labels']:
                if key not in scope:continue
                def _full(m,t=t):
                    # v10: read the WHOLE pt-BR number around the match ("3.687" not "687", "3.721,7" not "721")
                    a,b=m.span(1)
                    while a>0 and (t[a-1].isdigit() or (t[a-1]=='.' and a>1 and t[a-2].isdigit())):a-=1
                    while b<len(t) and (t[b].isdigit() or (t[b] in '.,' and b+1<len(t) and t[b+1].isdigit())):b+=1
                    v=float(t[a:b].replace('.','').replace(',','.'));return int(v) if v==int(v) else round(v,1)
                vals={_full(m) for m in re.finditer(pat,t)}
                okv={scope[key]};okv|={round(x,1) for x in list(okv) if isinstance(x,float)}
                if label_scope is None:
                    for sc in scopes.values():
                        if key in sc:okv.add(sc[key])
                    okv.add(0)
                bad=sorted(v for v in vals if v not in okv)
                if bad:mism.append([r,key,scope[key],bad])
        s.ok('5 canon',not mism,{'canon':canon,'mismatches':mism})

    async def entities(s):
        sp=s.spec.get('entities',[]);await s.fresh();bad=[]
        for e in sp:
            ids=await s.pg.evaluate(e['ids'])
            for scr in e.get('presence',[]):
                if scr.get('setup'):await s.pg.evaluate(scr['setup'])
                t=await s.go(scr['route'],300);miss=[i for i in ids if i not in t]
                if miss:bad.append([e['kind'],'missing on',scr['route'],miss])
            if e.get('agreement'):
                tuples=await s.pg.evaluate(e['agreement']['tuple'])  # {id: [numbers...]} or {id: [internal_id, numbers...]}
                for scr in e['agreement']['screens']:
                    for i,exp in tuples.items():
                        route=scr['route'].replace('{id}',str(exp[0]) if isinstance(exp[0],str) else i)
                        if scr.get('setup'):await s.pg.evaluate(scr['setup'])
                        t=await s.go(route,250);pat=scr['regex'].replace('{id}',re.escape(i))
                        m=re.search(pat,t.replace('\n',scr.get('nl','\n')),re.S)
                        want=exp[1:] if isinstance(exp[0],str) else exp
                        if not m:bad.append([e['kind'],i,scr['route'],'not found']);continue
                        got=[int(x) if x and x!='—' else 0 for x in m.groups()][:len(want)]
                        if got!=list(want):bad.append([e['kind'],i,scr['route'],got,list(want)])
            for chk in e.get('integrity',[]):
                r=await s.pg.evaluate(chk['expr'])
                if r:bad.append([e['kind'],'integrity',chk['name'],r])
        s.ok('6 entities',not bad,bad)

    async def forms(s):
        sp=s.spec.get('forms',[]);await s.fresh();res=[]
        async def fill(vals):
            fid=await s.pg.evaluate("(()=>{const els=[...document.querySelectorAll('.card [id^=f_]')];return els.length?els[els.length-1].id.split('_').slice(0,2).join('_'):null})()")
            if not fid:return None
            for k,v in vals.items():
                sel='#'+fid+'_'+k;el=await s.pg.query_selector(sel)
                if not el:return 'missing:'+k
                tag=await el.evaluate('e=>e.tagName');typ=await el.evaluate('e=>e.type')
                if tag=='SELECT':await s.pg.select_option(sel,str(v))
                elif typ=='checkbox':await el.set_checked(bool(v))
                else:await s.pg.fill(sel,str(v))
            return fid
        for f in sp:
            if f.get('user'):await s.pg.evaluate(f"S.user='{f['user']}'")
            await s.pg.evaluate(f['open']);await s.pg.wait_for_timeout(200)
            r=await fill(f['fields'])
            if r is None or str(r).startswith('missing'):res.append([f['name'],'FORM NOT OPEN',r]);continue
            await s.pg.evaluate("(t)=>{const bs=[...document.querySelectorAll('.card button.btn-apple')].filter(b=>b.textContent.trim()===t);if(bs.length)bs[bs.length-1].click()}",f.get('save','Salvar'));await s.pg.wait_for_timeout(300)
            saved=await s.pg.evaluate(f['assert']);still=await s.pg.evaluate("!!document.querySelector('.card [id^=f_]')")
            expect_open=f.get('expect_refused',False)
            okk=bool(saved) and (still==expect_open)
            if not okk:res.append([f['name'],'saved' if saved else 'ASSERT FAILED','modal still open' if still else 'modal closed'])
            await s.pg.evaluate("document.querySelectorAll('.card [id^=f_]').forEach(e=>e.closest('.card')?.remove())")
            if f.get('user'):await s.pg.evaluate("S.user=S.db.usuarios?.[0]?.login||S.user")
        s.ok('7 forms',not res,{'flows':len(sp),'failed':res})

    async def loops(s):
        sp=s.spec.get('loops',[]);allbad=[]
        for loop in sp:
            await s.fresh();trace=[]
            for st in loop['steps']:
                r=await s.pg.evaluate("(a)=>{let err=null;try{eval(a.js)}catch(e){err=e.message}if(window.save)save();let inv,exp=null;try{inv=eval(a.inv)}catch(e){inv='inv threw: '+e.message}try{exp=a.expect?eval(a.expect):null}catch(e){exp='expect threw: '+e.message}return {err,inv,exp}}",{'js':st['js'],'inv':loop['invariant'],'expect':st.get('expect')})
                wantErr=st.get('expect_error');bad=(r['inv'] is not True) or (wantErr and not (r['err'] and re.search(wantErr,r['err']))) or (not wantErr and r['err']) or (st.get('expect') and r['exp'] is not True)
                trace.append([st['name'],r['err'],r['inv'],r['exp']])
                if bad:allbad.append([loop['name'],st['name'],r])
            print('   loop',loop['name'],'steps',len(trace))
        s.ok('8 loops',not allbad,allbad)

    async def propagate(s):
        sp=s.spec.get('propagate');
        if not sp:return s.ok('9 propagate',True,'not declared')
        await s.fresh();table=[];bad=[]
        async def read():
            out={}
            for rd in sp['reads']:
                t=await s.go(rd['route'],250);m=re.search(rd['regex'],t.replace('\n',rd.get('nl','\n')),re.S);out[rd['name']]=m and list(m.groups())
            return out
        before=await read();table.append(['before',before])
        for mut in sp['mutations']:
            try:await s.pg.evaluate(mut['js'])
            except Exception as e:
                bad.append([mut['name'],'mutation threw',str(e).split('\n')[0][:200]]);table.append([mut['name'],'THREW']);continue
            after=await read();table.append([mut['name'],after])
            for name,exp in mut.get('expect',{}).items():
                if after.get(name)!=exp:bad.append([mut['name'],name,after.get(name),exp])
            unchanged=[n for n in (sp['reads_must_change'] if mut.get('must_change_all') else mut.get('expect_change',[])) if before.get(n)==after.get(n)]
            if unchanged:bad.append([mut['name'],'did not change',unchanged])
            before=after
        s.ok('9 propagate',not bad,{'trace':table,'bad':bad})


    async def capabilities(s):
        """Layer 11 — can the company GROW inside the prototype? Every axis the business can grow along (a new inventário/state,
        a new CNPJ, a new role, a new category, a new payment means…) must be addable FROM THE UI and then appear everywhere.
        Also: no business enumeration that lives in the store may be re-typed as a literal in the code."""
        sp=s.spec.get('capabilities')
        if not sp:return s.ok('11 capabilities',True,'not declared — declare the growth axes (see SKILL.md)')
        bad=[];done=[]
        async def ev(expr):
            try:return await s.pg.evaluate(expr)
            except Exception as e:return 'THREW: '+str(e).split('\n')[0]
        norm=lambda t:re.sub(r'\s+',' ',re.sub(r'^[+\s]+','',t.strip().lower()))
        has=lambda aff,bs:any(norm(aff) in norm(b) for b in bs)
        async def buttons():return await s.pg.evaluate("[...document.querySelectorAll('#main button,#main a,#main [onclick]')].map(e=>e.textContent.trim()).filter(Boolean)")
        async def fill(vals,prefix=None):
            # forms built by formModal use ids f_<rand>_<field>; an inline form may declare its own id prefix in the spec ("prefix":"nc")
            fid=prefix if prefix else await s.pg.evaluate("(()=>{const els=[...document.querySelectorAll('.card [id^=f_]')];return els.length?els[els.length-1].id.split('_').slice(0,2).join('_'):null})()")
            if not fid:return None
            if prefix and not await s.pg.query_selector('#'+fid+'_'+next(iter(vals))):return None
            for k,v in vals.items():
                sel='#'+fid+'_'+k;el=await s.pg.query_selector(sel)
                if not el:return 'missing:'+k
                tag=await el.evaluate('e=>e.tagName');typ=await el.evaluate('e=>e.type')
                if tag=='SELECT':await s.pg.select_option(sel,str(v))
                elif typ=='checkbox':await el.set_checked(bool(v))
                else:await s.pg.fill(sel,str(v))
            return fid
        # 11a — CRUD affordances: every table / tree level the store has must be addable from a screen
        await s.fresh()
        for c in sp.get('crud',[]):
            t=await s.go(c['route'],300);bs=await buttons()
            for aff in c.get('affordances',[]):
                if not has(aff,bs):bad.append(['crud',c.get('table'),c['route'],'no affordance "'+aff+'" on screen'])
            if c.get('levels'):
                lv=await ev(c['levels']['expr'])  # distinct levels present in the tree
                if isinstance(lv,str):bad.append(['crud',c.get('table'),lv]);continue
                for l in lv:
                    aff=c['levels']['affordance'].get(str(l))
                    if not aff:bad.append(['crud',c.get('table'),'level',l,'no affordance declared for this level']);continue
                    if not has(aff,bs):bad.append(['crud',c.get('table'),c['route'],'no "'+aff+'" for level',l])
        # 11b — growth scenarios: add one through the real UI, then it must show up everywhere and be usable
        for g in sp.get('growth',[]):
            await s.fresh()
            if g.get('setup'):await s.pg.evaluate(g['setup'])  # e.g. pick the sub-tab a user would click first
            t=await s.go(g['route'],300);bs=await buttons()
            if not has(g['affordance'],bs):bad.append(['growth',g['name'],'NO WAY TO ADD IT FROM THE UI (no "'+g['affordance']+'" on '+g['route']+')']);continue
            await s.pg.evaluate("(a)=>{const n=t=>t.trim().toLowerCase().replace(/^[+\\s]+/,'').replace(/\\s+/g,' ');const e=[...document.querySelectorAll('#main button,#main a,#main [onclick]')].find(e=>n(e.textContent).includes(n(a)));e&&e.click()}",g['affordance']);await s.pg.wait_for_timeout(250)
            r=await fill(g['fields'],g.get('prefix'))
            if r is None or str(r).startswith('missing'):bad.append(['growth',g['name'],'form did not open / field missing',r]);continue
            await s.pg.evaluate("(t)=>{const bs=[...document.querySelectorAll('.card button.btn-apple')].filter(b=>b.textContent.trim()===t);if(bs.length)bs[bs.length-1].click()}",g.get('save','Salvar'));await s.pg.wait_for_timeout(300)
            ok_=await ev(g['assert'])
            if ok_ is not True:bad.append(['growth',g['name'],'store did not change after save',ok_]);continue
            for v in g.get('visible_on',[]):
                if v.get('setup'):await s.pg.evaluate(v['setup'])
                t=await s.go(v['route'],300)
                if not re.search(v['regex'],t):bad.append(['growth',g['name'],'not visible on',v['route'],v['regex']])
            for u in g.get('usable',[]):
                r=await s.pg.evaluate("(a)=>{let err=null;try{eval(a.js)}catch(e){err=e.message}if(window.save)save();let ok;try{ok=eval(a.expect)}catch(e){ok='threw: '+e.message}return {err,ok}}",{'js':u['js'],'expect':u['expect']})
                if r['err'] or r['ok'] is not True:bad.append(['growth',g['name'],'not usable:',u['name'],r])
            inv=await ev(sp.get('invariant','true'))
            if inv is not True:bad.append(['growth',g['name'],'invariant broke after adding it',inv])
            done.append(g['name'])
        # 11c — literals: enumerations that are DATA must not be typed into the code
        src=open(s.spec['_html_path'],encoding='utf-8',errors='ignore').read()
        for e in sp.get('literals',[]):
            vals=await ev(e['values'])
            if isinstance(vals,str):bad.append(['literals',e['name'],'cannot read the enumeration from the store — it is not data:',vals]);continue
            if len(vals)<2:continue
            q=lambda v:r"['\"]"+re.escape(v)+r"['\"]"
            arr=re.compile(r"\[\s*(?:"+"|".join(q(v) for v in vals)+r")\s*,\s*(?:"+"|".join(q(v) for v in vals)+r")\s*\]")
            hits=arr.findall(src);allow=e.get('allow',0)
            cmp_=sum(len(re.findall(r"===\s*"+q(v),src)) for v in vals)
            if len(hits)>allow:bad.append(['literals',e['name'],'hard-coded list of the values appears',len(hits),'times in code (allowed '+str(allow)+')',hits[:3]])
            if e.get('strict') and cmp_>e.get('allow_compare',0):bad.append(['literals',e['name'],'code compares against a literal value',cmp_,'times'])
        s.ok('11 capabilities',not bad,{'growth_ok':done,'bad':bad})

    async def shots(s):
        await s.fresh();os.makedirs(s.out,exist_ok=True);files=[]
        for r in s.spec.get('shots',s.spec['routes'][:6]):
            await s.go(r,400);p=os.path.join(s.out,r.replace('/','_')+'.png');await s.pg.screenshot(path=p,full_page=True);files.append(p)
        s.ok('10 shots',True,{'review these by eye':files})

async def main():
    ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--spec',required=True);ap.add_argument('--layer',default='all');ap.add_argument('--out',default='audit_out');a=ap.parse_args()
    spec=json.load(open(a.spec));spec['_html_path']=os.path.abspath(a.html);srv,port=serve(os.path.dirname(os.path.abspath(a.html)))
    os.makedirs(a.out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport=spec.get('viewport',{'width':1400,'height':900}))
        au=Audit(pg,spec,a.out);pg.on('pageerror',lambda e:au.errs.append(str(e)))
        await pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        await pg.goto(f'http://127.0.0.1:{port}/{os.path.basename(a.html)}',wait_until='commit');await _ready(pg);await pg.wait_for_timeout(300)
        layers=['routes','stubs','vocab','tree','canon','entities','forms','loops','propagate','capabilities','shots'] if a.layer=='all' else a.layer.split(',')
        for L in layers:await getattr(au,L)()
        await b.close()
    srv.shutdown()
    failed=[k for k,v in au.results.items() if not v['pass']]
    print('\n=== VERDICT:',('ALL LAYERS PASS' if not failed else 'FAIL at '+', '.join(failed)),'· JS errors:',len(au.errs))
    json.dump({'results':au.results,'js_errors':au.errs},open(os.path.join(a.out,'report.json'),'w'),ensure_ascii=False,indent=1)
    sys.exit(1 if failed else 0)
asyncio.run(main())
