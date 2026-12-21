/* =====================================================================================================
   v342 · FINANCEIRO HONESTO (Bruno, 21/12/2026 — "explain to me if the numbers are making sense")
   Pesquisa de 21/12 (venda da Obra 1001 no Modo treino + base real, só leitura) achou três defeitos:

   1 · A BONIFICAÇÃO AINDA PAGAVA COMISSÃO
       Regra dele (10/12): os 4,5% da bonificação nunca pagam ninguém; a comissão é só a regra de cada pessoa
       (Pessoas › RH) em % da Margem TAAG. O v290 tirava o participante "bonificação da proposta" só no momento de
       CONFIRMAR a venda. Venda que já estava confirmada com esse participante continuava gerando, a cada parcela
       recebida, título de comissão de 4,5% do valor recebido (C.gerarProp lê p.fin.participantes direto).
       Treino: Mariana Costa com R$ 1.350,00 = 4,5% × R$ 30.000,00 do sinal, rumo a R$ 4.500,00.
       Agora:
         · nenhum título de comissão nasce de um participante "bonificação da proposta" (trava em V123C.criar);
         · venda CONFIRMADA no SYSTAAG (não histórica) que ainda tem esse participante: ele sai, os títulos ABERTOS
           dele saem, e entram as regras de cada pessoa (mesmo caminho do v290). Título já pago não é tocado.
         · as vendas históricas da planilha (p.fin.historico) não são tocadas.

   2 · VENDA CONFIRMADA SEM NENHUM TÍTULO A RECEBER FICAVA INVISÍVEL
       O aviso vermelho de A receber (v919) só procurava venda NÃO confirmada. Na base real, 344051 e F-344034
       estão "confirmadas" e não têm título nenhum — o dinheiro dessas vendas nunca chegou ao Financeiro e nada
       avisava. Agora o aviso também lista venda confirmada (não histórica) com zero títulos a receber, com o
       botão "Criar os títulos desta venda" (refaz a confirmação pelo plano do Fechamento). Nada é criado sozinho.

   3 · RESULTADO POR OBRA MENTIA ENQUANTO A OBRA ANDA
       "Lucro real" = contratado − só o custo já lançado: R$ 87.000,00 numa obra cuja Margem TAAG é R$ 21.218,99 —
       equipamento ainda no estoque, imposto sem NF, RT por pagar. E a coluna Margem mostrava 87,0% na linha
       (margem real) e 21,2% no total (margem prevista) para a MESMA obra.
       (o Custo previsto R$ 78.781,01 está certo: é o Resumo da proposta — equipamento + mão de obra + impostos + RT +
   bonificação — v922; contratado − custo previsto = Margem TAAG, R$ 21.218,99.)
   Regra dele (06/11): "the system must never lie" — sem custo completo, "aguardando custos".
       Agora: obra que não está concluída mostra "aguardando custos" no Lucro real (o Custo real continua mostrando
       o que já entrou); o total do Lucro real soma só as obras concluídas; a Margem da linha é a mesma do total
       (prevista = lucro previsto ÷ contratado).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v342finHonesto)return;window.__v342finHonesto=true;
if(typeof S==='undefined'||!S.db)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const CAT='Comissão / RT';
const ehBonif=x=>!!x&&x.origem==='bonificação da proposta';
const V=window.V342={};

/* ───────── 1 · bonificação nunca vira comissão ───────── */
function travaCriar(){const C=window.V123C;if(!C||typeof C.criar!=='function'||C.criar.__v342)return;
  const _c=C.criar;C.criar=function(p,x){if(ehBonif(x))return null;return _c.apply(this,arguments)};C.criar.__v342=1}
V.limpaBonif=function(){let n=0;
  (S.db.propostas||[]).forEach(p=>{const f=p&&p.fin;if(!f||!f.confirmada||f.historico)return;const ps=f.participantes;if(!Array.isArray(ps)||!ps.some(ehBonif))return;
    const nomes=new Set(ps.filter(ehBonif).map(x=>x.nome));
    S.db.lancamentos=(S.db.lancamentos||[]).filter(l=>!(l&&l.categoria===CAT&&l.origem_id===p.id&&!l.pago_em&&l.papel==='consultor'&&nomes.has(l.pessoa)));
    f.participantes=ps.filter(x=>!ehBonif(x));
    const C=window.V123C;let novos=[];
    T(()=>{novos=(C.defaultParts(p)||[]).filter(x=>x.papel!=='rt'&&!ehBonif(x)&&!f.participantes.some(y=>y.nome===x.nome&&y.papel===x.papel))});
    novos.forEach(x=>f.participantes.push(x));
    T(()=>put('propostas',p,'v342: a bonificação não é comissão — participação pelas regras de cada pessoa'));
    novos.forEach(x=>T(()=>C.sync(p,x,'regra da pessoa')));
    n++});
  if(n){window.__finVer=(window.__finVer||0)+1;T(()=>save())}
  return n};

