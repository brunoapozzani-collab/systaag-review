/* v345g — Estoque Geral · Travar (Showroom / Backup / Assistência) na unidade MARCADA (21/12/2026)

   O que estava errado (auditoria prototype-audit, camadas 22–23 "olhos do operador", main 2ffe73a):
   - No GitHub a seção C ("Estoque Geral: marcar UMA unidade → cada ação da barra age NESSA unidade") parou com
     "Page.click: Timeout" ao marcar a unidade. Motivo: o kit limpa o localStorage e nunca toca no nome em
     "Quem é você?" (v166, regra do Bruno de 07/11) — a tela cheia do seletor cobre a página. Isso é do kit, não do
     produto: o operador toca no próprio nome primeiro e aí a caixa da unidade é clicável.
   - Refazendo o caminho do operador com cliques reais (Izaque Ventura → Estoque Geral → série → abrir produto →
     marcar 1 unidade), Mover, Transferir SP↔RJ e Separar agiram exatamente na unidade marcada (identidade intacta).
     MAS "Travar › Showroom / Backup / Em assistência" não fazia nada e o navegador dava
     "Maximum call stack size exceeded": OPX.acao (unidades marcadas) chamava window.acaoSelecionadas, que — com
     unidades marcadas — chama OPX.acao de novo → laço infinito. Nenhum formulário abria, nada era travado.
     (Patrimônio funcionava porque vai direto para A.travar.)
   - Mesmo sem o laço, o formulário antigo monta a lista com "1ª unidade livre de cada produto" — com 2 unidades
     do mesmo produto marcadas, só 1 seria travada.

   Regra: na barra do Estoque Geral, toda ação age nas unidades que o operador marcou — nem mais, nem menos — e
   a identidade da unidade (série, produto, NF, custo, preço, fornecedor, data de entrada, garantia, natureza) não muda.

   O que mudou (só esta camada): OPX.acao para showroom / backup / assistencia, quando há unidades marcadas, abre o
   MESMO formulário de antes ("onde a peça fica?" / "para qual obra?") com TODAS as unidades livres marcadas, e o
   botão Travar chama A.travar com exatamente essas unidades. Sem unidades marcadas, segue o caminho antigo
   (produto marcado). Depois de travar, a seleção é limpa como nas outras ações. */
(function(){
'use strict';
if(window.__v345gEstoqueGeral)return;window.__v345gEstoqueGeral=true;
if(!window.OPX||typeof OPX.acao!=='function')return;

var TRES=['showroom','backup','assistencia'];
var H=function(s){try{return __H(s)}catch(e){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}};
var marcadas=function(){return window.selU instanceof Set?window.selU:new Set()};
var livres=function(ids){return (ids||[]).map(function(id){return get('unidades',id)}).filter(function(u){return u&&u.estado==='livre'&&!u.fora})};
/* mesmas definições da camada de travas (não são globais lá) */
var invDaUnidade=function(u){try{return /RJ/.test((L.n1(u.loc_id)||{}).nome||'')?'RJ':'SP'}catch(e){return 'SP'}};
var showroomsDe=function(inv){return S.db.locais.filter(function(l){return l.nivel===2&&!l.inativo&&/^(Focal|TAAG Showroom)$/.test(l.nome)&&(function(){try{return (L.n1(l.id)||{}).nome==='Inventário '+inv}catch(e){return false}})()})};

OPX.travarUnidades=function(acao,ids){
  var us=livres(ids);
  if(!us.length)return toast('Só unidades livres podem ser travadas.',true);
  var J=JSON.stringify(us.map(function(u){return u.id})).replace(/"/g,"'");
  var lista='<div class="sub mb-2">'+us.map(function(u){var p=get('produtos',u.produto_id)||{};return '<span class="mono">'+H(u.serie)+'</span> '+H(p.nome)}).join(' · ')+'</div>';
  var fim="if(r!==null){c.remove();try{OPX.clearSel()}catch(e){}try{renderMain()}catch(e){}}";
  if(acao==='showroom'){
    var inv=invDaUnidade(us[0]);var sr=showroomsDe(inv);
    if(!sr.length)return toast('O inventário '+inv+' não tem showroom — transfira a unidade para SP primeiro (Estoque Geral › Transferir).',true);
    return modal('<h6><i class="bi bi-shop me-1"></i>Travar como showroom — onde a peça fica?</h6>'+lista+
      '<label class="sub">Showroom</label><select id="sr_onde" class="form-select form-select-sm mb-3"><option value="">Escolha…</option>'+
      sr.map(function(l){return '<option value="'+H(l.id)+'">'+H(l.nome)+'</option>'}).join('')+'</select>'+
      '<div class="d-flex gap-2 justify-content-end"><button class="btn-soft" onclick="this.closest(\'.card\').remove()">Cancelar</button>'+
      '<button class="btn-apple" onclick="const c=this.closest(\'.card\');const r=run(()=>A.travar('+J+',\'showroom\',{onde:sr_onde.value}),\'Travada como showroom — foi para \'+(sr_onde.selectedOptions[0]||{}).text);'+fim+'">Travar</button></div>');
  }
  var nome=acao==='backup'?'Backup':'Assistência';
  var prs=S.db.propostas.filter(function(p){return ['vendida','em_obra'].indexOf(p.estado)>=0});
  return modal('<h6><i class="bi bi-lock me-1"></i>Travar como '+nome.toLowerCase()+' — para qual obra?</h6>'+lista+
    '<label class="sub">Obra · cliente (fica em '+nome+' › obra · cliente)</label><select id="tv_pr" class="form-select form-select-sm mb-3"><option value="">Sem obra ('+nome+' › Geral)</option>'+
    prs.map(function(p){return '<option value="'+H(p.id)+'">'+H(p.numero)+' · '+H(cliente(p.id))+'</option>'}).join('')+'</select>'+
    '<div class="d-flex gap-2 justify-content-end"><button class="btn-soft" onclick="this.closest(\'.card\').remove()">Cancelar</button>'+
    '<button class="btn-apple" onclick="const c=this.closest(\'.card\');const r=run(()=>A.travar('+J+',\''+acao+'\',{proposta_id:tv_pr.value}),\'Travada → '+nome+'\');'+fim+'">Travar</button></div>');
};

var _acao=OPX.acao;
OPX.acao=function(acao,ids){
  if(TRES.indexOf(acao)>=0){var lst=ids||Array.from(marcadas());if(lst.length)return OPX.travarUnidades(acao,lst)}
  return _acao.apply(this,arguments);
};
})();
