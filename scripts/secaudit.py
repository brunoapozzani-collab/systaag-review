"""prototype-audit · layer 25 — SECURITY (adapted from addyosmani/agent-skills · security-and-hardening, MIT).

Why this exists (04-Dec-2026): layers 1–24 prove the prototype tells the truth. None asks "who else can see it, and can a bad
record break it?". The SYSTAAG review repo is PUBLIC on GitHub, the page carries a Supabase key, and the 21-Nov rule says
salário / folha / bank details must never be carried in the page at all. This layer checks that, by evidence, every run.

Sub-checks (each a FAIL unless marked info):
  25a secrets      — no secret key in any file the site serves (service_role JWT, sb_secret_, sk-, AKIA, ghp_, AIza, private keys,
                     hard-coded senha/password). Publishable/anon keys are listed as info: they are meant for the browser, and
                     what they can read is decided by 25g.
  25b data files   — no data file (xlsx/csv/json/db… named real/base/backup/export/folha/salario/cpf, or any spreadsheet) sits in
                     the folder the host publishes, unless .vercelignore excludes it. A file in the repo of a static site is a
                     file anyone can download.
  25c money about people — no salário/folha/remuneração/bank/PIX field in any people table of the store, and no such value typed
                     in the shipped code (Bruno's 21-Nov confidentiality rule: hiding it in the UI is not enough).
  25d escaping     — a record whose name is an HTML/JS payload is written into every table, then every route is rendered: the
                     payload must show as text and never run (stored XSS). Same class as the 02-Oct `<span class=` serial bug.
  25e test copy is read-only — on any host that is not the official one, a write to the cloud base must never leave the browser.
  25f code that runs strings — eval / new Function / document.write / string setTimeout (info: listed, not failed).
  25g (--live only, run on the Mac) — with the key that is IN the page, try a read-only GET (limit=1) on every table the code
                     names. Any table that answers with rows to an anonymous visitor is a FAIL unless listed in --public-ok.
                     Prints row counts only, never content.

usage: python3 secaudit.py --html F [--routes routes.json] [--official systaag-review-tau.vercel.app] [--live] [--public-ok t1,t2] [--out sec.json]
"""
import argparse,asyncio,base64,functools,http.server,json,os,re,socketserver,sys,threading,urllib.request
from playwright.async_api import async_playwright

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes',default='');ap.add_argument('--port',type=int,default=0)
ap.add_argument('--official',default='systaag-review-tau.vercel.app');ap.add_argument('--live',action='store_true');ap.add_argument('--public-ok',default='')
ap.add_argument('--out',default='audit_out/sec.json')
a=ap.parse_args();HTML=os.path.abspath(a.html);D=os.path.dirname(HTML);F=os.path.basename(HTML)
os.makedirs(os.path.dirname(os.path.abspath(a.out)),exist_ok=True)
FIND={}  # sub-check -> list of findings
INFO={}
def add(k,msg):FIND.setdefault(k,[]).append(msg)
def info(k,msg):INFO.setdefault(k,[]).append(msg)

# ---------- static: what the host publishes ----------
SKIPDIR={'.git','node_modules','.vercel','audit_out','dist'}
def ignored_by_vercelignore():
    p=os.path.join(D,'.vercelignore');pats=[]
    if os.path.exists(p):pats=[l.strip().strip('/') for l in open(p) if l.strip() and not l.startswith('#')]
    return pats
VIGN=ignored_by_vercelignore()
def published(rel):
    return not any(rel==q or rel.startswith(q+'/') or re.fullmatch(q.replace('.','\\.').replace('*','.*'),rel) for q in VIGN)
FILES=[]
for root,dirs,files in os.walk(D):
    dirs[:]=[d for d in dirs if d not in SKIPDIR]
    for fn in files:
        rel=os.path.relpath(os.path.join(root,fn),D)
        if published(rel):FILES.append(rel)

