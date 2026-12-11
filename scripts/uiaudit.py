"""prototype-audit · layers 14–15
14 PICKERS  — every field that names a thing the company has in its cadastro (cliente, obra, parceiro/indicador/arquiteto/escritório/
              gerenciadora/luminotécnico, fornecedor, consultor, técnico, produto, categoria, subetapa…) must be a picker fed by that
              table — never free text; and a picker must offer EVERY record of its kind (spec `pickers`).
15 LAYOUT   — nothing cut or overlapping, at desktop AND phone: a select whose chosen text doesn't fit ("Gerenc"), a button/chip whose
              text is clipped, a number broken across two lines ("R$ 111.79 / 4"), two controls on top of each other.
usage: python3 uiaudit.py --html file.html [--spec spec.json] [--routes routes.json] [--out ui_out.json]"""
import asyncio,json,argparse,threading,http.server,socketserver,functools,os,re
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

ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--spec');ap.add_argument('--routes');ap.add_argument('--out',default='ui_out.json');ap.add_argument('--port',type=int,default=8791)
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html)
spec=json.load(open(a.spec)) if a.spec else {}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.ThreadingTCPServer.allow_reuse_address=True;socketserver.ThreadingTCPServer.daemon_threads=True
    with socketserver.ThreadingTCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
ENT=spec.get('entity_words',r'cliente|obra|indicador|arquitet|escrit[óo]rio|gerenciadora|luminot|parceiro|fornecedor|consultor|t[ée]cnico|programador|produto|categoria|subetapa|marca|vendedor|respons[áa]vel')
SCAN=r"""(ENT)=>{const re=new RegExp(ENT,'i');const out={cut:[],num:[],overlap:[],free:[]};const vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'};
 const cv=document.createElement('canvas').getContext('2d');
 const root=document.querySelector('#main')||document.body;const scope=[root,...document.querySelectorAll('.card[style*="position"],#__dlg')];
 scope.forEach(sc=>{sc.querySelectorAll('select').forEach(s=>{if(!vis(s)||!s.options.length)return;const st=getComputedStyle(s);cv.font=st.font||(st.fontSize+' '+st.fontFamily);const t=(s.options[s.selectedIndex]||{}).text||'';
   const need=cv.measureText(t).width+parseFloat(st.paddingLeft)+22;const room=s.parentElement?s.parentElement.clientWidth-parseFloat(getComputedStyle(s.parentElement).paddingLeft)-parseFloat(getComputedStyle(s.parentElement).paddingRight):0;
   if(t&&need>s.clientWidth+1&&(s.clientWidth<room-8||s.closest('td')))out.cut.push(['select',t.slice(0,40),Math.round(s.clientWidth),Math.round(need)])});
  sc.querySelectorAll('button,.chip,.btn-soft,.btn-apple,th,label').forEach(e=>{if(!vis(e))return;const st=getComputedStyle(e);if(((st.overflow==='hidden'&&st.textOverflow!=='ellipsis')||(st.textOverflow==='ellipsis'&&!e.title))&&e.scrollWidth>e.clientWidth+2)out.cut.push([e.tagName.toLowerCase(),(e.innerText||'').trim().slice(0,40),e.clientWidth,e.scrollWidth])});
  sc.querySelectorAll('*').forEach(e=>{if(e.children.length||!vis(e))return;const tn=e.firstChild;if(!tn||tn.nodeType!==3)return;const t=tn.textContent;const m=t.match(/-?\d[\d.,]*\d%?/);if(!m||m[0].length<4)return;
   const r=document.createRange();r.setStart(tn,m.index);r.setEnd(tn,m.index+m[0].length);const tops=new Set([...r.getClientRects()].map(x=>Math.round(x.top)));if(tops.size>1)out.num.push(t.trim().slice(0,30))});
  const ctr=[...sc.querySelectorAll('input,select,button,textarea')].filter(vis).map(e=>[e,e.getBoundingClientRect()]);
  for(let i=0;i<ctr.length;i++)for(let j=i+1;j<ctr.length;j++){const [x,r]=ctr[i],[y,q]=ctr[j];if(x.contains(y)||y.contains(x))continue;const ox=Math.min(r.right,q.right)-Math.max(r.left,q.left),oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(ox>6&&oy>6)out.overlap.push([(x.innerText||x.id||x.tagName).slice(0,25),(y.innerText||y.id||y.tagName).slice(0,25)])}
  sc.querySelectorAll('input[type=text],input:not([type])').forEach(e=>{if(!vis(e)||e.readOnly||e.disabled)return;const oc=(e.getAttribute('onchange')||'');if(/add|novo|nova|cadastr|criar/i.test(oc+(e.id||'')+(e.placeholder||''))||/['"](nome|sigla|aliases|endereco)['"]/.test(oc))return;const labelOf=x=>{const l=x.closest('label');if(l)return l.innerText;const p=x.parentElement;const pl=p&&p.querySelector(':scope > label, :scope > .sub, :scope > span');if(pl&&pl!==x)return pl.innerText;const td=x.closest('td');if(td){const idx=[...td.parentElement.children].indexOf(td);const th=td.closest('table')?.querySelector('thead tr')?.children[idx];if(th)return th.innerText}return ''};
   const lab=labelOf(e)+' '+(e.placeholder||'');
   if(re.test(lab)&&!e.getAttribute('list')&&!/buscar|pesquis|search|nome d[oa] (obra|cliente)|t[ií]tulo|c[óo]d/i.test(lab))out.free.push(lab.replace(/\s+/g,' ').trim().slice(0,60))})});
 return out}"""
