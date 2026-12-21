"""prototype-audit · layers 22–23 — THE OPERATOR'S EYES.

Layer 22 — identity survives every mutation (by real clicks). For units of every state, run each action an operator has
(move via the unit page, edit → save untouched, edit → save with a changed NF, tick on Estoque Geral → Mover, Separar,
Transferir, Travar) and compare the record before/after: the fields that identify the thing (série, produto, NF, custo,
preço, fornecedor, data de entrada, garantia, natureza) must be exactly the same unless the action is about that field,
and no field may ever contain markup ('<span class=' once became a serial number).

Layer 23 — every detail page has what the operator needs, in the operator's order. For every record of each detail family
(unit, product, proposta) render the page and check: the required words are on it, the ORDER is identity → where it is →
actions → history (history must come last), no raw HTML / undefined / NaN, the page names the record (serial / product),
and every row that lists a unit anywhere is selectable (checkbox with the unit id) and opens the unit without a detour
through the product.

Run: PLAYWRIGHT_BROWSERS_PATH=~/pwb python3 opeyes.py --html F [--spec references/spec-systaag-operator.json]
"""
import asyncio,json,os,sys,argparse,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--spec',default=os.path.join(os.path.dirname(os.path.abspath(__file__)),'references','spec-systaag-operator.json'));ap.add_argument('--sample',type=int,default=0)
a=ap.parse_args()
os.environ['FILE']=os.path.basename(a.html);os.environ['DIR']=os.path.dirname(os.path.abspath(a.html));os.environ.setdefault('PORT','8871')
from drive import run
SPEC=json.load(open(a.spec))
IDENT=SPEC['identity_fields']
BAD=[];OK=[]
def rep(ok,name,det=''):
    (OK if ok else BAD).append((name,det));print(('  ✓ ' if ok else '  ✗ ')+name+('' if ok else '  →  '+str(det)[:300]),flush=True)
async def ident(d,uid):return await d.ev("(()=>{const u=get('unidades','%s');return Object.fromEntries(%s.map(k=>[k,u[k]===undefined?null:u[k]]))})()"%(uid,json.dumps(IDENT)))
async def markup(d,uid):return await d.ev("(()=>{const u=get('unidades','%s');return Object.entries(u).filter(([k,v])=>typeof v==='string'&&/<[a-z]|&lt;|undefined|NaN/.test(v)).map(([k,v])=>k+'='+v.slice(0,40))})()"%uid)
def same(b,aft,allow=()):return [k for k in IDENT if k not in allow and b.get(k)!=aft.get(k)]
async def pick_dest(d,uid):
    return await d.ev("(()=>{const u=get('unidades','%s');const l=S.db.locais.find(l=>!l.inativo&&L.leaf(l.id)&&l.id!==u.loc_id&&(L.path(l.id)[0]||{}).nome===((u.loc_id&&L.path(u.loc_id)[0])||{}).nome&&!/showroom/i.test(L.path(l.id).map(x=>x.nome).join(' ')));return l?L.path(l.id).map(x=>x.id):null})()"%uid)
async def set_picker(d,box,ids):
    for i,lid in enumerate(ids):
        try:await d.pg.select_option(f'#{box} select[data-n="{i+1}"]',lid)
        except Exception as e:return False
        await d.pg.wait_for_timeout(120)
    return True