SECRET=[('service_role JWT',None),('sb_secret_ key',re.compile(r'sb_secret_[A-Za-z0-9_-]{10,}')),('OpenAI/Anthropic key',re.compile(r'\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}')),
 ('AWS key',re.compile(r'\bAKIA[0-9A-Z]{16}\b')),('GitHub token',re.compile(r'\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,})')),('Google API key',re.compile(r'\bAIza[0-9A-Za-z_-]{35}\b')),
 ('Slack token',re.compile(r'\bxox[bpas]-[A-Za-z0-9-]{10,}')),('private key',re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----')),
 ('hard-coded password',re.compile(r'''(?i)\b(?:password|passwd|senha)\b["']?\s*[:=]\s*["'](?![\s'"]|\*+["']|\$\{)[^"'\s]{6,}["']'''))]
JWT=re.compile(r'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}')
TEXT=('.html','.htm','.js','.mjs','.cjs','.json','.py','.yml','.yaml','.md','.txt','.env','.sh','.ts','.css')
for rel in FILES:
    if not rel.lower().endswith(TEXT) and not os.path.basename(rel).startswith('.env'):continue
    try:s=open(os.path.join(D,rel),encoding='utf-8',errors='ignore').read()
    except Exception:continue
    for m in JWT.finditer(s):
        try:pl=json.loads(base64.urlsafe_b64decode(m.group(0).split('.')[1]+'=='))
        except Exception:pl={}
        role=pl.get('role','?')
        (add if role=='service_role' else info)('25a secrets',f'{rel}: JWT role={role} ({m.group(0)[:16]}…)')
    for name,rx in SECRET[1:]:
        for m in rx.finditer(s):add('25a secrets',f'{rel}: {name} → {m.group(0)[:24]}…')
    for m in re.finditer(r'sb_publishable_[A-Za-z0-9_-]{10,}',s):info('25a secrets',f'{rel}: publishable key {m.group(0)[:22]}… (browser key — what it can read is checked by 25g)')
    for m in re.finditer(r'\b(eval|new Function|document\.write)\s*\(',s):info('25f code that runs strings',f'{rel}: {m.group(1)}(')
DATAEXT=('.xlsx','.xls','.xlsm','.csv','.tsv','.db','.sqlite','.sql','.dump','.bak','.parquet')
DATANAME=re.compile(r'(?i)real|base|backup|export|folha|sal[aá]rio|cpf|cliente|pessoa|colaborador|dump|planilha|mestra')
for rel in FILES:
    lo=rel.lower()
    if lo.endswith(DATAEXT) or (lo.endswith('.json') and DATANAME.search(os.path.basename(lo)) and os.path.getsize(os.path.join(D,rel))>200_000):
        kb=os.path.getsize(os.path.join(D,rel))//1024
        if any(part.startswith('.') for part in rel.split(os.sep)[:-1]):
            # verified 04-Dec on systaag-review-tau: Vercel answers 404 for files inside dot-folders (.github/…), but they live in the repo
            add('25b data files',f'{rel} ({kb} KB) — not served by the site (dot-folder), but kept in the repo: if the repo is public (systaag-review IS, 04-Dec-2026) anyone can download it from GitHub')
        else:add('25b data files',f'{rel} ({kb} KB) is published with the site — anyone with the address can download it')
MONEYKEY=re.compile(r'''(?i)["']?\b(sal[aá]rio(?:_?base)?|remunera[cç][aã]o|folha_?pag\w*)\b["']?\s*:\s*["']?\d''')
for rel in FILES:
    if not rel.lower().endswith(('.html','.js','.json','.mjs')):continue
    s=open(os.path.join(D,rel),encoding='utf-8',errors='ignore').read()
    hits=MONEYKEY.findall(s)
    if hits:add('25c money about people',f'{rel}: {len(hits)} value(s) typed for {sorted(set(h.lower() for h in hits))[:5]}')

print(f'  static scan done: {len(FILES)} published files',flush=True)
# ---------- runtime ----------
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D));a.port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
async def _ready(pg,secs=120):
    for _ in range(secs*2):
        try:
            if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT"):
                _t0=await pg.evaluate("performance.timeOrigin");await pg.wait_for_timeout(1500)
                try:
                    if await pg.evaluate("()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')&&!window.__BOOT") and await pg.evaluate("performance.timeOrigin")==_t0:return True
                except Exception:pass
                continue
        except Exception:pass
        await pg.wait_for_timeout(500)
    return False
# two triggers: <details open ontoggle> fires when the markup is drawn (proven on SYSTAAG 04-Dec: it ran on #/propostas while <img onerror> was neutralised)
PAY='"><details open data-au-xss=1 ontoggle="window.__xss=(window.__xss||[]).concat(location.hash)"></details><img src=x data-au-xss=1 onerror="window.__xss=(window.__xss||[]).concat(location.hash)">'
SEED=r"""(pay)=>{const out=[];const NAME=/^(nome|name|titulo|title|cliente|obra|descricao|descri[cç][aã]o|obs|observacao|apelido|razao|fantasia|produto|modelo)$/i;
 for(const [t,v] of Object.entries(S.db||{})){if(!Array.isArray(v)||!v.length||typeof v[0]!=='object')continue;
  for(const rec of v.slice(0,2)){for(const k of Object.keys(rec)){if(NAME.test(k)&&typeof rec[k]==='string'){rec[k]=pay+rec[k];out.push(t+'.'+k)}}}}
 return [...new Set(out)]}"""
