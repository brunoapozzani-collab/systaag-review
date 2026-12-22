/* v348 · REGRAS DA VENDA QUE A AUDITORIA ACHOU (21/12/2026 — auditoria completa, laço "a venda atravessa os 4 departamentos")
   O laço refeito com uma proposta de teste mostrou duas portas abertas no motor:
     · "Aprovar" (gerente/financeiro) aprovava uma proposta que NUNCA foi enviada para aprovação — até um rascunho vazio
       virava "aprovada". Agora só se aprova o que está "aguardando aprovação" (a mesma regra do Assinar).
     · "Confirmar venda" numa proposta que não foi vendida quebrava com erro técnico (plano_pag). Agora responde em português. */
(function(){
'use strict';
if(window.__v348venda)return;window.__v348venda=true;
const Err=m=>{try{return new RuleError(m)}catch(e){return new Error(m)}};
const VENDIDA=['vendida','em_obra','concluida'];
function liga(){
  if(typeof A==='undefined')return false;
  const ap=A.aprovarInterno;
  if(typeof ap==='function'&&!ap.__v348){
    const g=function(pr){const p=get('propostas',pr);if(!p)throw Err('Proposta não encontrada.');
      if(!p.aprov||p.aprov.status!=='aguardando')throw Err('Só uma proposta aguardando aprovação pode ser aprovada — envie para aprovação antes.');
      return ap.apply(this,arguments)};
    Object.keys(ap).forEach(k=>{try{g[k]=ap[k]}catch(e){}});g.__v348=true;A.aprovarInterno=g}
  const cv=A.confirmarVenda;
  if(typeof cv==='function'&&!cv.__v348){
    const g=function(pr){const p=get('propostas',pr);if(!p)throw Err('Proposta não encontrada.');
      if(!VENDIDA.includes(p.estado))throw Err('Só uma proposta vendida pode ter a venda confirmada pelo Financeiro.');
      return cv.apply(this,arguments)};
    Object.keys(cv).forEach(k=>{try{g[k]=cv[k]}catch(e){}});g.__v348=true;A.confirmarVenda=g}
  return true}
liga();setInterval(liga,1000); /* outras camadas re-embrulham o A depois de carregar: a regra volta por cima */
})();