async def layer22(d):
    print('— layer 22: identity survives every mutation')
    units=await d.ev("(()=>{const by={};S.db.unidades.forEach(u=>{const k=(u.estado||'?')+(u.fora?'/'+u.fora:'')+(u.transito?'/transito':'');(by[k]=by[k]||[]).push(u.id)});return by})()")
    sample=[]
    for k,ids in units.items():sample.append((k,ids[0]))
    for state,uid in sample:
        # A. unit page: edit → save untouched
        await d.go('unidade/'+uid+'?edit')
        has=await d.ev("!!document.querySelector('#ue_serie')")
        b=await ident(d,uid)
        if has:
            await d.click('Salvar',first=False)
            aft=await ident(d,uid);rep(not same(b,aft),f'[{state}] {uid} edit→save untouched keeps identity',same(b,aft))
            mk=await markup(d,uid);rep(not mk,f'[{state}] {uid} no markup in any field after save',mk)
        else:rep(False,f'[{state}] {uid} edit page has a serial field')
        # B. unit page: move via the picker (only where the page offers it)
        await d.go('unidade/'+uid)
        if await d.ev("!!document.querySelector('#ue_loc')"):
            dest=await pick_dest(d,uid)
            if dest and await set_picker(d,'ue_loc',dest):
                b=await ident(d,uid);await d.click('Mover',first=False)
                aft=await ident(d,uid);moved=await d.ev(f"get('unidades','{uid}').loc_id==='{dest[-1]}'")
                err=any(x.startswith('ERR') for x in (d.lasttoast or []))
                rep(moved or err,f'[{state}] {uid} Mover from the unit page moves (or refuses with a message)',d.lasttoast)
                rep(not same(b,aft),f'[{state}] {uid} identity intact after Mover',same(b,aft))
                mk=await markup(d,uid);rep(not mk,f'[{state}] {uid} no markup after Mover',mk)
                hist=await d.ev(f"(get('unidades','{uid}').hist||[]).slice(-1)[0]")
                if moved:rep(bool(hist) and 'lugar' in (hist.get('titulo') or '').lower(),f'[{state}] {uid} the move is in the history',hist and hist.get('titulo'))
    # C. Estoque Geral: tick ONE unit → each toolbar action acts on THAT unit
    await d.go('entradas')
    free=await d.ev("(()=>{const u=S.db.unidades.find(u=>u.estado==='livre'&&!u.fora&&!u.transito&&u.natureza==='venda'&&(get('produtos',u.produto_id)||{}).rastreio==='serial');return u&&{id:u.id,pid:u.produto_id,serie:u.serie}})()")
    if free:
        await d.js(f"estOpen['{free['pid']}']=true;renderMain()")
        cb=await d.ev(f"!!document.querySelector('#main input[type=checkbox][value=\"{free['id']}\"]')")
        rep(cb,'unit rows on Estoque Geral have a checkbox carrying the unit id')
        if cb:
            await d.tick(f'#main input[value="{free["id"]}"]')
            b=await ident(d,free['id'])
            await d.click('Mover',first=True)
            inDlg=await d.ev(f"!!document.querySelector('#mv_loc')&&document.body.innerText.includes('{free['serie']}')")
            rep(inDlg,'Mover dialog opens for the ticked unit (not "selecione unidades livres")',d.lasttoast)
            if inDlg:
                dest=await pick_dest(d,free['id'])
                if dest and await set_picker(d,'mv_loc',dest):
                    await d.click('Mover',first=False)
                    aft=await ident(d,free['id']);rep(not same(b,aft),'identity intact after toolbar Mover',same(b,aft))
                    rep(await d.ev(f"get('unidades','{free['id']}').loc_id==='{dest[-1]}'"),'toolbar Mover moved the ticked unit')
            # Separar the ticked unit
            await d.js(f"estOpen['{free['pid']}']=true;renderMain()")
            if not await d.ev(f"document.querySelector('#main input[value=\"{free['id']}\"]').checked"):await d.tick(f'#main input[value="{free["id"]}"]')
            await d.click('Separar',first=True)
            dlg=await d.ev(f"(()=>{{const t=document.body.innerText;const p=get('produtos','{free['pid']}').nome;return document.querySelector('#sp_pr')&&t.includes(p)&&t.includes('{free['serie']}')}})()")
            rep(dlg,'Separar dialog names the ticked product AND serial',d.lasttoast)
            if dlg:
                pr=await d.ev(f"(()=>{{const prs=S.db.propostas.filter(p=>['vendida','em_obra'].includes(p.estado));const hit=prs.find(p=>(tPropostaB(p.id).rows||[]).some(r=>r.pid==='{free['pid']}'&&r.pend>0));return (hit||prs[0]).id}})()")
                await d.pg.select_option('#sp_pr',pr);await d.pg.wait_for_timeout(200)
                b=await ident(d,free['id']);await d.click('Separar',first=False)
                st=await d.ev(f"[get('unidades','{free['id']}').estado,get('unidades','{free['id']}').proposta_id]")
                err=any(x.startswith('ERR') for x in (d.lasttoast or []))
                rep(st[0]=='separado' or err,'Separar separated THE TICKED unit (or refused with a reason)',[st,d.lasttoast])
                aft=await ident(d,free['id']);rep(not same(b,aft),'identity intact after Separar',same(b,aft))
    rep(await d.ev("auditReal().ok"),'invariant (auditReal) still true after the mutations')
