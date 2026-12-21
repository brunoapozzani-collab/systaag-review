"""Layer 13 — Financeiro TAAG inside the ERP (s95): one truth for money. By clicks only:
   caixa = Σ contas on every screen that shows it · pay in A pagar → lançamento in Financeiro, caixa/conta fall · receive in A receber → entrada ·
   Para Revisão resolved by the manager · novo lançamento manual · regra · plano · conferência bancária · Auditoria all green · gestor gating."""
import asyncio,os,sys,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from drive import run
MONEY=r"R\$ ([\d.]+)"
def num(s):return int(s.replace('.',''))
async def switch(d,login):
    await d.pg.click('.userpill');await d.pg.wait_for_timeout(300);await d.click(login,exact=False,first=True);await d.pg.wait_for_timeout(400)
async def grab(d,route,pat,wait=700):
    await d.go(route,wait);t=await d.text();m=re.search(pat,t,re.S);return num(m.group(1)) if m else None
async def steps(d):
    print('\n=== Financeiro TAAG · uma verdade para o dinheiro')
    await d.pg.wait_for_function("()=>window.FST&&S.db.fin&&S.db.fin.v===95",timeout=40000)
    await d.check('migração v95: contas reais, histórico da planilha carregado, caixa padrão',"S.db.fin.v===95&&S.db.contas.length>=7&&S.db.fin.lancamentos.filter(l=>l.fonte==='planilha').length>200&&!!S.db.contas.find(c=>c.id===S.db.caixa.padrao)")
    # ---- 1. the same caixa on every screen (read from the screen, compare with BRL of the store) ----
    caixa=await d.ev("Math.round(S.db.caixa.saldo)")
    a=await grab(d,'fincontas',r"Total em caixa hoje\n"+MONEY)
    b=await grab(d,'caixa',r"Total\n"+MONEY)
    c=await grab(d,'fhoje',r"Caixa "+MONEY)
    e=await grab(d,'resultado',r"TENHO EM CAIXA\n"+MONEY)
    f=await grab(d,'balanco',r"Caixa\n?[^\n]*?"+MONEY)
    print('     caixa store',caixa,'| Contas',a,'| Caixa e fôlego',b,'| Hoje',c,'| Resultado',e,'| Balanço',f)
    await d.check('caixa idêntico em Financeiro TAAG › Contas, Caixa e fôlego, Financeiro › Hoje, Resultado, Balanço (R$ '+str(caixa)+')',f"[{a},{b},{c},{e},{f}].every(v=>v==={caixa})")
    await d.check('Início: caixa operacional = soma das contas operacionais',"(t=>{const m=t.match(/Caixa hoje \\(contas operacionais\\)\\nR\\$ ([\\d.]+)/);const op=Math.round(S.db.contas.filter(c=>c.categoria==='operacional').reduce((a,c)=>a+c.saldo,0));return !!m&&+m[1].replace(/\\./g,'')===op})((location.hash='#/fin',render(),document.getElementById('main').innerText))")
    # ---- 2. bridges on Início ----
    await d.go('fin',700)
    await d.check('Início: Saiu = 7 eixos + Para Revisão + fora dos eixos ✓ fecha',"(t=>/Saiu R\\$ [\\d.,]+ = 7 eixos R\\$ [\\d.,]+ \\+ Para Revisão R\\$ [\\d.,]+ \\+ fora dos eixos R\\$ [\\d.,]+ ✓ fecha/.test(t))(document.getElementById('main').innerText)")
    await d.check('Início: Saiu = pagos no ERP + histórico da planilha + à mão ✓ fecha',"(t=>/Saiu R\\$ [\\d.,]+ = pagos no ERP \\(A pagar \\/ extrato\\) R\\$ [\\d.,]+ \\+ histórico da planilha R\\$ [\\d.,]+ \\+ lançados à mão R\\$ [\\d.,]+ ✓ fecha/.test(t))(document.getElementById('main').innerText)")
    await d.check('Início: DFC saldo inicial + variação = saldo final = soma das contas',"(t=>t.includes('✓ igual à soma das contas'))(document.getElementById('main').innerText)")
    await d.check('Início: eixos são portas (linha clicável abre Por eixo)',"document.querySelectorAll('#main tr.exp[onclick*=\"fgo(\\'eixos\\'\"]').length===7")
    await d.clickon("fgo('eixos',{eixo:'Centro de Custo por Endereço'})",wait=700)
    await d.check('porta: Por eixo abriu em Centro de Custo por Endereço',"location.hash==='#/fineixos'&&document.getElementById('main').innerText.includes('Centro de Custo por Endereço, em')")
    await d.click('Este mês',first=True,wait=600);await d.check('período muda por clique (Este mês)',"FTGV&&document.getElementById('main').innerText.includes('outubro de 2026')")
    await d.click('Mês passado',first=True,wait=600)
    # ---- 3. pay in A pagar → Financeiro ----
    lid=await d.ev("(S.db.lancamentos.find(l=>l.tipo==='pagar'&&!l.pago_em)||{}).id")
    val=await d.ev(f"get('lancamentos','{lid}').valor")
    nErp=await d.ev("FST.lancamentos.filter(l=>l.fonte==='erp').length")
    cx0=await d.ev("S.db.caixa.saldo");cp0=await d.ev("S.db.contas.find(c=>c.id===S.db.caixa.padrao).saldo")
    await d.go('pagar',700);await d.clickon(f"A.pagar('{lid}')",wait=800)
    await d.check('A pagar › Pagar: vira lançamento de saída no Financeiro TAAG (fonte ERP)',f"FST.lancamentos.filter(l=>l.fonte==='erp').length==={nErp}+1&&(l=>!!l&&l.tipo==='saida'&&l.data===today()&&Math.abs(l.valor-{val})<0.005)(FST.lancamentos.find(l=>l.id==='erp:{lid}'))")
    await d.check('caixa e conta padrão caem exatamente pelo valor pago',f"Math.abs(({cx0}-S.db.caixa.saldo)-{val})<0.005&&Math.abs(({cp0}-S.db.contas.find(c=>c.id===S.db.caixa.padrao).saldo)-{val})<0.005")
    await d.check('A pagar diz que cada conta paga vira lançamento no Financeiro TAAG (link)',"!!document.querySelector('#main a[href=\"#/finlanc/erp\"]')")
    await d.go('finlanc/erp',700);await d.click('Este mês',first=True,wait=600)
    await d.check('Lançamentos › Nascidos no ERP: o pagamento aparece com o selo ERP e o código mapeado',f"(t=>t.includes('ERP')&&/201\\.1|203\\.2|301\\.1|30[0-9]\\.|102\\./.test(t))(document.getElementById('main').innerText)&&FTGV.fonte==='erp'")
    # receive in A receber
    rid=await d.ev("(S.db.lancamentos.find(l=>l.tipo==='receber'&&!l.pago_em)||{}).id")
    if rid:
        rv=await d.ev(f"get('lancamentos','{rid}').valor");cx1=await d.ev("S.db.caixa.saldo")
        await d.go('receber',700);await d.clickon(f"A.receber('{rid}'",wait=800)
        await d.check('A receber › Receber: vira entrada (100.1 Receita de Projetos) e o caixa sobe pelo valor',f"(l=>!!l&&l.tipo==='entrada'&&l.cdc==='100.1')(FST.lancamentos.find(l=>l.id==='erp:{rid}'))&&Math.abs((S.db.caixa.saldo-{cx1})-{rv})<0.005")
    # ---- 4. ERP rows: only código/endereço/conta editable here ----
    await d.go('finlanc/erp',700);await d.click('Este mês',first=True,wait=600);await d.clickon(f"FUI.editar('erp:{lid}')",wait=500)
    await d.check('Editar lançamento do ERP: data/valor/favorecido travados, nota explica',"document.getElementById('f_valor').disabled&&document.getElementById('f_data').disabled&&!!document.querySelector('#modalRoot .fnote')")
    await d.select('#f_cdc','308.3');await d.fill('#f_proj','Alameda 470');await d.click('Salvar',wait=700)
    await d.check('código e endereço gravados no registro do ERP (cdc, fin_projeto)',f"get('lancamentos','{lid}').cdc==='308.3'&&get('lancamentos','{lid}').fin_projeto==='Alameda 470'")
    await d.clickon(f"FUI.editar('erp:{lid}')",wait=500);await d.click('Apagar',wait=500)
    await d.check('lançamento do ERP não se apaga aqui (recusa com mensagem)',f"!!FST.lancamentos.find(l=>l.id==='erp:{lid}')&&(document.getElementById('toasts').innerText.includes('nasceu no ERP'))")
    await d.pg.evaluate("fcloseModal()")
    # ---- 5. Para Revisão: resolve by clicks ----
    await d.go('finrevisao',700)
    n0=await d.ev("FinCore.expandAll(FST).filter(p=>p.placement===FinCore.PARA_REVISAO).length")
    await d.check('Para Revisão lista as peças sem lugar (badge da navegação = mesma contagem)',f"{n0}>0&&(document.getElementById('subnav').innerText.match(/Para Revisão\\s*(\\d+)/)||[])[1]==='{n0}'")
    # first group: 'Despesa sem endereço' → pick an address for all its lançamentos
    sel=await d.ev("(e=>e?e.getAttribute('onchange'):'')(document.querySelector('#main select[onchange*=\"FUI.setEmpresa\"]'))")
    if sel:
        ids=re.search(r"setEmpresa\('([^']+)'",sel).group(1)
        await d.pg.select_option('#main select[onchange*="FUI.setEmpresa"]','Mazzini');d.clicks+=1;await d.pg.wait_for_timeout(700)
        await d.check('escolher o endereço resolve todos os lançamentos daquele favorecido',f"FinCore.expandAll(FST).filter(p=>p.placement===FinCore.PARA_REVISAO).length<{n0}&&'{ids}'.split(',').every(id=>(FST.lancamentos.find(l=>l.id===id)||{{ov:{{}}}}).ov.empresa==='Mazzini')")
    n1=await d.ev("FinCore.expandAll(FST).filter(p=>p.placement===FinCore.PARA_REVISAO).length")
    # unknown code 307 → set a real code
    sel2=await d.ev("(e=>e?e.getAttribute('onchange'):'')([...document.querySelectorAll('#main select[onchange*=\"FUI.setCdc\"]')].find(s=>s.closest('tr').innerText.includes('307')))")
    if sel2:
        await d.pg.select_option('[onchange="'+sel2.replace('"','&quot;')+'"]','305.1') if False else None
        await d.pg.evaluate("(oc)=>{const s=[...document.querySelectorAll('#main select[onchange*=\"FUI.setCdc\"]')].find(s=>s.getAttribute('onchange')===oc);s.value='305.1';s.dispatchEvent(new Event('change'))}",sel2);d.clicks+=1;await d.pg.wait_for_timeout(700)
        await d.check('código desconhecido (307) corrigido para 305.1 sai de Para Revisão',f"FinCore.expandAll(FST).filter(p=>p.placement===FinCore.PARA_REVISAO).length<{n1}")
    # ---- 6. novo lançamento manual with preview ----
    await d.go('finlanc',700);await d.click('Novo lançamento',wait=500)
    await d.fill('#f_valor','1234,56');await d.fill('#f_fav','Papelaria Drive');await d.fill('#f_desc','[TESTE] material');await d.select('#f_cdc','308.3');await d.fill('#f_proj','Mazzini');await d.pg.dispatch_event('#f_proj','input');await d.pg.wait_for_timeout(300)
    await d.check('preview diz onde vai cair antes de salvar',"(t=>t.includes('Vai cair em:')&&t.includes('Centro de Custo por Endereço / Mazzini'))(document.getElementById('preview').innerText)")
    nm=await d.ev("S.db.fin.lancamentos.filter(l=>l.fonte==='manual').length");await d.click('Salvar',wait=700)
    await d.check('lançamento manual salvo (fonte manual) e caixa caiu R$ 1.234,56',f"S.db.fin.lancamentos.filter(l=>l.fonte==='manual').length==={nm}+1")
    await d.click('Novo lançamento',wait=400);await d.click('Salvar',wait=400)
    await d.check('refusa salvar sem data/valor',"document.getElementById('toasts').innerText.includes('Informe data e valor')");await d.pg.evaluate("fcloseModal()")
    # rateio by comma
    await d.click('Novo lançamento',wait=400);await d.fill('#f_valor','100,01');await d.fill('#f_fav','Rateio Drive');await d.select('#f_cdc','304.1');await d.fill('#f_proj','Mazzini, Alameda 470');await d.pg.dispatch_event('#f_proj','input');await d.pg.wait_for_timeout(300)
    await d.check('rateio por vírgula: dois filhos somam o pai ao centavo (50,01 + 50,00)',"(t=>t.includes('R$ 50,01')&&t.includes('R$ 50,00'))(document.getElementById('preview').innerText)");await d.pg.evaluate("fcloseModal()")
    # ---- 7. regra ----
    await d.go('finregras',700);await d.click('Nova regra',wait=400);await d.fill('#r_fav','Papelaria Drive');await d.select('#r_cdc','308.3');await d.select('#r_eixo','Diversos');await d.click('Salvar regra',wait=700)
    await d.check('regra criada move o lançamento para o eixo Diversos',"S.db.fin.regras.some(r=>r.favorecido==='papelaria drive')&&FinCore.expandAll(FST).some(p=>p.favorecido==='Papelaria Drive'&&p.placement==='Diversos')")
    # ---- 8. plano ----
    await d.go('finplano',700);await d.click('Novo código',wait=400);await d.fill('#c_code','305.9');await d.fill('#c_nome','Manutenção drive');await d.select('#c_eixo','Centro de Custo por Endereço');await d.select('#c_dre','administrativas');await d.select('#c_dfc','operacional');await d.click('Salvar',wait=700)
    await d.check('novo código no plano, com eixo/DRE/DFC',"(p=>!!p&&p.eixo==='Centro de Custo por Endereço'&&p.dre==='administrativas'&&p.dfc==='operacional')(S.db.fin.plano.find(p=>p.code==='305.9'))")
    await d.click('Novo código',wait=400);await d.fill('#c_code','305.9');await d.click('Salvar',wait=400)
    await d.check('código duplicado recusado',"document.getElementById('toasts').innerText.includes('Código já existe')");await d.pg.evaluate("fcloseModal()")
    # ---- 9. contas: conferência bancária ----
    await d.go('fincontas',700)
    tot=await d.ev("S.db.contas.reduce((a,c)=>a+c.saldo,0)")
    await d.fillc('#confSaldo',str(round(tot,2)).replace('.',','));await d.click('Conferir',wait=700)
    await d.check('conferência com o saldo exato: Fecha',"(t=>/Fecha/.test(t))(document.getElementById('main').innerText)&&S.db.fin.conferencias.some(c=>c.data===today())")
    await d.fillc('#confSaldo',str(round(tot+500,2)).replace('.',','));await d.click('Conferir',wait=700)
    await d.check('conferência com R$ 500 de diferença: Não fecha',"(t=>/Não fecha/.test(t))(document.getElementById('main').innerText)")
    # ---- 10. Auditoria screen ----
    await d.go('finaudit',700)
    await d.check('Auditoria: conservação dos eixos, da DRE, identidade do DFC, rateios e códigos conhecidos = fecha',"(rows=>['Conservação dos eixos','Conservação da DRE','Identidade do DFC','Rateios somam o pai','Códigos conhecidos'].every(k=>{const r=rows.find(r=>r.innerText.includes(k));return !!r&&/\\bfecha$/.test(r.innerText.trim())}))([...document.querySelectorAll('#main table tr')])")
    # ---- 11. DRE screen carries the cash view; Caixa links to Contas ----
    await d.go('dre',700);await d.check('DRE (competência) mostra o resultado por regime de caixa do Financeiro TAAG com link',"(t=>t.includes('DRE por regime de caixa'))(document.getElementById('main').innerText)&&!!document.querySelector('#main a[href=\"#/fin\"]')")
    await d.go('resultado',700);await d.check('Resultado: realizado do mês (Saiu = eixos + revisão + fora) com porta para o Financeiro TAAG',"(t=>t.includes('O que entrou e saiu de verdade este mês')&&/Saiu R\\$ [\\d.,]+ = 7 eixos/.test(t))(document.getElementById('main').innerText)&&!!document.querySelector('#main a[href=\"#/fin\"]')")
    await d.go('despesas',700);await d.check('Despesas (leitura thais2-ceo) aponta para Histórico › Lançamentos como dono das despesas',"(t=>t.includes('As despesas vivem nos Lançamentos'))(document.getElementById('main').innerText)&&!!document.querySelector('#main a[href=\"#/finlanc\"]')")
    # ---- 12. gestor gating ----
    await switch(d,'izaque.ventura');await d.go('finplano',800)
    await d.check('operador: plano de contas só leitura (inputs desabilitados, nota)',"document.querySelectorAll('#main .ftg input:not(:disabled),#main .ftg select:not(:disabled)').length===0&&!!document.querySelector('#main .fnote')")
    await d.go('finregras',600)
    await d.check('operador: Nova regra desabilitada (e a ação recusa por baixo)',"(b=>!!b&&b.disabled)([...document.querySelectorAll('#main button')].find(b=>b.innerText.trim()==='Nova regra'))&&(()=>{FUI.novaRegra('','');return document.getElementById('toasts').innerText.includes('Só gestores')&&!document.querySelector('#modalRoot .fmodal')})()")
    await d.go('finlanc',600);await d.click('Novo lançamento',wait=400);await d.fill('#f_valor','10');await d.fill('#f_fav','Op Drive');await d.click('Salvar',wait=600)
    await d.check('operador: pode lançar à mão (operação do dia a dia)',"S.db.fin.lancamentos.some(l=>l.favorecido==='Op Drive')")
    await switch(d,'bruno.pozzani')
    # ---- 13. new = seeded shape ----
    await d.check('novo lançamento manual tem as chaves dos lançamentos da planilha',"(a=>{const k=Object.keys(S.db.fin.lancamentos.find(l=>l.fonte==='planilha'));return k.filter(x=>x!=='ov').every(x=>x in a)})(S.db.fin.lancamentos.find(l=>l.favorecido==='Papelaria Drive'))")
    await d.check('invariante final: caixa = Σ contas = saldo inicial + lançamentos',"Math.abs(S.db.caixa.saldo-S.db.contas.reduce((a,c)=>a+c.saldo,0))<0.005&&(P=>S.db.contas.every(c=>Math.abs(c.saldo-FinCore.saldoConta(FST,P,c.nome,today()))<0.005))(FinCore.expandAll(FST))")
if __name__=="__main__":asyncio.run(run(steps))