/* ───────── 2 · venda confirmada sem nenhum título a receber ───────── */
const titulos=id=>(S.db.lancamentos||[]).filter(l=>l&&l.tipo==='receber'&&l.origem_id===id);
V.semTitulos=function(){return (S.db.propostas||[]).filter(p=>{const f=p&&p.fin;if(!f||!f.confirmada||f.historico)return false;
  if(/cancel|perdid|alternativa/.test(String(p.estado||'')))return false;
  const v=+f.valor_confirmado||T(()=>M.total(p),0)||0;if(!(v>0))return false;
  return titulos(p.id).length===0})};
V.criarTitulos=function(pr){const p=T(()=>get('propostas',pr),null);if(!p||!p.fin)return;
  if(titulos(pr).length){T(()=>toast('Esta venda já tem títulos a receber.'));T(()=>renderMain());return}
  const antes=JSON.parse(JSON.stringify(p.fin));let ok=false,msg='';
  try{p.fin.confirmada=false;ok=!!(window.V919&&V919.confirma(pr));if(!ok)msg=T(()=>V919.falhas[pr],'')||''}catch(e){msg=String((e&&e.message)||e)}
  if(!ok||!titulos(pr).length){p.fin=antes;T(()=>put('propostas',p,'v342: criar títulos não deu certo — venda como estava'));ok=false}
  T(()=>save());T(()=>renderMain());
  T(()=>toast(ok?'Títulos a receber criados — '+R(titulos(pr).reduce((a,l)=>a+(+l.valor||0),0)):('Não foi possível criar os títulos'+(msg?': '+msg:'')+'.'),!ok))};
function cartao(){const ps=V.semTitulos();if(!ps.length)return '';
  return '<div class="card p-3 mb-2" id="v342-sem-titulo" data-n="'+ps.length+'" style="border-left:4px solid #dc3545"><h6 class="mb-1">'+ps.length+' venda'+(ps.length===1?'':'s')+' confirmada'+(ps.length===1?'':'s')+' sem nenhum título a receber</h6>'+
   '<div class="sub mb-1" style="font-size:12.5px">A venda diz "confirmada", mas o dinheiro dela não chegou ao Financeiro. Crie os títulos pelo plano do Fechamento — ou, se for teste, apague a proposta em Base.</div>'+
   ps.map(p=>'<div style="font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:2px 0"><span><a href="#/editor/'+E(p.id)+'"><b>'+E(p.numero||p.id)+'</b></a> — '+E(T(()=>cliente(p.id),'')||T(()=>p.fin.faturar_para,'')||'')+' · '+R(+p.fin.valor_confirmado||T(()=>M.total(p),0))+'</span><button type="button" class="btn-soft" style="font-size:12px" onclick="V342.criarTitulos(\''+E(p.id)+'\')">Criar os títulos desta venda</button></div>').join('')+'</div>'}
function envolvePagrec(){const f=SCREENS&&SCREENS.pagrec;if(typeof f!=='function'||f.__v342)return;
  const w=function(){const h=f.apply(this,arguments);if(typeof h!=='string')return h;
    if(T(()=>V907.dir,'')!=='receber')return h;const c=cartao();if(!c)return h;
    const d=document.createElement('div');d.innerHTML=h;const root=d.firstElementChild||d;
    const alvo=[...root.children].find(e=>e.classList&&e.classList.contains('card'))||null;const tp=document.createElement('template');tp.innerHTML=c;
    if(alvo)alvo.before(tp.content);else root.appendChild(tp.content);return d.innerHTML};
  Object.keys(f).forEach(k=>{try{w[k]=f[k]}catch(e){}});w.__v342=1;SCREENS.pagrec=w}

/* ───────── 3 · Resultado por obra: sem lucro inventado ───────── */
const concluida=o=>/conclu/i.test(String(T(()=>o.situacao,'')).normalize('NFD').replace(/[\u0300-\u036f]/g,''));
function envolveLinha(){if(typeof FS!=='object'||typeof FS.obraRow!=='function'||FS.obraRow.__v342)return;
  const _r=FS.obraRow;const w=function(o){const x=_r.apply(this,arguments);if(!x)return x;
    T(()=>{x.margemReal=x.margem;x.margem=x.contratado?r2(x.lucroPrev)/x.contratado:0;x.v342Concluida=concluida(x.o||o)});return x};
  Object.keys(_r).forEach(k=>{try{w[k]=_r[k]}catch(e){}});w.__v342=1;FS.obraRow=w}
