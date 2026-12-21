"""Layer 13 — OPERAÇÕES drive after the 'Branco. Papel de Parede' meeting (s92):
pendências acumulativas (resolver com solução, continua visível, histórico, reabrir) · pendência a partir do relatório de O.S. ·
garantia no Fechamento da proposta → lida pelo Pós-venda · parâmetros padrão · atendimento com departamento do custo (custo na obra,
sem distorcer o AT) · horas de campo no mesmo lugar das horas de projeto · obra ↔ proposta visível · cronograma espera Projetos ·
Solicitações com sugestão de garantia · técnico só resolve as suas. Clicks only."""
import asyncio,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from drive import run
from drive_posvenda import fk,tick_tec,role

async def steps(d):
    await d.pg.evaluate("""()=>{window.props=()=>S.db.at_propostas;window.cards=()=>S.db.at_atendimentos||[];window.reps=()=>S.db.at_relatorios||[];window.AU_pend=()=>(S.db.pendencias||[]).filter(p=>p.ativo!==false);window.fsrOf=id=>(S.db.at_fsr||{})[id]||{status:'PENDENTE'}}""")
    print('\n=== op 1 — pendências: checklist acumulativo')
    await d.go('pendencias');n0=await d.ev("AU_pend().length")
    await d.check('bridge reconcilia: total = soma dos status',"(()=>{const t=document.getElementById('main').innerText;const m=t.match(/(\\d+) pendências = (.*?) · resolvidas/);if(!m)return {ok:false,t:t.slice(0,200)};const sum=[...m[2].matchAll(/(\\d+) /g)].reduce((n,x)=>n+ +x[1],0);return +m[1]===sum&&+m[1]===AU_pend().length})()")
    await d.check('vista padrão = Todas (resolvidas visíveis)',"(COP.ui.pendencias||{}).status===''&&document.getElementById('main').innerText.includes('Ocultar resolvidas')")
    oid=await d.ev("S.db.obras.find(o=>C_ok(o)).id".replace('C_ok(o)',"o.entrega&&o.entrega.realizada&&S.db.propostas.some(p=>p.obra_id===o.id)"))
    await d.click('Nova pendência');await fk(d,'descricao','Luminária da sala · drive');await fk(d,'obra_id',oid);await fk(d,'responsavel','Operação');await d.click('Salvar',exact=False)
    print('     toast:',d.lasttoast,'n',await d.ev("AU_pend().length"),n0)
    pid=await d.ev("(AU_pend().find(p=>p.descricao==='Luminária da sala · drive')||{}).id")
    await d.check('pendência criada com histórico "Aberta"',f"AU_pend().length==={n0+1}&&(p=>p.status==='Aberta'&&(p.historico||[]).length===1)(AU_pend().find(p=>p.id==='{pid}'))")
    await d.clickon(f"resolver('{pid}')",nth=0);await fk(d,'solucao','Instalada e testada · drive');await d.click('Marcar resolvida')
    await d.check('resolvida exige solução, grava data e histórico (2)',f"(p=>p.status==='Resolvida'&&p.solucao.includes('drive')&&!!p.resolvidaEm&&p.historico.length===2)(AU_pend().find(p=>p.id==='{pid}'))")
    await d.check('resolvida CONTINUA na lista principal',"document.getElementById('main').innerText.includes('Luminária da sala · drive')")
    await d.click('Ocultar resolvidas',exact=False);await d.check('"Ocultar resolvidas" tira só da vista',"!document.getElementById('main').innerText.includes('Luminária da sala · drive')")
    await d.clickon("pendencias.status='';render()",nth=0);await d.clickon(f"formPendencia('{pid}')",nth=0)
    await d.check('ficha da pendência mostra o histórico e o botão Reabrir',"(t=>t.includes('HISTÓRICO · 2')&&t.includes('Reabrir pendência'))(document.body.innerText)")
    await d.click('Reabrir pendência');await fk(d,'motivo','Voltou a falhar · drive');await d.click('Reabrir')
    await d.check('reaberta: status Aberta, solução anterior guardada, histórico 3',f"(p=>p.status==='Aberta'&&p.solucaoAnterior.includes('drive')&&p.historico.length===3)(AU_pend().find(p=>p.id==='{pid}'))")
    await d.go('obras/'+oid);await d.check('obra: origem = proposta, cliente herdado, entregue + pendências abertas, garantia',"(t=>t.includes('Origem')&&t.includes('proposta ')&&t.includes('herdados da proposta')&&/Entregue .* · \\d+ pendência/.test(t)&&t.includes('Garantia: mão de obra até'))(document.getElementById('main').innerText)")
    await d.check('obra: histórico centralizado lista a pendência e a resolução',"(t=>t.includes('Histórico da obra')&&t.includes('Aberta: Luminária da sala · drive')&&t.includes('Resolvida: Luminária da sala · drive'))(document.getElementById('main').innerText)")

    print('\n=== op 2 — garantia no Fechamento da proposta → Pós-venda lê')
    await d.go('editor/pr13235');await d.clickon("edPane='fechamento'",nth=0)
    await d.check('Fechamento mostra as garantias (padrão 3 / maior marca)',"(t=>t.includes('GARANTIAS DESTA PROPOSTA')&&!!document.querySelector('input[onchange*=garantia_mo_meses]'))(document.getElementById('main').innerText)")
    await d.fillc('input[onchange*=garantia_mo_meses]','6')
    await d.check('garantia de mão de obra salva na proposta',"get('propostas','pr13235').fechamento.garantia_mo_meses===6")
    await d.go('pospropostas/pr13235');await d.check('ficha AT lê 6 meses do Fechamento',"document.getElementById('main').innerText.includes('GARANTIA MÃO DE OBRA · 6 MESES')")
    await d.go('parametros');await d.fillc('input[onchange*="garantia.mo_meses"]','4')
    await d.check('Parâmetros: padrão de mão de obra = 4',"S.db.params.garantia.mo_meses===4")
    await d.go('pospropostas/p1');await d.check('proposta sem Fechamento próprio usa o padrão (4)',"document.getElementById('main').innerText.includes('GARANTIA MÃO DE OBRA · 4 MESES')")

    print('\n=== op 3 — atendimento com custo na obra (sem distorcer o AT) · horas de campo')
    await d.go('pospropostas/p1');await d.click('Novo atendimento');await tick_tec(d,'Charlys');await fk(d,'tipo','Obra');await fk(d,'custo_depto','Obra');await fk(d,'cobranca','Sem cobrança');await fk(d,'services','Pendência da obra · drive');await d.click('Criar atendimento')
    await d.check('custo em outro departamento sem justificativa → recusado',"!cards().some(c=>c.services.includes('Pendência da obra · drive'))&&document.body.innerText.includes('Justifique')")
    await fk(d,'justificativa','Pendência antiga da entrega · drive');await d.click('Criar atendimento')
    cid=await d.ev("cards().slice(-1)[0].id")
    await d.check('atendimento classificado: Obra · custo Obra · sem cobrança · justificativa',f"(c=>c.tipo==='Obra'&&c.custo_depto==='Obra'&&c.cobranca==='Sem cobrança'&&c.justificativa.includes('drive'))(cards().find(c=>c.id==='{cid}'))")
    await d.go('posatend');await d.click('Esta semana',exact=False);await d.check('card mostra o chip de custo',"document.getElementById('main').innerText.includes('Obra · custo Obra · Sem cobrança')")
    await role(d,'LIDER');await d.go('posfield');await d.clickon(f"osModal('{cid}')",nth=0);await d.click('Fazer check-in');await d.clickon(f"osModal('{cid}')",nth=0);await d.click('Concluir atendimento');await fk(d,'report','Feito · drive');await d.click('Concluir')
    await d.check('concluído',f"fsrOf('{cid}').status==='CONCLUIDO'")
    await role(d,'ADMINISTRADOR')
    await d.check('custo técnico do AT NÃO inclui o atendimento a custo da obra',"COP.pos.techCost(props().find(p=>p.id==='p1'))===0")
    o1=await d.ev("props().find(p=>p.id==='p1').obra_id")
    await d.go('obras/'+o1);await d.check('obra lista "Atendimentos AT a custo desta obra"',"(t=>t.includes('Atendimentos AT a custo desta obra')&&t.includes('Pendência da obra · drive'))(document.getElementById('main').innerText)")
    await d.go('prjhoras');await d.check('horas de campo aparecem em Projetos › Horas, origem campo, por técnico',f"(S.db.prj_horas||[]).some(h=>h.card_id==='{cid}'&&h.origem==='campo'&&h.obra_id==='{o1}')&&/h de campo/.test(document.getElementById('main').innerText)")
    await d.check('bridge de horas reconcilia',"(()=>{const t=document.getElementById('main').innerText;const m=t.match(/([\\d,.]+) h = ([\\d,.]+) h de projeto[^+]*\\+ ([\\d,.]+) h de campo/);if(!m)return {ok:false};const f=x=>+x.replace(/\\./g,'').replace(',','.');return Math.abs(f(m[1])-f(m[2])-f(m[3]))<0.01})()")

    print('\n=== op 4 — relatório de O.S. abre pendência na obra · cronograma espera Projetos · Solicitações com garantia')
    await d.go('posrelos/r1');await d.click('Abrir pendência na obra');await fk(d,'desc','Cena da sala · drive');await d.click('Abrir pendência')
    await d.check('pendência ligada ao relatório',"AU_pend().some(p=>p.relatorio_id==='r1'&&p.origem==='Relatório de O.S.'&&p.descricao.includes('drive'))")
    await d.go('posrelos/r1');await d.check('relatório mostra o link da pendência',"document.getElementById('main').innerText.includes('pendência(s) deste relatório')")
    ob=await d.ev("(S.db.obras.find(o=>COP.situacao(o)==='Em andamento'&&!obraLiberadaPorProjetos(o))||{}).id")
    if ob:
        await d.go('cronogramas/'+ob);await d.check('cronograma de Obras avisa: aguardando liberação de Projetos',"document.getElementById('main').innerText.includes('Aguardando liberação de Projetos')")
    else:
        await d.check('nenhuma obra em andamento sem liberação (nada a avisar)',"true")
    await d.go('posobras');oid2=await d.ev("(([...document.querySelectorAll('#main [onclick*=porta]')][0].getAttribute('onclick').split(\"'\")[1]))");await d.clickon(f"porta('{oid2}','garantia')",nth=0);await fk(d,'tit','Keypad · garantia drive');await d.click('Abrir solicitação')
    await d.go('posvenda');await d.check('Solicitações: tabela de garantia com sugestão por obra',"(t=>t.includes('Garantia das solicitações abertas')&&/sugest[ãa]o/i.test(t))(document.getElementById('main').innerText)")
    await d.go('posobras');await d.check('Obras finalizadas: contagem de entregues com pendências abertas',"/Entregues com pendências em aberto: \\d+/.test(document.getElementById('main').innerText)")

    print('\n=== op 5 — técnico na Operação: só as suas pendências, cronograma só leitura')
    await role(d,'TECNICO');await d.go('pendencias')
    await d.check('TÉCNICO: sem "Nova pendência", sem Resolver nas pendências dos outros',"!document.getElementById('main').innerText.includes('Nova pendência')&&[...document.querySelectorAll('#main tbody tr')].every(tr=>!/Resolver/.test(tr.innerText)||tr.innerText.includes('Felipy'))")
    await d.go('cronogramas');await d.check('TÉCNICO: cronograma somente leitura',"[...document.querySelectorAll('#main input,#main select')].filter(e=>!e.closest('[data-rolebar]')&&!e.closest('.card.p-2.mb-3')).every(e=>e.disabled)")
    await role(d,'ADMINISTRADOR')
    await d.check('shape: nova pendência = seed',f"(()=>{{const seed=AU_pend()[0];const k=Object.keys(seed).filter(k=>!(k in AU_pend().find(p=>p.id==='{pid}')));return k.length?{{ok:false,missing:k}}:true}})()")

if __name__=="__main__":asyncio.run(run(steps))
