/* =====================================================================================================
   v356 · TAAG CARE: O TÉCNICO DO CARD É UMA PESSOA DA BASE (auditoria, 22/12/2026)
   Os cards antigos (planilha CONTROLE_DE_AT) traziam só o primeiro nome do técnico ("Murillo", 140 visitas). Em 22/12 o
   Bruno confirmou quem é cada um e os cards passaram a ter o nome da pessoa da Base (Murillo Dener, Danilo Koga, Fabio
   Pereira Brides, Fernando Santana, Raphael Morales, Renan Eugênio, Rane Silva, David Silva). Quem não dá para saber ficou
   como "Nome ?" (regra dele: na dúvida, o nome com um ponto de interrogação). Desfazer: undo/2026-12-22-tecnicos-e-planos-taag-care.txt.
   Esta camada faz a lista de técnicos (filtros, custo técnico, relatórios) incluir toda pessoa da Base que aparece num card —
   antes ela só tinha os usuários da Central + os técnicos de campo, e o Murillo Dener ficava de fora.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v356tec)return;window.__v356tec=true;
function liga(){
  if(typeof COP==='undefined'||!COP.pos||typeof COP.pos.tecOpts!=='function'||typeof S==='undefined')return false;
  if(COP.pos.tecOpts.__v356)return true;
  const antes=COP.pos.tecOpts;
  const nova=function(){
    const base=antes.apply(this,arguments)||[];
    try{
      const pessoas=new Set((S.db.pessoas||[]).map(p=>p&&p.nome).filter(Boolean));
      const nosCards=new Set();(S.db.at_atendimentos||[]).forEach(c=>(c.technicians||[]).forEach(t=>{if(pessoas.has(t))nosCards.add(t)}));
      return [...new Set([...base,...nosCards])].sort((a,b)=>a.localeCompare(b));
    }catch(e){return base}
  };
  nova.__v356=true;COP.pos.tecOpts=nova;return true}
liga();setInterval(liga,1000);
})();