function envolveTela(){const f=SCREENS&&SCREENS.fobras;if(typeof f!=='function'||f.__v342)return;
  const w=function(arg){const h=f.apply(this,arguments);if(arg||typeof h!=='string')return h;
    return T(()=>{const d=document.createElement('div');d.innerHTML=h;const t=d.querySelector('#fs_obras');if(!t)return h;
      const ths=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim().toLowerCase());
      const iLR=ths.findIndex(s=>/^lucro real/.test(s)),iM=ths.findIndex(s=>/^margem/.test(s));if(iLR<0)return h;
      let soma=0,nConc=0;
      t.querySelectorAll('tbody tr').forEach(tr=>{const m=/#\/fobras\/([^'"]+)/.exec(tr.getAttribute('onclick')||'');if(!m)return;const o=T(()=>get('obras',m[1]),null);if(!o)return;
        const td=tr.children;const x=T(()=>FS.obraRow(o),null);if(!x)return;
        if(td[iM]&&x.contratado)td[iM].textContent=(x.margem*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
        if(concluida(o)){soma+=+x.lucroReal||0;nConc++;return}
        if(td[iLR]&&!/aguardando valor/.test(td[iLR].textContent))td[iLR].innerHTML='<span class="sub" title="A obra ainda anda: equipamento, impostos, RT e comissão chegam depois. O custo já lançado está em Custo real.">aguardando custos</span>'});
      const ft=t.querySelector('tfoot tr');if(ft){const k=iLR-2;const c=ft.children[k];if(c)c.innerHTML=nConc?R(soma)+'<div class="sub" style="font-size:11px;font-weight:400">só as '+nConc+' concluída'+(nConc===1?'':'s')+'</div>':'<span class="sub" style="font-weight:400">aguardando custos</span>'}
      d.querySelectorAll('.sub').forEach(s=>{if(/Lucro real\s*=/.test(s.textContent))s.insertAdjacentHTML('beforeend',' · <b>Enquanto a obra não está concluída</b>, o Lucro real mostra "aguardando custos" — equipamento, impostos, RT e comissão ainda não chegaram. Margem = lucro previsto ÷ contratado.')});
      return d.innerHTML},h)};
  Object.keys(f).forEach(k=>{try{w[k]=f[k]}catch(e){}});w.__v342=1;SCREENS.fobras=w}


/* 3b · custo previsto da obra = o motor de comissões de verdade. FN.propPlano (v21) somava a comissão do consultor como
   % do valor BRUTO, mesmo quando a regra da pessoa é % da Margem TAAG; e somava o participante da bonificação. Agora a
   comissão e a RT do plano são exatamente os totais que o motor paga (V123C.T), sem a bonificação. */
function envolvePlano(){if(typeof FN!=='object'||typeof FN.propPlano!=='function'||FN.propPlano.__v342)return;
  const _p=FN.propPlano;let dentro=false;
  const w=function(p){const pl=_p.apply(this,arguments);if(dentro||!pl||!p||!p.fin||!Array.isArray(p.fin.participantes)||!window.V123C)return pl;
    dentro=true;try{const C=window.V123C;const ps=p.fin.participantes.filter(x=>!ehBonif(x));
      const com=r2(ps.filter(x=>x.papel!=='rt').reduce((a,x)=>a+(+C.T(p,x)||0),0)),rt=r2(ps.filter(x=>x.papel==='rt').reduce((a,x)=>a+(+C.T(p,x)||0),0));
      const o=Object.assign({},pl,{com,rt});o.custo=r2((+o.equipC||0)+(+o.moC||0)+(+o.imp||0)+com+rt+(+o.frete||0));return o}
    catch(e){return pl}finally{dentro=false}};
  Object.keys(_p).forEach(k=>{try{w[k]=_p[k]}catch(e){}});w.__v342=1;FN.propPlano=w}

/* instala agora e de novo quando departamentos carregam depois (o sistema carrega por partes) */
function instala(){T(travaCriar);T(envolvePlano);T(envolvePagrec);T(envolveLinha);T(envolveTela)}
instala();
const tenta=()=>{instala();if(S.db&&Array.isArray(S.db.propostas)&&S.db.propostas.length)T(()=>V.limpaBonif())};
T(()=>{const _rm=window.renderMain;if(typeof _rm==='function'&&!_rm.__v342){const g=function(){T(tenta);return _rm.apply(this,arguments)};Object.keys(_rm).forEach(k=>{try{g[k]=_rm[k]}catch(e){}});g.__v342=1;window.renderMain=g}});
let i=0;const iv=setInterval(()=>{tenta();if(++i>30)clearInterval(iv)},1000);
})();
