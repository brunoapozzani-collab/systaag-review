"""Layer 13 — margem por frente (s93): editor header, Raio-X table, Ret/Troc before→after; the two sides always sum to the engine's margin."""
import asyncio,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from drive import run
async def steps(d):
    print('\n=== margem por frente')
    pr=await d.ev("S.db.propostas.find(p=>['vendida','em_obra'].includes(p.estado)&&M.resumo(p).tot>0).id")
    await d.go('editor/'+pr,800)
    await d.check('editor: serviço + equipamentos = margem do motor (ao centavo)',f"(X=>X.ok&&Math.abs(X.s.margem+X.e.margem-M.resumo(get('propostas','{pr}')).margem)<0.05)(M.cenarioReal(get('propostas','{pr}')))")
    await d.check('editor: cabeçalho mostra margem de serviço, de equipamentos e total com %',"(t=>t.includes('Margem de serviço')&&t.includes('Margem de equipamentos')&&t.includes('Margem total')&&/\\d+,\\d%/.test(t))(document.getElementById('main').innerText)")
    await d.check('bridge no cabeçalho: total = serviço + equipamentos',"/R\\$ [\\d.,]+ = R\\$ [\\d.,]+ \\(serviço\\) \\+ R\\$ [\\d.,]+ \\(equipamentos\\)/.test(document.getElementById('main').innerText)")
    await d.clickon("edPane='raiox'",nth=0)
    await d.check('Raio-X: tabela do Cenário Real (Custo · Impostos · Comissão RT · Incentivo · Margem TAAG × Mão de obra · Equipamentos · Total · %)',"(t=>['Custo','Impostos','Comissão RT','Incentivo','Margem TAAG','Total da proposta','Margem sobre a venda da frente'].every(x=>t.includes(x)))(document.getElementById('main').innerText)")
    await d.check('Raio-X: coluna % fecha em 100% (custo+impostos+RT+incentivo+margem)',f"(X=>Math.abs(X.share.custo+X.share.imp+X.share.rt+X.share.inc+X.share.margem-1)<1e-6)(M.cenarioReal(get('propostas','{pr}')))")
    await d.clickon("edPane='proposta'",nth=0);await d.clickon("rtTrocaDialog('",nth=0)
    ok=await d.ev("!!document.getElementById('tr_sai')")
    if ok:
        sai=await d.ev("[...document.querySelectorAll('#tr_sai option')].filter(o=>o.value&&!o.disabled).map(o=>o.value)[0]||''")
        if sai:await d.pg.select_option('#tr_sai',sai);await d.pg.wait_for_timeout(300)
        ent=await d.ev("[...document.querySelectorAll('#tr_ent option')].filter(o=>o.value&&!o.disabled).map(o=>o.value)[1]||''")
        if ent:await d.pg.select_option('#tr_ent',ent);await d.pg.wait_for_timeout(300)
        await d.fillc('#tr_qs','1');await d.fillc('#tr_qe','1');await d.pg.wait_for_timeout(500)
        print('     sai/ent',sai,ent)
        await d.check('Ret/Troc: simulação mostra margem por frente antes → depois',"(t=>t.includes('Margem por frente (antes → depois)')&&t.includes('Serviço')&&t.includes('Equipamentos'))((document.getElementById('tr_calc')||{}).innerText||'')")
    else:
        await d.check('Ret/Troc dialog abriu',"false")
if __name__=="__main__":asyncio.run(run(steps))