PEOPLE=r"""()=>{const T=/pesso|colab|funcion|usuar|membro|people|rh|equipe|tecnic|vendedor|consultor|folha|payroll|salar/i;const K=/^(sal[aá]rio|salario_?base|remunera|folha|conta_?banc|conta$|ag[eê]ncia|chave_?pix|pix$|iban|banco$)/i;const out={};
 const walk=(t,o,d)=>{if(!o||typeof o!=='object'||d>4)return;if(Array.isArray(o)){o.forEach(x=>walk(t,x,d+1));return}
  for(const [k,v] of Object.entries(o)){if(K.test(k)&&v!==null&&v!==''&&v!==0&&!(typeof v==='object'&&!Object.keys(v).length)&&!(typeof v==='string'&&/[•*]{3,}|^\D*0000\D*$/.test(v))){out[t+'.'+k]=(out[t+'.'+k]||0)+1}else if(typeof v==='object')walk(t,v,d+1)}};
 for(const [t,v] of Object.entries(S.db||{}))if(T.test(t))walk(t,v,0);return out}"""
async def runtime():
    sent=[]
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1400,'height':900});pg=await ctx.new_page()
        async def rt(r):
            u=r.request.url
            if u.startswith(f'http://127.0.0.1:{a.port}'):return await r.continue_()
            if r.request.method not in('GET','HEAD','OPTIONS'):sent.append(r.request.method+' '+u[:90])
            await r.abort()
        await pg.route('**/*',rt)
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000)
        if not await _ready(pg):add('25d escaping','app never became ready — runtime checks not run');await b.close();return
        await pg.evaluate("localStorage.clear()");await pg.reload(wait_until='commit',timeout=180000);await _ready(pg)
        print('  app ready',flush=True)
        # 25c runtime
        money=await pg.evaluate(PEOPLE)
        for k,n in money.items():add('25c money about people',f'store {k}: {n} record(s) carry a value')
        # 25e
        nc=await pg.evaluate("()=>window.NUVEM_CONFIG?{url:NUVEM_CONFIG.url,ro:!!NUVEM_CONFIG.somenteLeitura}:null")
        if nc:
            if not nc['ro']:add('25e test copy is read-only','NUVEM_CONFIG.somenteLeitura is not set on a non-official host')
            await pg.evaluate("(u)=>fetch(u+'/rest/v1/__audit_probe',{method:'POST',headers:{'content-type':'application/json'},body:'[]'}).catch(()=>0)",nc['url'])
            await pg.wait_for_timeout(800)
        else:info('25e test copy is read-only','no NUVEM_CONFIG in the page (no cloud base) — nothing to guard')
        # 25d
        async def reopen(old,seed):
            try:await old.close()
            except Exception:pass
            for _ in range(3):
                try:
                    np=await ctx.new_page();await np.route('**/*',rt);await np.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(np);await np.wait_for_timeout(1500)
                    if not seed:await np.evaluate("localStorage.clear()");await np.reload(wait_until='commit',timeout=180000);await _ready(np);await np.wait_for_timeout(1000)
                    else:await np.evaluate(SEED,PAY)
                    return np
                except Exception as e:print('    reopen retry:',str(e)[:80],flush=True)
            return np
        routes=json.load(open(a.routes)) if a.routes and os.path.exists(a.routes) else await pg.evaluate("Object.keys(SCREENS).filter(Boolean)")
        seeded=await pg.evaluate(SEED,PAY);info('25d escaping',f'payload written into {len(seeded)} fields: {", ".join(seeded[:12])}{"…" if len(seeded)>12 else ""}')
        raw={};hung=[];ALLRAN=set()
        for i,r in enumerate(routes):
            try:
                await asyncio.wait_for(pg.evaluate(f"location.hash='#/{r}'"),20);await pg.wait_for_timeout(220)
                n=await asyncio.wait_for(pg.evaluate("()=>document.querySelectorAll('[data-au-xss]').length"),20)
                if n:raw[r]=n;await pg.wait_for_timeout(150)
                ALLRAN.update(await asyncio.wait_for(pg.evaluate("()=>{const x=window.__xss||[];window.__xss=[];return x}"),20))
            except asyncio.TimeoutError:
                hung.append(r);print(f'    #/{r} did not answer in 20 s — reopening',flush=True)
                pg=await reopen(pg,True)
            except Exception:pass
            if i%25==0:print(f'    {i}/{len(routes)} routes',flush=True)
        # a screen that froze: is it the payload, or is the screen simply that slow? re-test it on clean data
        for r in hung:
            pg=await reopen(pg,False)
            try:
                await asyncio.wait_for(pg.evaluate(f"location.hash='#/{r}'"),20);await asyncio.wait_for(pg.evaluate("1"),20)
                add('25d escaping',f'#/{r}: freezes ONLY when a record name holds markup — the screen chokes on a bad name')
            except Exception:
                info('25d escaping',f'#/{r}: also freezes on clean data (>20 s) — a speed problem, see layer 26, not escaping');pg=await reopen(pg,False)
        ran=sorted(set(x.replace('#/','') for x in ALLRAN))
        # the trigger fires a moment after drawing, sometimes once the next screen is open, so the hash it records is not an exact
        # screen list — the exact list is the 'drawn as live HTML' lines below. Report THAT code ran, not where.
        if ran:add('25d escaping',f'CODE RAN: markup hidden in a record name executed while the screens were drawn ({len(ALLRAN)} distinct moments) — anyone who can type a name in the shared base can run code in every user\'s browser; the screens that cause it are the "live HTML" lines')
        for r,n in raw.items():add('25d escaping',f'#/{r}: {n} place(s) where a record name is drawn as live HTML instead of text')
        info('25d escaping',f'{len(routes)} routes rendered with the payload in the store')
        await b.close()
    for s in sent:
        if nc and s.split(' ',1)[1].startswith(nc['url']) and '__audit_probe' not in s:add('25e test copy is read-only',f'write left the browser: {s}')
        elif '__audit_probe' in s:add('25e test copy is read-only',f'the audit probe write left the browser: {s}')
    return nc
