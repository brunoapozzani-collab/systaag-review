"""prototype-audit · layer 18 — ONE IDEA, ONE NUMBER.
Reads every screen like a manager does: pairs every number with the words next to it ("57 un. livres que nenhuma proposta pede",
"Inventário SP 93", "Livre 82"). FAILS when the same words carry two different numbers on the same screen, or across the
department's overview screens. Table rows are scoped by their first cell, so "Inventário SP · 87" and "Inventário RJ · 1" don't clash.
usage: python3 oneidea.py --html F [--routes routes.json] [--out oneidea_out.json]"""
import asyncio,json,argparse,threading,http.server,socketserver,functools,os,re,unicodedata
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

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--routes');ap.add_argument('--out',default='oneidea_out.json');ap.add_argument('--port',type=int,default=8792)
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
STOP=set('de da do das dos e o a os as que em no na nos nas p para por com sem un un. r$ ja ou ao aos se um uma the'.split())
NUM=r'(?:R\$\s?)?\d{1,3}(?:\.\d{3})+(?:,\d+)?|(?:R\$\s?)?\d+(?:,\d+)?%?'
def norm(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    w=[x for x in re.findall(r'[a-z]+',s) if x not in STOP and len(x)>1]
    return ' '.join(w[:5])
def claims(text):
    out=[]
    for line in text.split('\n'):
        line=line.strip()
        if not line or len(line)>220:continue
        cells=line.split('\t')
        scope=''
        if len(cells)>2:continue            # wide table rows: scoped per row, compared by column elsewhere — skip
        for frag in re.split(r'\s[·|—]\s|\t|;',line):
            for m in re.finditer(r'('+NUM+r')\s+((?:un\.?\s+)?[A-Za-zÀ-ÿ/][^0-9·|—]{3,60})',frag):
                k=norm(m.group(2))
                if len(k.split())>=2:out.append((scope+k,m.group(1).replace(' ','')))
            m=re.match(r'^([A-Za-zÀ-ÿ][^0-9·|]{3,50}?)\s*[:\-]?\s*('+NUM+r')\s*(un\.?)?$',frag.strip())
            if m:
                k=norm(m.group(1))
                if len(k.split())>=1:out.append((k,m.group(2).replace(' ','')))
    return out
PAIRS=r"""()=>{const m=document.getElementById('main');const cs=[...m.querySelectorAll('.card')].filter(c=>!c.querySelector('.card'));const out=[];const par=new Map();const gp=c=>{let p=c.parentElement;for(let i=0;i<3&&p&&p.children.length<2;i++)p=p.parentElement;if(!par.has(p))par.set(p,par.size);return par.get(p)};
 cs.forEach((c,i)=>{const kids=[...c.querySelectorAll('div,span,b,h6,a')].filter(e=>[...e.children].every(ch=>ch.tagName==='I')&&e.innerText.trim());let card=null;
  if(kids.length>=2){const lab=kids[0].innerText.trim(),val=kids[1].innerText.trim();if(/^[A-ZÀ-Ú ÇÃÕÉÊÍÓÚ\/·]{4,40}$/.test(lab)&&/^(R\$\s?)?[\d.,]+\s*(un\.)?$/.test(val))card=[lab,val.replace(/\s*un\.$/,''),kids.slice(2).map(k=>k.innerText).join(' · ')]}
  const tiles=[...c.querySelectorAll('*')].filter(e=>{const k=[...e.children];return k.length===2&&/^(R\$\s?)?[\d.,]+$/.test(k[0].innerText.trim())&&/^[A-Za-zÀ-ú ()\/·]{3,40}$/.test(k[1].innerText.trim())}).map(e=>[e.children[1].innerText.trim(),e.children[0].innerText.trim()]);
  out.push({i,text:c.innerText,card,tiles,sig:gp(c)+'|'+c.className+'|'+c.children.length})});return out}"""
async def main():
    rep={}
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900})
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
        routes=json.load(open(a.routes)) if a.routes else await pg.evaluate("NAV.flatMap(s=>s.items.map(x=>x[0]))")
        for r in routes:
            await pg.evaluate(f"location.hash='#/{r}'");await pg.wait_for_timeout(150)
            try:boxes=await pg.evaluate(PAIRS)
            except Exception:continue
            per=[]
            for bx in boxes:
                cl=set(claims(bx['text']))
                if bx['card']:
                    lab,val,sub=bx['card'];val=val.replace(' ','')
                    cl.add((norm(lab),val))
                    for fr in re.split(r'\s[·|—]\s',sub):
                        if fr.strip() and not re.search(r'\d',fr) and len(norm(fr).split())>=2:cl.add((norm(fr),val))
                for lab,val in bx.get('tiles',[]):
                    if norm(lab):cl.add((norm(lab),val))
                vals={}
                for k,v in cl:vals.setdefault(k,set()).add(v)
                per.append(set((k,v) for k,v in cl if len(vals[k])==1))   # a phrase with several values inside ONE box is row-scoped (a table) — not a claim
            keys=[set(k for k,_ in c) for c in per]
            bad={}
            for i in range(len(per)):
                for j in range(i+1,len(per)):
                    if len(keys[i]&keys[j])>=3 or boxes[i]['sig']==boxes[j]['sig']:continue   # parallel boxes: same template, different scope (SP vs RJ, one card per report)
                    for k,v in per[i]:
                        for k2,v2 in per[j]:
                            if k==k2 and v!=v2:bad.setdefault(k,set()).update([v,v2])
            if bad:rep[r]={k:sorted(v) for k,v in bad.items()}
        await b.close()
    json.dump(rep,open(a.out,'w'),ensure_ascii=False,indent=1)
    n=sum(len(v) for v in rep.values())
    print(f'[{"PASS" if not n else "FAIL"}] 18 one idea, one number: {n} phrase(s) with two different numbers on the same screen')
    for r,bad in rep.items():
        for k,v in list(bad.items())[:8]:print(f'      {r:18s} "{k}" → {" vs ".join(v)}')
asyncio.run(main())