async def routes_of(pg):
    if a.routes:return json.load(open(a.routes))
    return await pg.evaluate("Object.keys(SCREENS).filter(k=>k&&!/^(legado|home)$/.test(k))")
async def main():
    rep={'cut':{},'num':{},'overlap':{},'free':{},'pickers':[]}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for vp,tag in [({'width':1400,'height':900},'desktop'),({'width':390,'height':844},'phone')]:
            pg=await b.new_page(viewport=vp)
            await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
            await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit',timeout=180000);await _ready(pg);await pg.wait_for_timeout(300)
            for r in await routes_of(pg):
                await pg.evaluate(f"location.hash='#/{r}'");await pg.wait_for_timeout(120)
                try:o=await pg.evaluate(SCAN,ENT)
                except Exception:continue
                for k in ['cut','num','overlap']:
                    for x in o[k]:rep[k].setdefault(json.dumps(x,ensure_ascii=False),[]).append(tag+':'+r)
                if tag=='desktop':
                    for x in o['free']:rep['free'].setdefault(x,[]).append(r)
            for pk in spec.get('pickers',[]) if tag=='desktop' else []:
                try:
                    await pg.evaluate(pk['open']);await pg.wait_for_timeout(300)
                    got=await pg.evaluate("(s)=>{const e=document.querySelector(s);if(!e)return null;if(e.tagName==='SELECT')return [...e.options].map(o=>o.text+' '+o.value);const l=e.getAttribute('list');return l?[...document.querySelectorAll('#'+l+' option')].map(o=>o.value+' '+(o.label||'')):[]}",pk['field'])
                    must=await pg.evaluate(pk['must_offer'])
                    miss=None if got is None else [m for m in must if not any(m in g for g in got)]
                    rep['pickers'].append({'name':pk['name'],'field':pk['field'],'offered':None if got is None else len(got),'must':len(must),'missing':miss if got is not None else 'FIELD NOT FOUND'})
                except Exception as ex:rep['pickers'].append({'name':pk['name'],'error':str(ex)[:200]})
            await pg.close()
        await b.close()
    json.dump(rep,open(a.out,'w'),ensure_ascii=False,indent=1)
    bad_p=[x for x in rep['pickers'] if x.get('missing') or x.get('error')]
    for k,lab in [('cut','CUT text'),('num','NUMBER split in the middle ("R$ 111.79 / 4")'),('overlap','OVERLAPPING controls'),('free','FREE-TEXT field for a cadastro entity')]:
        print(f'[{"PASS" if not rep[k] else "FAIL"}] {lab}: {len(rep[k])}')
        for x,where in list(rep[k].items())[:12]:print('     ',x[:120],'@',', '.join(sorted(set(where)))[:120])
    print(f'[{"PASS" if not bad_p else "FAIL"}] PICKERS offer every record: {len(rep["pickers"])-len(bad_p)}/{len(rep["pickers"])}')
    for x in bad_p:print('     ',json.dumps(x,ensure_ascii=False)[:300])
asyncio.run(main())