nc=asyncio.run(runtime())

# ---------- 25g live (only where the network reaches the cloud, i.e. on the Mac) ----------
if a.live and nc:
    key=None
    for rel in FILES:
        if rel.endswith(('.js','.html')):
            m=re.search(r"key\s*:\s*'(sb_publishable_[^']+|eyJ[^']+)'",open(os.path.join(D,rel),encoding='utf-8',errors='ignore').read())
            if m:key=m.group(1);break
    tabs=set()
    for rel in FILES:
        if rel.endswith(('.js','.html')):tabs|=set(re.findall(r'/rest/v1/([a-z_][a-z0-9_]*)',open(os.path.join(D,rel),encoding='utf-8',errors='ignore').read()))
    ok=set(x for x in a.public_ok.split(',') if x)
    for t in sorted(tabs):
        try:
            req=urllib.request.Request(f"{nc['url']}/rest/v1/{t}?select=*&limit=1",headers={'apikey':key,'Authorization':'Bearer '+key,'Prefer':'count=exact'})
            with urllib.request.urlopen(req,timeout=15) as r:
                rows=json.loads(r.read() or b'[]');cr=r.headers.get('content-range','')
            tot=cr.split('/')[-1] if '/' in cr else str(len(rows))
            if rows and t not in ok:add('25g anonymous read',f'table {t}: an anonymous visitor reads it ({tot} rows) with the key in the page')
            else:info('25g anonymous read',f'table {t}: {"0 rows" if not rows else "public by decision"}')
        except Exception as e:info('25g anonymous read',f'table {t}: refused ({str(e)[:60]})')
elif a.live:info('25g anonymous read','no cloud config in the page')
else:info('25g anonymous read','NOT RUN (needs --live and a network that reaches the cloud base — run it on the Mac)')

n=sum(len(v) for v in FIND.values())
for k in sorted(set(FIND)|set(INFO)):
    print(f'  {k}: {len(FIND.get(k,[]))} finding(s)')
    for m in FIND.get(k,[])[:15]:print('      ✗ '+m)
    if len(FIND.get(k,[]))>15:print(f'      … +{len(FIND[k])-15} more in {a.out}')
    for m in INFO.get(k,[])[:4]:print('      · '+m)
json.dump({'findings':FIND,'info':INFO,'files_published':len(FILES)},open(a.out,'w'),indent=1,ensure_ascii=False)
print(f'[{"PASS" if not n else "FAIL"}] 25 security: {n} finding(s) · {len(FILES)} published files scanned · checks 25a-25f{" + 25g live" if a.live else " (25g live not run)"}')
sys.exit(0 if not n else 1)
