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
  if(!alvos.length)return null;               /* só campos: o checklist do guia já mostra campo por campo */
  /* o botão final só conta como passo separado quando o pedido fala dele (ex.: "… e clique em “Continuar”") */
  var falaFim=!!fim&&new RegExp('“'+fim.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(semAlt);
  if(alvos.length===1&&!falaFim)return null;
  return {alvos:alvos,dig:dig,fim:fim}}
function monta(){
  var caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!window.__v337ok)return false;if(caps.__v380)return true;
  var rel=[];
  caps.forEach(function(c){var novos=[];(c.passos||[]).forEach(function(p){var q=quebra(p);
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
          faca:'Em “'+d.campo+'”, '+(/hoje/i.test(d.valor)?'escolha '+d.valor:'escreva '+d.valor)+'.',digite:[d],semGuarda:true,
          alvo:{css:'label,.form-label,.sub,h6,b',texto:d.campo,frame:null},
          porque:(nc===0&&nd===1?pq+(pq?' ':''):'')+'Um campo por vez: quando o valor estiver certo, o guia avança sozinho.',
          pronto:"(((GUIA._camposDe('"+esc(p.id)+"')||[])["+k2+"])||{}).ok===true||!!(window.V380L&&V380L['"+id2+"'])||"+orig})}});
    p.__v380=true;p.__v380faca=p.faca;
    if(q.fim)p.faca='Agora clique em “'+q.fim+'”.'+(q.dig.length?' (Os campos acima já estão preenchidos.)':'');
    novos.push(p)});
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