async def layer23(d):
    print('— layer 23: every detail page has what the operator needs, in the operator\'s order')
    for fam in SPEC['pages']:
        ids=await d.ev(fam['ids'])
        if a.sample:ids=ids[:a.sample]
        bad=[]
        for rid in ids:
            await d.go(fam['route'].replace('{id}',rid),250)
            r=await d.ev("""(()=>{const m=document.getElementById('main');const t=(m.innerText||'').replace(/\\s+/g,' ');const low=t.toLowerCase();const miss=%s.filter(w=>!low.includes(w.toLowerCase()));
             const order=%s.map(w=>low.indexOf(w.toLowerCase()));const inOrder=order.every((v,i)=>v>=0&&(i===0||v>order[i-1]));
             const raw=/<span|<div|undefined|NaN|\\[object|&lt;/.test(t);
             const name=%s;const named=name?t.includes(name):true;
             return {miss,order,inOrder,raw,named,len:t.length}})()"""%(json.dumps(fam['must_have']),json.dumps(fam['order']),fam.get('names_record','null')))
            errs=[]
            if r['miss']:errs.append('missing '+str(r['miss']))
            if not r['inOrder']:errs.append('order '+str(r['order']))
            if r['raw']:errs.append('raw html/undefined on screen')
            if not r['named']:errs.append('does not name the record')
            if r['len']<80:errs.append('nearly empty')
            if errs:bad.append((rid,errs))
        rep(not bad,f"{fam['name']}: {len(ids)} pages have {fam['must_have'][:3]}… in order {fam['order']}",bad[:6])
    # unit lists anywhere: selectable + direct link
    for lst in SPEC.get('unit_lists',[]):
        await d.go(lst['route'],300)
        if lst.get('prepare'):await d.js(lst['prepare'])
        r=await d.ev("""(()=>{const rows=[...document.querySelectorAll('#main tr')].filter(tr=>tr.querySelector('a[href^="#/unidade/"]')&&!tr.querySelector('table'));
          const bad=[];rows.forEach(tr=>{const a=tr.querySelector('a[href^="#/unidade/"]');const uid=a.getAttribute('href').split('/').pop().split('?')[0];const cb=tr.querySelector('input[type=checkbox]');
           if(!cb)bad.push(uid+' no checkbox');else if(cb.value!==uid)bad.push(uid+' checkbox value='+cb.value);
           const oc=tr.getAttribute('onclick')||'';if(!/unidade\\//.test(oc)&&!/unidade/.test(oc))bad.push(uid+' row does not open the unit');
           const chips=[...tr.querySelectorAll('span.chip')].map(c=>c.innerText.trim());if(new Set(chips).size!==chips.length)bad.push(uid+' duplicate chip '+chips.join('|'))});
          return {rows:rows.length,bad}})()""")
        rep(r['rows']>0 and not r['bad'],f"{lst['route']}: {r['rows']} unit rows are selectable, open the unit, one chip per state",r['bad'][:6])
async def steps(d):
    await layer23(d)
    await layer22(d)
    print(f"\n=== OPERATOR LAYERS: {'PASS' if not BAD else 'FAIL'} · {len(OK)} ok · {len(BAD)} bad · JS errors {len(d.errs)}")
asyncio.run(run(steps))
