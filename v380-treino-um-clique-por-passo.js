/* v380 · APRENDER FAZENDO: UM CLIQUE POR PASSO (Bruno, 26/12/2026: "WHY AM I GETTING STUCK!!!! GO STEP BY STEP AND FIX
   THE TRAINING. it can just show the blue place vendedor pleno instead of continue. make it easy for the user" e
   "there is no explanation for this part as well")
   Muitos passos pediam várias coisas de uma vez ("toque em X, toque em Y e clique em Continuar") e o contorno azul ficava
   no "Continuar": quem clicava no contorno ficava preso na mensagem de erro da tela.
   Aqui, depois que o guia é montado (v337), todo passo assim vira uma fila de passos de UM clique:
     1) um passo para cada botão/cartão a tocar, com o contorno azul NELE (o passo conclui quando a pessoa toca nele);
     2) um passo para cada campo a preencher que estava junto, com o contorno no rótulo do campo;
     3) o passo original fica por último, só com o botão final ("Agora clique em “Continuar”").
   Cada passo novo leva uma explicação própria (o porquê do passo original + o que aquele clique faz).
   Passos já escritos um a um (remuneração, senha, chefes) e passos dentro de outra janela (CRM) não mudam. */
(function(){'use strict';
if(window.__v380clique)return;window.__v380clique=true;
var VERBO=/(?:^|[\s,;(])(toque|clique|marque|aperte)\s+(?:de novo\s+)?(?:em|no|na|nos|nas)?\s*(?:o\s+|a\s+)?(?:cartão|botão|opção|filtro|aba|círculo|quadrado|passo|link)?\s*“([^”]{1,60})”/gi;
var L={};window.V380L=L;   /* passos de clique já feitos (por id) */
function T(f,d){try{return f()}catch(e){return d}}
function nrm0(x){return String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
function esc(s){return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")}
function cssDe(p){var u=(p.usa||[]).filter(function(s){return /button|label|(^|\s)a(\[|$|\s)|onclick|role/.test(s)});
  return (u.length?u.join(','):'')+(u.length?',':'')+'#main button,#main label,#main a,#main [onclick],#main [role=button],.modal.show button,body > .card button,[role=dialog] button,[role=dialog] label,#subnav a,#modalRoot button,#modalRoot label,.modal label,form label,form button'}
/* passos que tocam o MESMO botão em linhas diferentes: a fila é escrita à mão */
var DOCS='[data-a7doc]:not(:has(.bi-check-circle-fill)):not(:has(.bi-clock-fill)) button';
var OVR={cA7g:[{t:'Já tenho em papel',css:DOCS,faca:'No “Contrato”, toque em “Já tenho em papel”.',pq:'O contrato assinado em papel já existe: o sistema só registra que ele foi entregue.'},
               {t:'Já tenho em papel',css:DOCS,faca:'No “ASO” (o exame admissional), toque em “Já tenho em papel”.',pq:'O ASO é obrigatório antes do primeiro dia. Aqui ele também já está em papel.'},
               {t:'Dar prazo',css:DOCS,faca:'No “Termo de confidencialidade”, toque em “Dar prazo”.',pq:'O termo ainda vai ser assinado: “Dar prazo” marca uma data (15 dias) e o sistema lembra se vencer.'}]};
/* passos de formulário dentro da janela do CRM: um campo por passo, contorno no próprio campo (Bruno 26/12) */
function FE(id){return T(function(){var f=document.getElementById('crmFrame');return f&&f.contentDocument&&f.contentDocument.getElementById(id)},null)}
function iso(dd){var d=new Date();d.setDate(d.getDate()+dd);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
window.V380F=function(id,kind,v){var e=FE(id);if(!e)return false;
  if(kind==='data')return e.value===iso(v);
  if(kind==='opt'){var o=e.options&&e.options[e.selectedIndex];return !!o&&nrm0(o.text).indexOf(nrm0(v))===0}
  if(kind==='txt')return String(e.value||'').trim().length>=v;return false};
var FRM=window.V380FRM={c1p15:[
  ['i_data','data',-2,'Em “Data”, escolha anteontem (hoje − 2 dias).','A visita aconteceu há dois dias: a data pode ser mudada para registrar o que já foi feito.'],
  ['i_resp','opt','MARIANA COSTA','Em “Responsável (quem fez o contato)”, escolha MARIANA COSTA.','Quem fez a visita. É dela o histórico deste parceiro.'],
  ['i_tipo','opt','Presencial','Em “Tipo do contato”, escolha Presencial.','Foi uma visita ao escritório, não ligação nem WhatsApp.'],
  ['i_pessoa','opt','ARQ. HELENA PRADO','Em “Pessoa contatada”, escolha ARQ. HELENA PRADO.','A pessoa do escritório com quem a Mariana falou. A lista vem do cadastro do parceiro.'],
  ['i_res','opt','Receptivo','Em “Resultado”, escolha Receptivo.','Como a pessoa recebeu a visita. É o que mostra se o relacionamento está esquentando.'],
  ['i_resumo','txt',10,'Em “Resumo da ação”, escreva: Visita ao escritório Prado Arquitetura: Helena tem um cliente (residência em São Paulo) que quer áudio distribuído na sala.','O que foi feito e o resultado, em uma frase. Quem abrir o parceiro depois lê isto primeiro.'],
  ['i_etapa','opt','Encontro','Em “Fase da esteira”, escolha Encontro.','A esteira é o caminho do parceiro: convite → encontro → … Uma visita feita é a fase “Encontro”.'],
  ['i_acao','opt','Reunião no Escritório','Em “Ação / evento realizado”, escolha Reunião no Escritório.','O tipo de ação conta nos relatórios de quantas reuniões cada vendedor fez.'],
  ['i_status','opt','Em aquecimento','Em “Status do relacionamento”, escolha Em aquecimento.','O escritório já trouxe um cliente: o relacionamento saiu de “A contatar”.'],
  ['i_status_just','txt',5,'Em “Justificativa da mudança de status”, escreva: Primeira visita: escritório receptivo, já trouxe um cliente.','Toda mudança de status leva o motivo, para o gestor entender sem perguntar.'],
  ['i_pdata','data',5,'Em “Data da próxima ação”, escolha daqui a 5 dias.','Todo contato termina com a próxima ação marcada: é ela que vira tarefa na agenda.'],
  ['i_presp','opt','MARIANA COSTA','Em “Responsável pela próxima ação”, escolha MARIANA COSTA.','Quem vai fazer a próxima ação recebe a tarefa.'],
  ['i_sug','txt',5,'Em “Sugestão de ação”, escreva: Agendar reunião na TAAG.','O que fazer na próxima ação. Aparece na tarefa da Mariana.']]};
/* formulários longos numa tela só (Bruno 26/12: "make it easy"): um campo por passo */
var CAMPOS={c1p18:1,c4p24:1};
/* telas que abrem por cima de qualquer tela (janela do CRM): o passo não manda voltar ao menu */
var SEMTELA={c1p18a:1,c1p18:1};
/* campo que o checklist não confere (ok:null): vale quando o controle ao lado do rótulo tem valor */
window.V380V=function(orig,k){return T(function(){var c=(GUIA._camposDe(orig)||[])[k];if(!c)return false;if(c.ok===true)return true;if(c.ok===false)return false;
  var P=GUIA_CAPS.find(function(x){return (x.passos||[]).some(function(y){return y.id===orig})});var q=P&&P.passos.find(function(y){return y.id===orig});var d=q&&(q.__v380dig||q.digite||[])[k];if(!d)return false;
  var w=nrm0(d.campo);var labs=[].slice.call(document.querySelectorAll('.modal.show label,#crmModal label,[role=dialog] label,#modalRoot label,#main label')).filter(function(l){return l.offsetParent});var lab=labs.find(function(l){return nrm0(l.innerText)===w})||labs.find(function(l){return nrm0(l.innerText).indexOf(w)===0});
  if(!lab)return false;var e=lab.control||lab.querySelector('input,select,textarea')||(lab.parentElement&&lab.parentElement.querySelector('input,select,textarea'));
  if(!e)return false;var v=String(e.value||'').trim();if(!v)return false;
  if(e.type==='date'){var t=nrm0(d.valor),off=/anteontem/.test(t)?-2:/ontem/.test(t)?-1:/amanh/.test(t)?1:/hoje/.test(t)?0:null;var m=t.match(/daqui a (\d+)/);if(m)off=+m[1];
    if(off!=null&&!/ja vem/.test(t))return v===iso(off)}
  return true},false)};
/* a frase do pedido que fala daquele botão (ex.: "Em “Camiseta”, toque em “M”") */
function frase(faca,t){var pecas=String(faca).split(/(?<=[.!?])\s+|;\s*|\s+Depois\s+/);var f=pecas.find(function(x){return x.indexOf('“'+t+'”')>=0})||'';
  var i=f.indexOf('“'+t+'”');if(i<0)return '';f=f.slice(0,i+t.length+2);
  var j=f.search(/(toque|clique|marque|aperte)[^“]*“[^”]*”$/i);var pre=j>0?f.slice(0,j):'';
  var ctx=(pre.match(/((?:Em|No|Na|Nos|Nas)\s+“[^”]+”[^,]*,\s*)$/)||[])[1]||'';var acao=j>=0?f.slice(j):f;
  acao=acao.charAt(0).toUpperCase()+acao.slice(1);return (ctx?ctx+acao.charAt(0).toLowerCase()+acao.slice(1):acao).replace(/\s+/g,' ').trim()+'.'}
function quebra(p){
  if(!p||p.__v380||!p.alvo||p.alvo.frame||p.alvo.el)return null;
  if(OVR[p.id])return {ovr:OVR[p.id],dig:[],fim:String(p.alvo.texto||'').trim()};
  if(/#subnav|\.rail|#rail/.test(String(p.alvo.css||''))||/^No menu da esquerda/i.test(String(p.faca||'')))return null;   /* navegação: o guia já aponta o menu */
  var fim=String(p.alvo.texto||'').trim();var faca=String(p.faca||'');
  if(!fim){var qs=faca.match(/“[^”]+”/g)||[];var ult=qs.length?qs[qs.length-1].slice(1,-1):'';if(ult&&new RegExp('clique em “'+ult.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'”\\.?\\s*$').test(faca.trim()))fim=ult}var alvos=[],m,vistos={};VERBO.lastIndex=0;
  var semAlt=faca.replace(/\([^)]*\)/g,' ').replace(/(^|[.;]\s*)Se [^.;]*[.;]?/g,' ');   /* "(Se a escada fechou, clique de novo…)" é alternativa, não passo */
  var nrm=function(x){return String(x).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,' ').trim()};
  var mesmo=function(a,b){a=nrm(a);b=nrm(b);return !!a&&!!b&&(a.indexOf(b)>=0||b.indexOf(a)>=0)};
  while((m=VERBO.exec(semAlt))){var t=m[2].trim();if(!t||mesmo(t,fim))continue;if(/^(Me mostre onde|Entendi|Capítulos|Vi ✓|Vi)$/.test(t))continue;
    if(vistos[t]){return {dup:t}}vistos[t]=1;alvos.push(t)}
  var dig=p.digite||[];
  if(!alvos.length&&!(CAMPOS[p.id]&&dig.length>=2))return null;   /* só campos: o checklist do guia mostra campo por campo; formulários longos (CAMPOS) viram um campo por passo */
  /* o botão final só conta como passo separado quando o pedido fala dele (ex.: "… e clique em “Continuar”") */
  var falaFim=!!fim&&new RegExp('“'+fim.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(semAlt);
  if(alvos.length===1&&!falaFim)return null;
  if(!alvos.length&&!falaFim)return null;
  return {alvos:alvos,dig:dig,fim:fim}}
function monta(){
  var caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!window.__v337ok)return false;if(caps.__v380)return true;
  var rel=[];
  caps.forEach(function(c){var novos=[];(c.passos||[]).forEach(function(p){var q=quebra(p);
    if(FRM[p.id]&&!p.__v380){var orig0='('+(typeof p.pronto==='string'?p.pronto:'false')+')';
      FRM[p.id].forEach(function(r,k){var vv=typeof r[2]==='number'?r[2]:"'"+esc(r[2])+"'";
        novos.push({id:p.id+'_f'+(k+1),__v380:true,secao:p.secao,tela:p.tela,ir:k?undefined:p.ir,irAbre:p.irAbre,menu:p.menu,usa:p.usa,faca:r[3]+' O contorno azul mostra o campo.',digite:[],semGuarda:true,
          alvo:{css:'#'+r[0],texto:'',frame:p.alvo.frame,exato:true},porque:(k===0&&p.porque?p.porque+' ':'')+r[4],pronto:"V380F('"+r[0]+"','"+r[1]+"',"+vv+")||"+orig0})});
      p.__v380=true;p.__v380faca=p.faca;p.faca='Agora clique em “'+(p.alvo.texto||'Salvar')+'”. (Os campos acima já estão preenchidos.)';p.digite=[];novos.push(p);return}
    if(!q||q.dup){if(q&&q.dup)rel.push(p.id+': “'+q.dup+'” aparece duas vezes');novos.push(p);return}
    var orig='('+(typeof p.pronto==='string'?p.pronto:'false')+')';var css=cssDe(p);var pq=p.porque||'';
    var fonte=p.__v380faca||p.faca,low=String(fonte).toLowerCase();
    var lista=q.ovr||q.alvos.map(function(t){return {t:t,css:css,faca:frase(fonte,t)||('Toque em “'+t+'”.'),pos:low.indexOf('“'+t.toLowerCase())}});
    var acoes=lista.map(function(o){return {k:'c',o:o,pos:o.pos==null?0:o.pos}});
    q.dig.forEach(function(d,k){var w=nrm0(d.campo).split(' ').filter(function(x){return x.length>3})[0]||'';var ps=w?nrm0(fonte).indexOf(w):-1;acoes.push({k:'d',d:d,i:k,pos:ps<0?1e6+k:ps})});
    if(!q.ovr)acoes.sort(function(x,y){return x.pos-y.pos});
    var nc=0,nd=0;
    acoes.forEach(function(a){
      if(a.k==='c'){var o=a.o,k=nc++,id=p.id+'_c'+(k+1),t=o.t;
        novos.push({id:id,__v380:true,secao:p.secao,tela:p.tela,ir:novos.length&&k?undefined:p.ir,irAbre:p.irAbre,menu:p.menu,usa:p.usa,
          faca:o.faca+' O contorno azul mostra onde.',digite:[],
          alvo:{css:o.css,texto:t,frame:null,exato:true,igual:true},alt:p.alt,
          porque:o.pq||((k===0&&nd===0?pq+(pq?' ':''):'')+'Este passo é só tocar em “'+t+'”; o guia avança sozinho quando você toca.'),
          pronto:"!!(window.V380L&&V380L['"+id+"'])||"+orig})}
      else{var d=a.d,k2=a.i,id2=p.id+'_d'+(nd+1);nd++;
        novos.push({id:id2,__v380:true,secao:p.secao,tela:p.tela,menu:p.menu,usa:p.usa,
          faca:'Em “'+d.campo+'”, '+(/hoje|ontem|amanh|daqui|já vem/i.test(d.valor)?'escolha '+d.valor:'preencha: '+d.valor)+'.',digite:[d],semGuarda:true,
          alvo:{css:'label,.form-label,.sub,h6,b',texto:d.campo,frame:null},
          porque:(nc===0&&nd===1?pq+(pq?' ':''):'')+'Um campo por vez: quando o valor estiver certo, o guia avança sozinho.',
          pronto:"V380V('"+esc(p.id)+"',"+k2+")||!!(window.V380L&&V380L['"+id2+"'])||"+orig})}});
    p.__v380=true;p.__v380faca=p.faca;p.__v380dig=p.digite;
    if(q.fim)p.faca='Agora clique em “'+q.fim+'”.'+(q.dig.length?' (Os campos acima já estão preenchidos.)':'');
    novos.push(p)});
    novos.forEach(function(x){var b=String(x.id).replace(/_[cdf]\d+$/,'');if(SEMTELA[b])delete x.tela});
    c.passos=novos});
  caps.__v380=true;if(rel.length)console.warn('v380: passos com o mesmo botão duas vezes (não divididos):',rel.join(' · '));
  window.V380REL=rel;T(function(){GUIA._redesenha()});return true}
/* conclui o passo de clique quando a pessoa toca no que está contornado */
window.addEventListener('click',function(ev){T(function(){
  if(!window.GUIA||!window.GUIA_CAPS)return;var st=GUIA.estado();if(!st||!st.on)return;var c=GUIA_CAPS[st.cap];var p=c&&c.passos&&c.passos[st.passo];
  if(!p||!p.__v380||!/_c\d+$/.test(p.id))return;var t=ev.target;if(!t||!t.closest)return;
  /* vale qualquer elemento do mesmo tipo com o mesmo texto (a tela pode ter duas cópias do mesmo menu) */
  var ct=T(function(){return t.closest(p.alvo.css)||t.closest('a,button,label,[onclick],[role=button]')},null);var nn=function(x){return String(x||'').replace(/\s+/g,' ').trim().toLowerCase()};
  var h=GUIA._acha(p.alvo);var K='a,button,label,[onclick],[role=button],input,select,.card,tr';var hk=h&&h.el&&(h.el.closest(K)||h.el),tk=t.closest(K)||t;
  var ok=(h&&h.el&&(h.el===t||h.el.contains(t)||t.contains(h.el)||hk===tk||hk.contains(tk)||tk.contains(hk)))||(ct&&(function(a,b){return a===b||(a.indexOf(b)>=0&&a.length<=b.length+6)})(nn(ct.innerText||ct.value),nn(p.alvo.texto)));
  if(ok){L[p.id]=1;setTimeout(function(){T(function(){GUIA.segue()})},250)}})},true);
/* campo preenchido que o checklist não confere (ex.: data "hoje"): conclui ao mudar o valor */
window.addEventListener('change',function(ev){T(function(){var st=GUIA.estado();var c=GUIA_CAPS[st.cap];var p=c&&c.passos&&c.passos[st.passo];
  if(!p||!p.__v380||!/_d\d+$/.test(p.id))return;var d=(p.digite||[])[0];if(!d)return;var t=ev.target;
  if(t&&(t.value||'')!==''&&/hoje/i.test(d.valor)&&t.type==='date'){L[p.id]=1;setTimeout(function(){T(function(){GUIA.segue()})},250)}})},true);
var n=0,tm=setInterval(function(){if(monta()||++n>600)clearInterval(tm)},200);
window.V380=true;
})();
