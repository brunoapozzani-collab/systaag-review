/* =====================================================================================================
   v301 · PROPOSTA DA FOCAL — desconto, frete (Correios), link de pagamento, taxa do cartão e DUAS margens (Bruno, 14/12/2026)
   Pedido: "whenever we send the proposal to the client we need to be able to give discounts … the form that the client
   signs is on the drive … make that the document … we need to know the cost of frete and make the cost go to the client …
   if the client pays via link they need to have access to it … the credit card fee goes under the Margem TAAG, which means
   two Margens TAAG: one to see if the proposal was healthy after all the costs, the second is the commission of the
   sales person after the credit card fee."
   Decisões dele (14/12): o documento é a folha "Proposta Comercial" da planilha da Focal (aba Proposta_FPBN); taxas = plano B
   da apresentação da maquininha (29/10), para maquininha e link; até 3× a taxa sai da margem, de 4× a 12× é repassada ao
   cliente; Margem 1 (saúde) = antes da taxa do cartão, Margem 2 (comissão) = depois da taxa, e o % do vendedor é sobre a
   Margem 2; frete = estimativa dos Correios, PAC e SEDEX, o cliente escolhe (SEDEX mais rápido; PAC mais lento, mais barato);
   pesos = das fichas da Focal/Naim, corrigíveis na Base.

   ── Uma fonte da verdade ──
   • Tudo fica NA PROPOSTA (S.db.propostas[…].focal_v): desconto, CEP, cotação do frete e a escolha, forma de pagamento,
     parcelas, link. O desconto é o p.ajuste de sempre (negativo) — o motor da margem (M.resumo / M.margemFrente) já o lê.
   • M.total(p) continua sendo a VENDA DOS PRODUTOS (depois do desconto): metas, Gestão e rentabilidade não mudam.
     Frete e acréscimo do cartão são REPASSES: entram no "Total a pagar" (documento e título do Financeiro), não na venda.
     Ponte na tela: Total a pagar = produtos − desconto + frete + seguro + acréscimo do cartão.
   • Seguro do transporte (17/12/2026, planilha "TAAG_Tabela_Fretes_Rev03 - FOCAL com seguro"): 0,5% do preço de cada produto,
     por cima do frete. A planilha usa o preço sugerido como "aproximação da NF"; aqui é o preço já com o desconto (o da NF) —
     sem desconto dá o mesmo número da planilha. "Se incluso no frete, usar 0%" = a caixa "seguro já incluso" da cotação digitada.
     É repasse, como o frete: não entra na venda nem na margem. Proposta enviada ou vendida antes disto não muda de total.
   • Margem 1 = Margem TAAG do motor (M.margemFrente). Margem 2 = Margem 1 − taxa do cartão que a loja absorve.
     As comissões (MF.base, lido pelo v290) passam a usar a Margem 2 nas propostas da Focal.
   • Taxas, até quantas parcelas a loja absorve, CEP de origem e embalagem: Base › Parâmetros financeiros (S.db.regras.focal_venda).
   • Peso e medidas: no produto (produto.frete), editado na Base; enquanto ninguém mexe, vale a ficha do fabricante (V301_PESOS).
   ===================================================================================================== */
(function(){'use strict';
if(window.V301)return;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object'||typeof A!=='object'||typeof M!=='object')return;
const W=window;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round((+v||0)*100+1e-7)/100;
const R$=v=>(v<-0.004?'−':'')+'R$ '+Math.abs(r2(v)).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const PC=(v,d)=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:d==null?1:d,maximumFractionDigits:d==null?1:d})+'%';
const N1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pn=s=>{if(typeof s==='number')return s;s=String(s==null?'':s).replace(/[R$\s%]/g,'');if(!s)return 0;if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s);return isFinite(v)?v:0};
const BR=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):(d||'');
const hojeISO=()=>T(()=>today(),new Date().toISOString().slice(0,10));
const dBR=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?m[3]+'/'+m[2]+'/'+m[1]:String(s||'')};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'');
const cepDig=s=>String(s||'').replace(/\D/g,'').slice(0,8);
const cepFmt=s=>{const d=cepDig(s);return d.length===8?d.slice(0,5)+'-'+d.slice(5):d};
const tela=()=>T(()=>route().k,'');
const aviso=(m,err)=>{try{toast(m,err)}catch(e){}};
const gestor=()=>T(()=>isGestor(),false)||T(()=>FS.isOwner(),false);
const veReais=()=>gestor(); /* regra de 03/12: Comercial vê só o %; R$ da margem fica com Gestão/Financeiro */
const VENDIDA=['vendida','em_obra','concluida'];
const fechada=p=>!!p&&(VENDIDA.includes(p.estado)||p.estado==='perdida'||p.estado==='cancelada');
const ehFocal=p=>!!p&&p.linha==='focal';

/* ───────────── parâmetros (Base › Parâmetros financeiros) ───────────── */
/* Da apresentação "Maquininha: decisão" (29/10/2026), plano B · Receba em 1 dia útil: débito 0,85% · crédito à vista 2,89% ·
   3× ≈ 4,3% (a confirmar) · 6× ≈ 6,50% · 12× até 12,40%. As outras parcelas não constam na apresentação: ficam entre os pontos
   conhecidos (linha reta) até alguém confirmar na tabela oficial — por isso aparecem marcadas "estimada". */
const PADRAO={cep_origem:'01442-000',absorve_ate:3,emb_peso_pct:15,emb_folga_cm:8,seguro_pct:0.5,lim_pac:4668.29,lim_sedex:39680.48,debito:0.85,
  credito:{1:2.89,2:3.6,3:4.3,4:5.03,5:5.77,6:6.5,7:7.48,8:8.47,9:9.45,10:10.43,11:11.42,12:12.4}};
const DA_APRESENTACAO={debito:1,1:1,3:1,6:1,12:1};
function cfg(){const g=(S.db.regras&&S.db.regras.focal_venda)||{};return Object.assign({},PADRAO,g,{credito:Object.assign({},PADRAO.credito,g.credito||{}),conf:g.conf||{}})}
const taxaDe=(meio,parc,c)=>meio==='credito'?(+c.credito[parc]||0):meio==='debito'?(+c.debito||0):0;
const alvoPct=()=>+T(()=>S.db.regras.margem_alvo,30)||30; /* verde = margem depois do desconto ≥ 30% (regra de 09/12) */
const corMg=mg=>mg==null?'':mg*100>=alvoPct()-1e-9?'ok':mg*100>=alvoPct()-5?'warn':'bad';

/* ───────────── a conta (uma função só: carrinho, proposta, documento, Financeiro) ───────────── */
/* o={sub,m1,desc_tipo,desc_val,frete,seguro,meio,parc,tx?,repassa?}  →  tudo o que as telas mostram */
function conta(o){const c=cfg();const sub=r2(o.sub);
  let desc=o.desc_tipo==='rs'?(+o.desc_val||0):sub*(+o.desc_val||0)/100;desc=r2(Math.min(Math.max(desc,0),sub));
  const prod=r2(sub-desc),frete=r2(Math.max(+o.frete||0,0)),seguro=r2(Math.max(+o.seguro||0,0)),base=r2(prod+frete+seguro);
  const parc=o.meio==='credito'?Math.min(12,Math.max(1,Math.round(+o.parc||1))):1;
  const tx=o.tx!=null?+o.tx:taxaDe(o.meio,parc,c);
  const repassa=o.repassa!=null?!!o.repassa:(o.meio==='credito'&&parc>(+c.absorve_ate||0)&&tx>0);
  const total=repassa?r2(base/(1-tx/100)):base;const acresc=r2(total-base);
  const taxa=repassa?acresc:r2(total*tx/100);const taxaLoja=repassa?0:taxa;
  const m1=o.m1==null?null:r2(o.m1),m2=m1==null?null:r2(m1-taxaLoja);
  return {sub,desc,descPct:sub?desc/sub*100:0,prod,frete,seguro,base,meio:o.meio,parc,tx,repassa,total,acresc,taxa,taxaLoja,
    parcela:r2(total/parc),m1,m2,mg1:m1==null||!prod?null:m1/prod,mg2:m2==null||!prod?null:m2/prod}}

/* ───────────── estado: no carrinho (S.fv) ou na proposta (p.focal_v) ───────────── */
const novo=()=>({dt:'pct',dv:0,cep:'',fr:null,meio:'credito',parc:1,via:'loja',link:'',seg:1});
function legado(p){const fe=p.fechamento||{};const m=String(fe.metodo||'');const sub=subDe(p);
  return Object.assign(novo(),{dt:'rs',dv:r2(Math.max(0,-(+p.ajuste||0))),meio:/pix/i.test(m)?'pix':/dinheiro/i.test(m)?'dinheiro':/d[ée]bito|maquininha/i.test(m)&&!/cr[ée]dito \d/i.test(m)&&!(+fe.parcelas>1)?'debito':'credito',parc:+fe.parcelas||1,_legado:true,_sub:sub,seg:p.estado==='rascunho'?1:0})}
function est(ctx){if(ctx==='cart'){if(!S.fv)S.fv=novo();return S.fv}const p=get('propostas',ctx);if(!p)return novo();return p.focal_v||legado(p)}
const entregaDe=ctx=>ctx==='cart'?(S.fent||'retirada'):(T(()=>get('propostas',ctx).entrega,'')||'retirada');
function itensDe(ctx){if(ctx==='cart')return Object.entries(S.cart||{}).map(([id,q])=>{const pr=get('produtos',id);return pr?{pr,qtd:+q||0,preco:+pr.preco||0,custo:+pr.custo||0}:null}).filter(Boolean);
  const p=get('propostas',ctx);return ((p&&p.blocos)||[]).flatMap(b=>(b.itens||[]).map(l=>{const pr=get('produtos',l.produto_id);return pr?{pr,qtd:+l.qtd||0,preco:+l.preco_unit||0,custo:+l.custo_unit||0,l}:null}).filter(Boolean))}
const subDe=p=>r2(T(()=>M.equip(p).venda,0)+T(()=>M.serv(p).venda,0));
const bonFocal=()=>+T(()=>W.bonifPara({linha:'focal'}),T(()=>S.db.regras.bonificacao_padrao,4.5))||0;
function freteVal(st,ent,chave){if(ent!=='entrega')return {v:0,pend:false,rot:''};const f=st.fr;if(!f||!f.esc)return {v:0,pend:true,rot:''};
  if(f.esc==='manual')return {v:r2(f.manual),pend:!(+f.manual>=0)||f.manual===''||f.manual==null,rot:'cotação digitada'};
  if(chave&&f.chave&&f.chave!==chave)return {v:0,pend:true,velho:true,rot:''};
  const q=f[f.esc];return q&&q.ok?{v:r2(q.valor),pend:false,rot:f.esc==='pac'?'PAC':'SEDEX',prazo:q.prazo}:{v:0,pend:true,rot:''}}
/* seguro do transporte, produto a produto: % (Base) do preço já com o desconto. fator = produtos com desconto ÷ tabela */
function segLigado(ctx,st){if(ctx==='cart')return true;const p=get('propostas',ctx);if(!p)return false;if(fechada(p))return !!st.cong&&+st.cong.seg>0;/* só a venda feita fica congelada — uma venda recusada (falta aprovação) não */return !!st.seg||p.estado==='rascunho'}
function seguroDe(ctx,st,ent,fator){const z={v:0,pct:0,linhas:[],base:0,incl:false,fora:false};if(ent!=='entrega')return z;
  if(st.fr&&st.fr.esc==='manual'&&st.fr.segInc)return Object.assign(z,{incl:true});if(!segLigado(ctx,st))return Object.assign(z,{fora:true});
  const pct=ctx!=='cart'&&fechada(get('propostas',ctx))?+st.cong.seg:+cfg().seguro_pct||0;
  const linhas=itensDe(ctx).filter(i=>i.qtd>0&&i.preco>0&&!T(()=>i.pr.servico||/^servi/i.test(i.pr.categoria||''),false)).map(i=>{const un=r2(i.preco*fator);return {nome:String(i.pr.nome||'').split(' — ')[0],qtd:i.qtd,un,seg:r2(r2(un*pct/100)*i.qtd)}});
  return Object.assign(z,{pct,linhas,base:r2(linhas.reduce((a,l)=>a+l.un*l.qtd,0)),v:r2(linhas.reduce((a,l)=>a+l.seg,0))})}
/* a conta de um contexto: carrinho (margem pela mesma fórmula do Resumo do Excel) ou proposta (margem do motor) */
function contaCtx(ctx){const st=est(ctx),ent=entregaDe(ctx);const ch=chaveVol(ctx,st);const fv=freteVal(st,ent,ch);
  let sub,m1;
  if(ctx==='cart'){const its=itensDe('cart');sub=its.reduce((a,i)=>a+i.preco*i.qtd,0);const custo=its.reduce((a,i)=>a+i.custo*i.qtd,0);
    const c0=conta({sub,desc_tipo:st.dt,desc_val:st.dv});const imp=+T(()=>S.db.regras.imp_equip,11.61)||0;m1=c0.prod-custo-c0.prod*imp/100-c0.prod*bonFocal()/100}
  else{const p=get('propostas',ctx);sub=subDe(p);m1=T(()=>{const X=M.margemFrente(p);return X&&X.t&&X.fonte!=='sem'?X.t.margem:null},null);if(m1==null)m1=T(()=>M.resumo(p).margem,null)}
  const cg=st.cong||{};const c1=conta({sub,desc_tipo:st.dt,desc_val:st.dv});const sg=seguroDe(ctx,st,ent,sub?c1.prod/sub:1);
  const c=conta({sub,m1,desc_tipo:st.dt,desc_val:st.dv,frete:fv.v,seguro:sg.v,meio:st.meio,parc:st.parc,tx:cg.tx,repassa:cg.repassa});
  c.fretePend=fv.pend;c.freteVelho=!!fv.velho;c.freteRot=fv.rot;c.fretePrazo=fv.prazo;c.ent=ent;c.st=st;c.seg=sg;return c}
const contaP=p=>contaCtx(p.id);

/* ───────────── peso e medidas (produto.frete › ficha do fabricante) ───────────── */
const chaveProd=pr=>norm(String(pr.nome||'').split(' — ')[0]);
function pesoDe(pr){if(!pr)return null;const o=pr.frete;if(o&&+o.kg>0)return {kg:+o.kg,a:+o.a||0,l:+o.l||0,p:+o.p||0,fonte:'Base',base:true};
  const D=W.V301_PESOS||{},AL=W.V301_PESOS_ALIAS||{};const k=chaveProd(pr);const d=D[k]||D[AL[k]]||D[norm(pr.apelido)]||null;return d&&+d.kg>0?{kg:+d.kg,a:+d.a||0,l:+d.l||0,p:+d.p||0,fonte:d.f||'ficha do fabricante',conj:!!d.c}:null}
function volumes(ctx){const c=cfg();const vols=[],sem=[];itensDe(ctx).forEach(it=>{if(!(it.qtd>0))return;if(T(()=>it.pr.servico||/^servi/i.test(it.pr.categoria||''),false))return;
    const w=pesoDe(it.pr);if(!w||!(w.a>0&&w.l>0&&w.p>0)){sem.push(it.pr);return}
    vols.push({pid:it.pr.id,nome:String(it.pr.nome||'').split(' — ')[0],qtd:it.qtd,peso:r2(w.kg*(1+(+c.emb_peso_pct||0)/100)),alt:Math.ceil(w.a+(+c.emb_folga_cm||0)),larg:Math.ceil(w.l+(+c.emb_folga_cm||0)),comp:Math.ceil(w.p+(+c.emb_folga_cm||0))})});
  return {vols,sem,nvol:vols.reduce((a,v)=>a+v.qtd,0),peso:r2(vols.reduce((a,v)=>a+v.peso*v.qtd,0))}}
function chaveVol(ctx,st){const V=volumes(ctx);return cepDig(st.cep)+'|'+V.vols.map(v=>v.pid+'x'+v.qtd+':'+v.peso+':'+v.alt+'.'+v.larg+'.'+v.comp).join(',')+'|'+V.sem.length}
function foraLimite(V){const f=V.vols.find(v=>v.peso>30||Math.max(v.alt,v.larg,v.comp)>100||v.alt+v.larg+v.comp>200);return f?f.nome+(f.peso>30?' pesa '+N1(f.peso)+' kg embalado (limite 30 kg)':' é maior que a caixa aceita (100 cm por lado, 200 cm na soma)'):''}

/* ───────────── gravar ───────────── */
const rotPag=st=>st.meio==='pix'?'PIX':st.meio==='dinheiro'?'Dinheiro':st.meio==='debito'?'Cartão de débito':'Cartão de crédito';
function aplicaP(p,motivo){const st=p.focal_v;if(!st)return;const sub=subDe(p);const c0=conta({sub,desc_tipo:st.dt,desc_val:st.dv});
  p.ajuste=c0.desc?-c0.desc:0;const fe=p.fechamento=p.fechamento||{};const parc=st.meio==='credito'?(+st.parc||1):1;
  fe.metodo=rotPag(st)+(st.via==='link'&&st.meio!=='dinheiro'?' · link de pagamento':'');fe.parcelas=parc;fe.forma=parc>1?'Parcelado':'À vista';fe.sinal_pct=0;
  put('propostas',p,motivo||'Focal: desconto, frete e pagamento')}
function set(ctx,k,v){const cart=ctx==='cart';let p=null,st;
  if(cart)st=est('cart');else{p=get('propostas',ctx);if(!p)return;if(fechada(p)&&k!=='link'){aviso('Proposta já fechada: só o link de pagamento pode mudar.',true);return}st=p.focal_v?p.focal_v:(()=>{const l=legado(p);delete l._legado;delete l._sub;return l})();p.focal_v=st}
  if(['cep','esc','manual','ent','seg','segInc'].includes(k))st.seg=1;/* mexeu no envio: o seguro passa a valer */
  const sub=cart?itensDe('cart').reduce((a,i)=>a+i.preco*i.qtd,0):subDe(p);
  if(k==='dt'){if(v!==st.dt){const c0=conta({sub,desc_tipo:st.dt,desc_val:st.dv});st.dv=v==='rs'?c0.desc:r2(c0.descPct);st.dt=v}}
  else if(k==='dv'){let n=Math.max(0,pn(v));if(st.dt==='pct')n=Math.min(n,100);else n=Math.min(n,sub);st.dv=r2(n)}
  else if(k==='cep'){st.cep=cepFmt(v)}
  else if(k==='esc'){st.fr=st.fr||{};st.fr.esc=v}
  else if(k==='manual'){st.fr=st.fr||{};st.fr.manual=String(v).trim()===''?'':r2(Math.max(0,pn(v)));st.fr.esc='manual'}
  else if(k==='segInc'){st.fr=st.fr||{};st.fr.segInc=!!v}
  else if(k==='meio'){st.meio=v;if(v!=='credito')st.parc=1;if(v==='dinheiro')st.via='loja'}
  else if(k==='parc'){st.parc=Math.min(12,Math.max(1,Math.round(+v||1)))}
  else if(k==='via'){st.via=v}
  else if(k==='link'){const s=String(v||'').trim();if(s&&!/^https:\/\//i.test(s)){aviso('O link de pagamento precisa começar com https://',true);return}st.link=s}
  else if(k==='ent'){if(cart)S.fent=v;else p.entrega=v}
  if(cart){sincroniza();T(()=>render())}else{T(()=>run(()=>aplicaP(p),'Salvo'));T(()=>render())}}
/* o carrinho antigo lê S.fpag/S.fparc — ficam iguais ao que foi escolhido aqui */
function sincroniza(){const st=est('cart');S.fpag=st.meio==='pix'?'pix':st.meio==='dinheiro'?'dinheiro':st.meio==='debito'?'maquininha':'cartao';S.fparc=st.meio==='credito'?(+st.parc||1):1}

/* ───────────── frete: a calculadora pública dos Correios, pelo servidor (/api/frete-correios) ───────────── */
let BUSCANDO=null;
async function calcularFrete(ctx){const st=est(ctx);const cep=cepDig(st.cep);if(cep.length!==8){aviso('Digite o CEP de entrega com 8 números.',true);return}
  const V=volumes(ctx);if(!V.vols.length){aviso('Nenhum produto com peso e medidas — digite o valor do frete.',true);return}
  const fora=foraLimite(V);const p=ctx==='cart'?null:get('propostas',ctx);if(p&&!p.focal_v){set(ctx,'cep',st.cep)}const s2=est(ctx);s2.seg=1;
  s2.fr=Object.assign({},s2.fr||{},{chave:chaveVol(ctx,s2),peso:V.peso,nvol:V.nvol,sem:V.sem.length,quando:new Date().toISOString(),pac:null,sedex:null,erro:'',fora:''});
  if(fora){s2.fr.fora=fora;if(s2.fr.esc!=='manual')s2.fr.esc='';if(p)aplicaP(p);T(()=>render());return}
  BUSCANDO=ctx;T(()=>render());
  try{const r=await fetch('/api/frete-correios',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cepDestino:cep,cepOrigem:cepDig(cfg().cep_origem),volumes:V.vols.map(v=>({peso:v.peso,alt:v.alt,larg:v.larg,comp:v.comp,qtd:v.qtd}))})});
    const j=r.ok?await r.json():null;if(!j)throw new Error('sem resposta');
    if(j.foraDoLimite){s2.fr.fora=j.erro||'acima do limite dos Correios'}else{s2.fr.pac=j.pac||null;s2.fr.sedex=j.sedex||null;if(!j.ok)s2.fr.erro=j.erro||'os Correios não responderam'}
  }catch(e){s2.fr.erro='não deu para consultar os Correios agora'}
  BUSCANDO=null;const okP=s2.fr.pac&&s2.fr.pac.ok,okS=s2.fr.sedex&&s2.fr.sedex.ok;
  if(s2.fr.esc==='pac'&&!okP||s2.fr.esc==='sedex'&&!okS)s2.fr.esc='';
  if(p){p.focal_v=s2;T(()=>run(()=>aplicaP(p,'Focal: frete cotado nos Correios'),okP||okS?'Frete cotado':''))}T(()=>render())}

/* ───────────── desenho ───────────── */
const CSS=`.v301 .lb{font-size:11px;letter-spacing:.1em;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:6px}
.v301 .seg{display:inline-flex;border:1px solid var(--bd,#e2e8f0);border-radius:10px;overflow:hidden}.v301 .seg button{border:0;background:transparent;padding:6px 14px;font-weight:600;font-size:13px;color:inherit;min-height:36px}
.v301 .seg button.on{background:#0b1220;color:#fff}.v301 .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.v301 .tl{border:1px solid var(--bd,#e2e8f0);border-radius:12px;padding:10px 12px;background:var(--card,#fff);text-align:left;cursor:pointer;color:inherit;min-height:44px;width:100%}
.v301 .tl.on{border-color:#0d6efd;background:rgba(13,110,253,.07);box-shadow:0 0 0 1px #0d6efd inset}.v301 .tl b{display:block;font-size:13.5px}.v301 .tl span{display:block;font-size:11.5px;color:#64748b}
.v301 .tl span.warn{color:#b45309}.v301 .tl .pr{font-size:18px;font-weight:800;color:inherit}.v301 .ln{display:flex;justify-content:space-between;gap:12px;padding:3px 0;font-size:13.5px}.v301 .ln.tt{font-size:19px;font-weight:800;border-top:1px solid var(--bd,#e2e8f0);margin-top:6px;padding-top:8px}
.v301 .ln .neg{color:#198754}.v301 .mg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.v301 .mgt{border-radius:12px;padding:10px 12px;border:1px solid var(--bd,#e2e8f0)}
.v301 .mgt .l{font-size:10.5px;letter-spacing:.08em;font-weight:700;color:#64748b;text-transform:uppercase}.v301 .mgt .v{font-size:24px;font-weight:800;line-height:1.15}.v301 .mgt .s{font-size:11.5px;color:#64748b}
.v301 .ok{color:#16a34a}.v301 .warn{color:#d97706}.v301 .bad{color:#dc2626}.v301 .nota{font-size:12px;color:#64748b;margin-top:6px}.v301 .al{font-size:12.5px;border-radius:10px;padding:8px 10px;background:#fef3c7;color:#7c4a03;margin-top:8px}
.v301 .so{font-size:10.5px;letter-spacing:.08em;font-weight:700;color:#64748b;text-transform:uppercase;margin-top:12px}.v301 input.form-control{max-width:220px}
.v301sec{border-top:1px solid var(--bd,#e2e8f0);margin-top:14px;padding-top:12px}.v301sec:first-of-type{border-top:0;margin-top:0;padding-top:0}
#v301dr{position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,.45);display:flex;justify-content:flex-end}#v301dr .pn{width:min(760px,100%);height:100%;background:var(--card,#fff);color:inherit;overflow:auto;padding:18px 20px}
#v301dr table{width:100%;border-collapse:collapse;font-size:12.5px}#v301dr th{font-size:10.5px;letter-spacing:.06em;color:#64748b;text-transform:uppercase;text-align:left;padding:6px 4px;border-bottom:1px solid var(--bd,#e2e8f0);position:sticky;top:0;background:var(--card,#fff)}
#v301dr td{padding:5px 4px;border-bottom:1px solid rgba(127,127,127,.15);vertical-align:middle}#v301dr input.n{width:70px}`;
function css(){if(document.getElementById('v301css'))return;const s=document.createElement('style');s.id='v301css';s.textContent=CSS;document.head.appendChild(s)}
const J=ctx=>E(JSON.stringify(ctx));
const tr=bool=>bool?'':'disabled';

function secDesconto(ctx,c,ed){const st=c.st;const val=st.dt==='pct'?N1(st.dv):r2(st.dv).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  return `<div class="lb">Desconto para o cliente</div><div class="d-flex align-items-center gap-2 flex-wrap">
   <div class="seg" role="group" aria-label="Tipo de desconto"><button type="button" class="${st.dt==='pct'?'on':''}" ${tr(ed)} onclick="V301.set(${J(ctx)},'dt','pct')">%</button><button type="button" class="${st.dt==='rs'?'on':''}" ${tr(ed)} onclick="V301.set(${J(ctx)},'dt','rs')">R$</button></div>
   <input class="form-control form-control-sm text-end" style="width:120px" inputmode="decimal" aria-label="Desconto (${st.dt==='pct'?'%':'R$'})" value="${E(val)}" ${tr(ed)} onchange="V301.set(${J(ctx)},'dv',this.value)" onfocus="this.select()">
   <span style="font-size:13.5px">${c.desc?`= <b class="ok">−${R$(c.desc)}</b> <span class="sub">(${PC(c.descPct)} da tabela)</span>`:'<span class="sub">sem desconto</span>'}</span></div>`}

function secFrete(ctx,c,ed){const st=c.st,f=st.fr||{};const V=volumes(ctx);const ch=chaveVol(ctx,st);const velho=!!(f.chave&&f.chave!==ch&&(f.pac||f.sedex));
  if(c.ent!=='entrega')return '';
  const busc=BUSCANDO===ctx;const maior=Math.max(0,...c.seg.linhas.map(l=>l.un)),lim={pac:+cfg().lim_pac||0,sedex:+cfg().lim_sedex||0};const op=(k,nome,dica)=>{const q=f[k];if(!q)return '';if(!q.ok)return `<div class="tl" style="cursor:default;opacity:.75"><b>${nome}</b><span>não disponível: ${E(q.erro||'sem cotação')}</span></div>`;
    return `<button type="button" class="tl ${f.esc===k&&!velho?'on':''}" ${tr(ed&&!velho)} aria-pressed="${f.esc===k&&!velho}" onclick="V301.set(${J(ctx)},'esc','${k}')"><b>${nome}</b><span class="pr">${R$(q.valor)}</span><span>${q.prazo?q.prazo+(q.prazo===1?' dia útil':' dias úteis')+' · ':''}${dica}</span>${lim[k]&&maior>lim[k]?`<span class="warn">Correios cobrem até ${R$(lim[k])} por volume</span>`:''}</button>`};
  const semTxt=V.sem.length?`<div class="al">Sem peso e medidas na Base: <b>${V.sem.slice(0,4).map(p=>E(String(p.nome).split(' — ')[0])).join(', ')}${V.sem.length>4?' e mais '+(V.sem.length-4):''}</b> — ${V.vols.length?'a cotação abaixo não inclui '+(V.sem.length===1?'este item':'estes itens'):'digite o valor do frete'}. ${gestor()?`<a href="#/parametros" onclick="setTimeout(()=>V301.pesos(),400)">Preencher na Base</a>`:'Peça a um gestor para preencher na Base.'}</div>`:'';
  const cot=(f.pac||f.sedex)&&!f.fora?`<div class="tiles mt-2">${op('pac','PAC','mais lento, mais barato')}${op('sedex','SEDEX','mais rápido')}</div>
     ${velho?'<div class="al">Os itens ou o CEP mudaram depois da cotação — calcule de novo.</div>':''}
     <div class="nota">SEDEX chega mais rápido; PAC demora mais e custa menos — o cliente escolhe. ${f.nvol||0} volume(s), ${N1(f.peso)} kg com embalagem, saindo do CEP ${E(cfg().cep_origem)}${f.quando?' · cotado em '+BR(String(f.quando).slice(0,10)):''}. É uma estimativa dos Correios; o valor é confirmado na postagem.</div>`:'';
  const fora=f.fora?`<div class="al"><b>Não vai pelos Correios:</b> ${E(f.fora)}. Cote com a transportadora e digite o valor abaixo.</div>`:'';
  const erro=f.erro&&!f.fora?`<div class="al">${E(f.erro)} — abra a <a href="https://www2.correios.com.br/sistemas/precosPrazos/" target="_blank" rel="noopener">calculadora dos Correios</a> e digite o valor abaixo.</div>`:'';
  const man=f.esc==='manual'&&f.manual!==''&&f.manual!=null?r2(f.manual).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'';
  return `<div class="lb">Frete · quem paga é o cliente</div>
   <div class="d-flex align-items-center gap-2 flex-wrap"><label class="sub" for="v301cep${ctx==='cart'?'c':'p'}">CEP de entrega</label><input id="v301cep${ctx==='cart'?'c':'p'}" class="form-control form-control-sm" style="width:130px" inputmode="numeric" maxlength="9" placeholder="00000-000" value="${E(st.cep||'')}" ${tr(ed)} onchange="V301.set(${J(ctx)},'cep',this.value)">
    <button type="button" class="btn-apple" style="background:#1d2230" ${tr(ed&&!busc)} onclick="V301.calcularFrete(${J(ctx)})">${busc?'consultando os Correios…':(f.pac||f.sedex?'Calcular de novo':'Calcular frete (PAC e SEDEX)')}</button></div>
   ${semTxt}${fora}${erro}${cot}
   <div class="d-flex align-items-center gap-2 flex-wrap mt-2"><label class="sub" for="v301man${ctx==='cart'?'c':'p'}">ou digite o valor (transportadora / outro)</label><input id="v301man${ctx==='cart'?'c':'p'}" class="form-control form-control-sm text-end" style="width:120px" inputmode="decimal" placeholder="R$" value="${E(man)}" ${tr(ed)} onchange="V301.set(${J(ctx)},'manual',this.value)">${f.esc==='manual'&&man!==''?'<span class="chip ok" style="font-size:11px">usando este valor</span>':''}</div>${secSeguro(ctx,c,ed)}`}
function secSeguro(ctx,c,ed){const g=c.seg,f=c.st.fr||{};const tit='<div class="lb mt-3">Seguro · quem paga é o cliente</div>';
  if(g.fora)return `<div data-v301="seguro">${tit}<div class="nota" style="margin-top:0">${ed?`Esta proposta foi enviada antes de o seguro existir: o total continua o mesmo. <button type="button" class="btn-soft" onclick="V301.set(${J(ctx)},'seg',1)">Incluir o seguro</button>`:'Venda fechada sem seguro.'}</div></div>`;
  const cx=f.esc==='manual'?`<label class="nota d-block"><input type="checkbox" ${f.segInc?'checked':''} ${tr(ed)} onchange="V301.set(${J(ctx)},'segInc',this.checked)"> a cotação da transportadora já inclui o seguro</label>`:'';
  if(g.incl)return `<div data-v301="seguro">${tit}<div style="font-size:13.5px">Já incluso no frete</div>${cx}</div>`;
  return `<div data-v301="seguro">${tit}<div style="font-size:13.5px"><b style="font-size:18px">${R$(g.v)}</b> <span class="sub">= ${N1(g.pct)}% de ${R$(g.base)} em produtos${c.desc?' (já com o desconto)':''}</span></div>${cx}
   ${g.linhas.length>1||g.linhas.some(l=>l.qtd>1)?`<details class="nota"><summary style="cursor:pointer">Seguro de cada produto</summary><div style="overflow-x:auto"><table class="no-filter" style="width:100%;font-size:12.5px"><thead><tr><th>Produto</th><th class="text-end">Qtd.</th><th class="text-end">Preço un.</th><th class="text-end">Seguro</th></tr></thead><tbody>${g.linhas.map(l=>`<tr><td>${E(l.nome)}</td><td class="text-end">${l.qtd.toLocaleString('pt-BR')}</td><td class="text-end">${R$(l.un)}</td><td class="text-end">${R$(l.seg)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</div>`}

function secPag(ctx,c,ed){const st=c.st,g=cfg();const sub=c.base;
  const meio=(k,ic,nome,dica)=>`<button type="button" class="tl ${st.meio===k?'on':''}" ${tr(ed)} aria-pressed="${st.meio===k}" onclick="V301.set(${J(ctx)},'meio','${k}')"><b>${ic} ${nome}</b><span>${dica}</span></button>`;
  const opts=Array.from({length:12},(_,i)=>i+1).map(n=>{const x=conta({sub:c.sub,desc_tipo:st.dt,desc_val:st.dv,frete:c.frete,seguro:c.seguro,meio:'credito',parc:n});return `<option value="${n}" ${+st.parc===n?'selected':''}>${n}× de ${R$(x.parcela)} — ${x.repassa?'total '+R$(x.total)+' (acréscimo de '+R$(x.acresc)+')':'sem acréscimo'}</option>`}).join('');
  const taxaTxt=c.meio==='pix'||c.meio==='dinheiro'?'Sem taxa.':c.repassa?`Taxa de ${PC(c.tx,2)} repassada ao cliente (acima de ${g.absorve_ate}×): entra no total, não mexe na margem.`:`Taxa de ${PC(c.tx,2)} por conta da loja (até ${g.absorve_ate}×): sai da margem — é a diferença entre a Margem 1 e a Margem 2.`;
  const temLink=st.via==='link'&&st.meio!=='dinheiro';const p=ctx==='cart'?null:get('propostas',ctx);const podeLink=ed||!!p;
  return `<div class="lb">Pagamento</div><div class="tiles">${meio('pix','⚡','PIX','à vista · sem taxa')}${meio('debito','💳','Débito','à vista · taxa '+PC(g.debito,2))}${meio('credito','💳','Crédito','1× a 12×')}${meio('dinheiro','💵','Dinheiro','na loja · sem taxa')}</div>
   ${st.meio==='credito'?`<div class="d-flex align-items-center gap-2 flex-wrap mt-2"><label class="sub" for="v301parc${ctx==='cart'?'c':'p'}">Parcelas</label><select id="v301parc${ctx==='cart'?'c':'p'}" class="form-select form-select-sm" style="width:auto;max-width:100%" ${tr(ed)} onchange="V301.set(${J(ctx)},'parc',this.value)">${opts}</select></div>`:''}
   <div class="nota">${taxaTxt}</div>
   ${st.meio!=='dinheiro'?`<div class="d-flex align-items-center gap-2 flex-wrap mt-2"><span class="sub">O cliente paga</span><div class="seg" role="group" aria-label="Onde o cliente paga"><button type="button" class="${st.via!=='link'?'on':''}" ${tr(ed)} onclick="V301.set(${J(ctx)},'via','loja')">na loja</button><button type="button" class="${st.via==='link'?'on':''}" ${tr(ed)} onclick="V301.set(${J(ctx)},'via','link')">por link de pagamento</button></div></div>`:''}
   ${temLink?`<div class="mt-2"><label class="sub" for="v301link${ctx==='cart'?'c':'p'}">Link de pagamento (crie no InfinitePay com o total de <b>${R$(c.total)}</b> e cole aqui)</label>
      <div class="d-flex gap-2 flex-wrap align-items-center"><input id="v301link${ctx==='cart'?'c':'p'}" class="form-control form-control-sm" style="max-width:420px;flex:1" inputmode="url" placeholder="https://…" value="${E(st.link||'')}" ${tr(podeLink)} onchange="V301.set(${J(ctx)},'link',this.value)">
      ${st.link?`<a class="btn-soft" href="${E(st.link)}" target="_blank" rel="noopener">Abrir</a><button type="button" class="btn-soft" onclick="V301.copiar(${J(ctx)})">Copiar mensagem para o cliente</button>`:''}</div>
      <div class="nota">O link vai no documento que o cliente assina e na mensagem. ${st.link?'':'Sem link ainda: o documento sai com o espaço em branco.'}</div></div>`:''}`}

function secResumo(c){const ln=(a,b,cl)=>`<div class="ln ${cl||''}"><span>${a}</span><span>${b}</span></div>`;
  const fr=c.ent!=='entrega'?ln('Entrega',c.ent==='instalacao'?'entrega + instalação':'retirada na loja'):c.fretePend?ln('Frete','<span class="warn">'+(c.freteVelho?'calcular de novo':'a escolher')+'</span>'):ln('Frete'+(c.freteRot?' · '+c.freteRot:''),R$(c.frete));
  return `${ln('Produtos (tabela)',R$(c.sub))}${c.desc?ln('Desconto · '+PC(c.descPct),'<span class="neg">−'+R$(c.desc)+'</span>'):''}${fr}${c.seguro?ln('Seguro · '+N1(c.seg.pct)+'%',R$(c.seguro)):c.seg.incl?ln('Seguro','incluso no frete'):''}${c.acresc?ln('Acréscimo do cartão · '+c.parc+'×',R$(c.acresc)):''}
   ${ln('Total a pagar',R$(c.total),'tt')}${c.parc>1?`<div class="nota" style="text-align:right">${c.parc}× de ${R$(c.parcela)}</div>`:''}
   <div class="nota">${R$(c.total)} = ${R$(c.sub)} produtos${c.desc?' − '+R$(c.desc)+' desconto':''}${c.frete?' + '+R$(c.frete)+' frete':''}${c.seguro?' + '+R$(c.seguro)+' seguro':''}${c.acresc?' + '+R$(c.acresc)+' acréscimo do cartão':''}</div>`}

function secMargens(c){if(c.m1==null)return '<div class="nota">Sem custo nos itens — a margem aparece quando os produtos tiverem custo.</div>';
  const v=veReais();const t=(l,mg,rs,s)=>`<div class="mgt"><div class="l">${l}</div><div class="v ${corMg(mg)}">${mg==null?'—':PC(mg*100)}</div><div class="s">${v?R$(rs)+' · ':''}${s}</div></div>`;
  const ponte=c.taxaLoja>0?(v?`${R$(c.m1)} − ${R$(c.taxaLoja)} de taxa do cartão (${PC(c.tx,2)} de ${R$(c.total)}) = <b>${R$(c.m2)}</b>`:`Margem 2 = Margem 1 − taxa do cartão (${PC(c.tx,2)})`):c.repassa?'Taxa do cartão repassada ao cliente: Margem 2 = Margem 1.':'Sem taxa de cartão: Margem 2 = Margem 1.';
  return `<div class="so">Só para a loja · Margem TAAG</div><div class="mg">${t('Margem 1 · saúde',c.mg1,c.m1,'depois de custo, impostos e bonificação')}${t('Margem 2 · comissão',c.mg2,c.m2,'depois da taxa do cartão')}</div>
   <div class="nota">${ponte} ${corMg(c.mg1)==='ok'?'':`<b class="${corMg(c.mg1)}">Abaixo de ${PC(alvoPct(),0)} depois do desconto.</b>`} A comissão do vendedor é calculada sobre a Margem 2.</div>`}

/* ───────────── carrinho da loja (Comercial › Focal) ───────────── */
function cartDOM(){if(tela()!=='focal'||(S.fview||'loja')!=='checkout')return;const m=document.getElementById('main');if(!m||m.querySelector('[data-v301]'))return;css();
  const cards=[...m.querySelectorAll('.card')];const porRot=t=>cards.find(x=>{const s=x.firstElementChild;return s&&s.classList.contains('sub')&&s.textContent.trim()===t});
  const cEnt=porRot('ENTREGA'),cPag=porRot('PAGAMENTO');const cRes=cards.find(x=>{const b=x.firstElementChild;return b&&b.tagName==='B'&&b.textContent.trim()==='Resumo'});
  if(!cPag||!cRes)return;const c=contaCtx('cart');
  /* textos antigos do protótipo que não valem mais */
  if(cEnt){cEnt.querySelectorAll('.sub').forEach(s=>{if(s.textContent.trim()==='Calcular pelo CEP')s.textContent='Correios: PAC ou SEDEX'});
    if(c.ent==='entrega'){const d=document.createElement('div');d.className='v301 mt-3';d.dataset.v301='frete';d.innerHTML=secFrete('cart',c,true);cEnt.appendChild(d)}}
  const cd=document.createElement('div');cd.className='card p-3 mb-3 v301';cd.dataset.v301='desc';cd.innerHTML=secDesconto('cart',c,true);cPag.parentNode.insertBefore(cd,cPag);
  cPag.classList.add('v301');cPag.dataset.v301='pag';cPag.innerHTML=secPag('cart',c,true);
  /* resumo: do <hr> até o primeiro botão sai a conta antiga (PIX −5%, frete "a calcular") e entra a conta nova */
  const hr=cRes.querySelector('hr');const btn=cRes.querySelector('button');if(hr&&btn){let n=hr.nextSibling;while(n&&n!==btn){const x=n.nextSibling;n.remove();n=x}
    const d=document.createElement('div');d.className='v301';d.dataset.v301='res';d.innerHTML=secResumo(c)+secMargens(c);cRes.insertBefore(d,btn)}
  cRes.querySelectorAll('.sub').forEach(s=>{if(/manda o pagamento ao Financeiro/.test(s.textContent))s.innerHTML=s.innerHTML.replace('manda o pagamento ao Financeiro.','manda o total a pagar ao Financeiro. O documento para o cliente assinar sai logo depois.')})}
/* recibo da loja e lista de pedidos: o botão do documento */
function reciboDOM(){if(tela()!=='focal'||!S.lastPedido||(S.fview||'loja')!=='loja')return;const m=document.getElementById('main');if(!m||m.querySelector('[data-v301doc]'))return;
  const a=m.querySelector('a.btn-soft[href="#/editor/'+S.lastPedido.pid+'"]');if(!a)return;const b=document.createElement('button');b.type='button';b.className='btn-apple';b.style.background='#1d2230';b.dataset.v301doc='1';b.textContent='Documento para o cliente assinar';b.onclick=()=>V301.doc(S.lastPedido.pid,b);a.parentNode.insertBefore(b,a);
  const p=get('propostas',S.lastPedido.pid);if(p&&p.focal_v){const c=contaP(p);const s=a.closest('.card').querySelector('.sub');if(s&&Math.abs(c.total-c.prod)>0.004)s.insertAdjacentHTML('beforeend',` · <b>total a pagar ${R$(c.total)}</b>`)}}

/* ───────────── editor da proposta: Valores e margem ───────────── */
function painel(p){const c=contaP(p);const ed=!fechada(p);const semDados=!p.focal_v&&VENDIDA.includes(p.estado);
  if(semDados)return `<div class="card p-3 mb-3 v301" data-v301="painel"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h5 class="mb-0">Focal · o que o cliente paga</h5></div>
    <div class="nota" style="font-size:13px">Venda anterior a 14/12/2026: a forma de pagamento e o frete não foram registrados aqui, então a Margem 2 (depois da taxa do cartão) não é calculada para esta proposta. A Margem TAAG abaixo é a Margem 1.</div></div>`;
  const entSel=`<div class="lb">Entrega</div><div class="seg" role="group" aria-label="Entrega">${[['retirada','Retirar na loja'],['entrega','Entrega (frete)'],['instalacao','Entrega + instalação']].map(([k,l])=>`<button type="button" class="${c.ent===k?'on':''}" ${tr(ed)} onclick="V301.set(${J(p.id)},'ent','${k}')">${l}</button>`).join('')}</div>`;
  return `<div class="card p-3 mb-3 v301" data-v301="painel"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h5 class="mb-0">Focal · o que o cliente paga</h5>
     <button type="button" class="btn-apple" style="background:#1d2230" onclick="V301.doc(${J(p.id)},this)">Documento para o cliente assinar</button></div>
    <div class="sub mb-3" style="font-size:12.5px">${ed?'Desconto, frete, seguro e pagamento desta proposta. Tudo que mudar aqui muda o documento e a margem.':'Proposta fechada: só leitura (o link de pagamento ainda pode ser colado).'}</div>
    <div class="row g-3"><div class="col-lg-7">
      <div class="v301sec">${secDesconto(p.id,c,ed)}</div>
      <div class="v301sec">${entSel}${c.ent==='entrega'?'<div class="mt-3">'+secFrete(p.id,c,ed)+'</div>':''}</div>
      <div class="v301sec">${secPag(p.id,c,ed)}</div></div>
     <div class="col-lg-5"><div class="lb">Resumo</div>${secResumo(c)}${secMargens(c)}</div></div></div>`}
function editorDOM(){if(tela()!=='editor')return;const pid=T(()=>route().arg,null)||T(()=>route().id,null);const p=pid&&get('propostas',pid);if(!ehFocal(p))return;const g=document.querySelector('#main .np-grid')||document.querySelector('#main .np');if(!g)return;
  /* o título do passo: "Valores e margem" fica dentro da grade; "Pagamento e NF" fica no .intro (sem grade) */
  const h=g.querySelector('.intro h2')||(g.classList.contains('np-grid')?g.querySelector('h1,h2,h3,h4'):null)||g.querySelector('h2');const passo=h?h.textContent.trim():'';
  if(passo==='Valores e margem'&&!g.querySelector('[data-v301="painel"]')){css();const col=g.firstElementChild;const alvo=col&&col.querySelector('.card');if(alvo){alvo.insertAdjacentHTML('beforebegin',painel(p))}
    /* a faixa "Base das comissões" do quadro por frente diz a Margem 1 — com taxa por conta da loja, a base é a Margem 2 */
    const c=contaP(p);const com=g.querySelector('.mf-com');if(com&&p.focal_v&&c.taxaLoja>0&&!com.dataset.v301){com.dataset.v301=1;com.insertAdjacentHTML('beforeend',`<div style="margin-top:4px"><b>Focal:</b> a taxa do cartão por conta da loja${veReais()?' ('+R$(c.taxaLoja)+')':''} sai antes — a base da comissão desta venda é a <b>Margem 2${veReais()?' = '+R$(c.m2):''}</b>.</div>`)}}
  /* UMA FONTE SÓ: o pagamento de uma proposta Focal é escolhido em "Valores e margem". Aqui o quadro "Pagamento" genérico
     (Forma/Método/Sinal/parcelas) sai e entra o espelho do que foi escolhido lá — mesmos valores, mesmo título do Financeiro. */
  if(passo==='Pagamento e NF'){css();const c=contaP(p),st=c.st;
    const velho=[...g.querySelectorAll('.card')].find(x=>!x.closest('[data-v301]')&&T(()=>x.querySelector('h6').textContent.trim(),'')==='Pagamento');
    const cartao=st.meio==='credito'||st.meio==='debito';const venc=cartao?proxUtil():hojeISO();const link=st.via==='link'&&st.meio!=='dinheiro';
    const rot=rotPag(st)+(c.parc>1?' '+c.parc+'×':' à vista')+(link?' · link de pagamento':'');
    const chave=[c.total,rot,venc,c.frete,c.seguro,c.desc,c.acresc,c.fretePend,st.link||''].join('|');
    const ja=g.querySelector('[data-v301="espelho"]');if(ja&&ja.dataset.k===chave&&!velho)return;if(ja)ja.remove();
    const h=`<div class="card p-3 v301" data-v301="espelho" data-k="${E(chave)}" style="border-left:4px solid #0d6efd">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0">Pagamento · Focal</h6><button type="button" class="btn-soft" style="font-size:12px" onclick="NP.go(${J(p.id)},'val')">Mudar em Valores e margem</button></div>
      <div class="nota" style="margin:4px 0 12px">O mesmo que está em <b>Valores e margem</b> — é lá que se escolhe desconto, frete e seguro, forma de pagamento e link. Aqui é só leitura.</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px 28px;font-size:14px">
        <div><div class="lb">Forma</div><b>${E(rotPag(st))}</b></div>
        <div><div class="lb">Parcelas do cliente</div><b>${c.parc>1?c.parc+'× de '+R$(c.parcela):'à vista'}</b></div>
        <div><div class="lb">Onde paga</div><b>${st.meio==='dinheiro'?'na loja':link?'por link de pagamento':'na loja'}</b></div>
        ${link?`<div><div class="lb">Link</div><b>${st.link?'<a href="'+E(st.link)+'" target="_blank" rel="noopener">abrir link</a>':'ainda não colado'}</b></div>`:''}</div>
      <table class="tbl mt-3"><thead><tr><th>Título</th><th>Vencimento</th><th>Valor</th></tr></thead><tbody>
        <tr><td>${E(rot)}</td><td class="mono">${E(dBR(venc))}</td><td><b>${R$(c.total)}</b></td></tr>
        <tr><td><b>Total a pagar</b></td><td></td><td><b>${R$(c.total)}</b></td></tr></tbody></table>
      <div class="nota" style="margin-top:8px">${R$(c.total)} = ${R$(c.sub)} produtos${c.desc?' − '+R$(c.desc)+' desconto':''}${c.frete?' + '+R$(c.frete)+' frete':''}${c.seguro?' + '+R$(c.seguro)+' seguro':''}${c.acresc?' + '+R$(c.acresc)+' acréscimo do cartão':''}.
        ${c.fretePend?'<b>Falta escolher o frete</b> em Valores e margem — o total muda quando escolher. ':''}Na venda o Financeiro recebe <b>um título só</b>, com o total a pagar${cartao?' (o cartão cai de uma vez, no dia útil seguinte)':''}.</div></div>`;
    if(velho){velho.insertAdjacentHTML('beforebegin',h);velho.style.display='none';velho.dataset.v301oculto='1'}
    else{const col=g.firstElementChild;const alvo=col&&col.querySelector('.card');if(alvo)alvo.insertAdjacentHTML('afterend',h)}}}

/* ───────────── mensagem para o cliente (link de pagamento) ───────────── */
function mensagem(ctx){const c=contaCtx(ctx);const st=c.st;const p=ctx==='cart'?null:get('propostas',ctx);
  return `Olá! Segue o link de pagamento da Boutique Focal by TAAG${p?' — proposta '+p.numero:''}.\nTotal: ${R$(c.total)}${c.parc>1?' em '+c.parc+'× de '+R$(c.parcela):''} (${rotPag(st)}).\n${st.link||''}`}
function copiar(ctx){const t=mensagem(ctx);const ok=()=>aviso('Mensagem copiada — cole no WhatsApp do cliente.');try{navigator.clipboard.writeText(t).then(ok,()=>{W.prompt&&0;aviso('Não deu para copiar sozinho — selecione o link e copie.',true)})}catch(e){aviso('Não deu para copiar sozinho — selecione o link e copie.',true)}}

/* ───────────── o documento que o cliente assina (a folha "Proposta Comercial" da Focal) ───────────── */
const LOJA={nome:'Boutique Focal by TAAG',end:'Alameda Gabriel Monteiro da Silva, 334 - Jardim Paulista - São Paulo/SP - CEP: 01442-000',tel:'Tel.: (11) 2136-0600'};
const pdfTxt=s=>String(s==null?'':s).replace(/[→]/g,'->').replace(/[−]/g,'-').replace(/×/g,'x').replace(/[^\x00-\xFF€–—‘’“”•…]/g,'');
function dadosDoc(p){const c=contaP(p),st=c.st,fe=p.fechamento||{};const cli=get('clientes',p.cliente_id)||{};const ct=p.focal_contato&&T(()=>V295.contato(p.focal_contato),null)||{};
  const itens=itensDe(p.id).map(i=>({modelo:String(i.pr.apelido||String(i.pr.nome||'').split(' — ')[0]),desc:String(i.pr.descricao||String(i.pr.nome||'').split(' — ')[1]||''),qtd:i.qtd,tipo:i.pr.tipo||'pç',unit:i.preco,total:r2(i.preco*i.qtd)}));
  const f=st.fr||{};const aEscolher=c.ent==='entrega'&&c.fretePend&&!c.freteVelho&&((f.pac&&f.pac.ok)||(f.sedex&&f.sedex.ok));
  const op=k=>{const q=f[k];if(!q||!q.ok)return null;const x=conta({sub:c.sub,desc_tipo:st.dt,desc_val:st.dv,frete:q.valor,seguro:c.seguro,meio:st.meio,parc:st.parc,tx:(st.cong||{}).tx,repassa:(st.cong||{}).repassa});return {k,nome:k==='pac'?'PAC':'SEDEX',valor:q.valor,prazo:q.prazo,dica:k==='pac'?'mais lento, mais barato':'mais rápido',total:x.total,parcela:x.parcela}};
  return {p,c,st,itens,aEscolher,opcoes:aEscolher?[op('pac'),op('sedex')].filter(Boolean):[],
    cliente:{nome:fe.nf_nome||cli.nome||ct.nome||'',fone:cli.whatsapp||cli.contato||ct.tel||'',email:fe.email||cli.email||'',cpf:fe.nf_cpf||'',end:fe.nf_end||'',cidade:cli.cidade||'',cep:c.ent==='entrega'?st.cep||'':''},
    consultor:String((p.consultores||[])[0]||''),data:BR(String(p.vendida_em||p.criada_em||hojeISO()).slice(0,10))||BR(hojeISO())}}
async function geraDoc(p){await NPARQ.lib('pdf');const D=dadosDoc(p),c=D.c,st=D.st;const {jsPDF}=W.jspdf;const doc=new jsPDF({unit:'mm',format:'a4',compress:false});
  const Wd=210,Mg=14,R=Wd-Mg;let y=16;const TX=[];
  const tx=(s,x,yy,o)=>{o=o||{};doc.setFont('helvetica',o.b?'bold':'normal');doc.setFontSize(o.sz||9.5);doc.setTextColor(o.cor==null?20:o.cor);doc.text(pdfTxt(s),x,yy,o.al?{align:o.al}:undefined);TX.push(String(s))};
  const campo=(rot,val,x,yy,w)=>{tx(rot,x,yy,{sz:7.5,cor:110});doc.setDrawColor(190);doc.line(x,yy+5.6,x+w,yy+5.6);if(val!=null&&String(val)!=='')tx(doc.splitTextToSize(pdfTxt(val),w-1)[0],x+0.5,yy+4.6,{sz:9.5})};
  /* cabeçalho */
  tx('FOCAL  powered by  naim',Mg,y,{b:true,sz:13});tx('SÃO PAULO',Mg,y+4.5,{sz:7.5,cor:110});tx('Proposta Comercial',R,y,{b:true,sz:16,al:'right'});tx('Nº '+(p.numero||''),R,y+5.5,{sz:10,al:'right'});
  y+=10;doc.setDrawColor(20);doc.setLineWidth(0.5);doc.line(Mg,y,R,y);doc.setLineWidth(0.2);y+=4.5;
  tx(LOJA.nome+' - '+LOJA.end+' - '+LOJA.tel,Mg,y,{sz:7.5,cor:90});y+=6;
  /* cliente (esquerda) e condições (direita) */
  const cw=88,x2=Mg+cw+6,w2=R-x2;const C=D.cliente;let yl=y,yr=y;
  [['Cliente',C.nome,cw],['Fone',C.fone,cw],['E-mail',C.email,cw],['CPF / CNPJ',C.cpf,cw],['RG / RNE','',cw],['Endereço',C.end,cw],['Bairro / Cidade / Estado',C.cidade,cw],['CEP',C.cep,cw]].forEach(([a,b,w])=>{campo(a,b,Mg,yl,w);yl+=8.6});
  const forma=rotPag(st)+(st.via==='link'&&st.meio!=='dinheiro'?' - link de pagamento':'');
  [['Data',D.data],['Consultor',D.consultor],['Condição de pagto.',c.parc>1?'Parcelado':'À vista'],['Forma de pagto.',forma],['Qtd. de parcelas',D.aEscolher?String(c.parc):String(c.parc)],['Valor da parcela',D.aEscolher?'conforme o frete escolhido':R$(c.parcela)],['Total a pagar',D.aEscolher?'conforme o frete escolhido':R$(c.total)],['Observações','']].forEach(([a,b])=>{campo(a,b,x2,yr,w2);yr+=8.6});
  y=Math.max(yl,yr)+3;
  /* produtos */
  const cols=[{t:'Modelo',w:44},{t:'Descrição',w:66},{t:'Qtd.',w:12,a:'r'},{t:'Tipo',w:12},{t:'Unitário',w:24,a:'r'},{t:'Total',w:24,a:'r'}];
  doc.setFillColor(20,20,20);doc.rect(Mg,y-4,R-Mg,6.2,'F');let x=Mg;cols.forEach(k=>{tx(k.t,k.a==='r'?x+k.w-1.5:x+1.5,y,{b:true,sz:8.5,cor:255,al:k.a==='r'?'right':undefined});x+=k.w});y+=6.5;
  D.itens.forEach(i=>{const cel=[i.modelo,i.desc,String(i.qtd),i.tipo,R$(i.unit),R$(i.total)].map((v,k)=>doc.splitTextToSize(pdfTxt(v),cols[k].w-3));const h=Math.max(...cel.map(z=>z.length))*4+2.2;
    if(y+h>232){doc.addPage();y=18}let xx=Mg;cel.forEach((ls,k)=>{ls.forEach((l,j)=>tx(l,cols[k].a==='r'?xx+cols[k].w-1.5:xx+1.5,y+j*4,{sz:8.8,al:cols[k].a==='r'?'right':undefined}));xx+=cols[k].w});y+=h;doc.setDrawColor(215);doc.line(Mg,y-3,R,y-3)});
  y+=2;
  /* totais */
  const lt=(a,b,o)=>{o=o||{};tx(a,R-62,y,{sz:o.g?11:9.5,b:!!o.g});tx(b,R,y,{sz:o.g?12:9.5,b:!!o.g,al:'right'});y+=o.g?7:5.2};
  lt('Total da Proposta',R$(c.sub));if(c.desc)lt('Desconto ('+PC(c.descPct)+')','- '+R$(c.desc));
  if(c.ent==='entrega'&&!D.aEscolher)lt('Frete'+(c.freteRot?' ('+c.freteRot+')':''),c.fretePend?'a combinar':R$(c.frete));
  if(c.seguro)lt('Seguro do transporte ('+N1(c.seg.pct)+'%'+')',R$(c.seguro));else if(c.seg.incl)lt('Seguro do transporte','incluso no frete');
  if(c.acresc&&!D.aEscolher)lt('Acréscimo do cartão ('+c.parc+'x)',R$(c.acresc));
  if(!D.aEscolher){doc.setDrawColor(20);doc.line(R-62,y-3.2,R,y-3.2);y+=1.5;lt('Total a pagar',R$(c.total),{g:true});if(c.parc>1){tx(c.parc+'x de '+R$(c.parcela),R,y-1.5,{sz:8.5,cor:90,al:'right'});y+=4}}
  else{y+=2;tx('Frete (Correios) - o cliente escolhe'+(c.seguro?' (total já com o seguro)':'')+':',Mg,y,{b:true,sz:9.5});y+=5.5;
    D.opcoes.forEach(o=>{doc.setDrawColor(20);doc.rect(Mg,y-3.4,3.6,3.6);tx(o.nome+'  '+R$(o.valor)+(o.prazo?'  -  '+o.prazo+(o.prazo===1?' dia útil':' dias úteis'):'')+'  -  '+o.dica,Mg+6,y,{sz:9.5});tx('Total a pagar: '+R$(o.total)+(c.parc>1?'  ('+c.parc+'x de '+R$(o.parcela)+')':''),R,y,{b:true,sz:9.5,al:'right'});y+=6.5});
    tx('SEDEX chega mais rápido; PAC demora mais e custa menos. Estimativa dos Correios, confirmada na postagem.',Mg,y,{sz:7.5,cor:110});y+=5}
  if(c.ent==='entrega'&&!D.aEscolher&&c.freteRot&&c.fretePrazo){tx('Frete '+c.freteRot+': '+c.fretePrazo+(c.fretePrazo===1?' dia útil':' dias úteis')+' depois da postagem (estimativa dos Correios).',Mg,y-2,{sz:7.5,cor:110})}
  /* link de pagamento */
  if(st.via==='link'&&st.meio!=='dinheiro'){y+=3;tx('Link de pagamento',Mg,y,{b:true,sz:9.5});y+=5;if(st.link){doc.setTextColor(13,110,253);doc.setFontSize(9.5);doc.textWithLink(pdfTxt(st.link),Mg,y,{url:st.link});TX.push(st.link);doc.setTextColor(20)}else{doc.setDrawColor(190);doc.line(Mg,y+1,R,y+1)}y+=6}
  /* entrega e assinaturas */
  y=Math.max(y+4,236);doc.setDrawColor(20);doc.line(Mg,y,R,y);y+=6;
  tx('Entrega',Mg,y,{b:true,sz:9.5});const cx=(l,on,xx)=>{doc.rect(xx,y-3.2,3.4,3.4);if(on){doc.line(xx,y-3.2,xx+3.4,y+0.2);doc.line(xx+3.4,y-3.2,xx,y+0.2)}tx(l,xx+5,y,{sz:9.5})};
  cx('Retirada na loja',c.ent==='retirada',Mg+22);cx('Entrega no endereço',c.ent!=='retirada',Mg+62);tx('Data prevista:  ____ / ____ / 20____',R,y,{sz:9.5,al:'right'});y+=17;
  const as=(l,nome,xx,w)=>{doc.line(xx,y,xx+w,y);tx(l,xx,y+4,{sz:7.5,cor:110});if(nome)tx(nome,xx,y+8,{sz:9})};
  as('Consultor',D.consultor,Mg,54);as('Cliente (visto)',C.nome,Mg+64,54);as('Recebimento:  ____ / ____ / 20____','',Mg+128,R-Mg-128);
  tx(LOJA.nome+' - documento gerado pelo SYSTAAG em '+BR(hojeISO()),Mg,289,{sz:7,cor:130});
  const nome='Proposta-Comercial-Focal_'+String(p.numero||'').replace(/[^\w.-]+/g,'')+'_'+String(D.cliente.nome||'cliente').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').slice(0,40)+'.pdf';
  return {nome,blob:doc.output('blob'),texto:TX.join('\n'),paginas:doc.getNumberOfPages()}}
async function docBtn(pid,btn){const t0=btn&&btn.textContent;try{if(btn){btn.disabled=true;btn.textContent='gerando…'}const p=get('propostas',pid);if(!p)throw new Error('Proposta não encontrada.');
    const f=T(()=>NPARQ.G.focal_assinar,null)?await NPARQ.gera(pid,'focal_assinar'):await (async()=>{const g=await geraDoc(p);const a=document.createElement('a');a.href=URL.createObjectURL(g.blob);a.download=g.nome;document.body.appendChild(a);a.click();a.remove();return g})();
    aviso('Documento gerado: '+f.nome)}catch(e){aviso(String(e&&e.message||e),true)}finally{if(btn){btn.disabled=false;btn.textContent=t0}}}
/* entra em Arquivos gerados, no grupo Cliente, só para a Focal */
T(()=>{if(!W.NPARQ||!NPARQ.DOCS||NPARQ.DOCS.some(d=>d.id==='focal_assinar'))return;
  NPARQ.DOCS.unshift({id:'focal_assinar',nome:'Proposta Comercial Focal — para o cliente assinar',ext:'pdf',g:'Cliente',d:'A folha da Boutique Focal: dados do cliente, produtos, desconto, frete (PAC ou SEDEX), seguro, forma de pagamento, link de pagamento e as assinaturas.',cli:true,tipos:['focal']});
  NPARQ.G.focal_assinar=p=>geraDoc(p)});

/* ───────────── fluxo: carrinho → proposta → venda ───────────── */
let PEND=null; /* {pid, st, ent} — o que foi escolhido no carrinho, esperando a proposta nascer */
function embrulha(nome,pre,pos){const f=A[nome];if(typeof f!=='function'||f.__v301)return;const g=function(){let a=arguments;if(pre)pre.apply(this,a);const r=f.apply(this,a);return pos?pos.call(this,r,a):r};g.__v301=true;A[nome]=g}
embrulha('novaProposta',null,function(id,a){T(()=>{const o=a[0]||{};if(o.linha==='focal'&&tela()==='focal'&&(S.fview||'')==='checkout'&&S.fv)PEND={pid:id,st:JSON.parse(JSON.stringify(S.fv)),ent:S.fent||'retirada'}});return id});
function assenta(pid){if(!PEND||PEND.pid!==pid)return;const p=get('propostas',pid);const pd=PEND;PEND=null;if(!p)return;p.focal_v=pd.st;p.focal_v.seg=1;p.entrega=pd.ent;aplicaP(p,'Focal: desconto, frete e pagamento do carrinho');S.fv=null}
embrulha('novaVersao',function(pid){T(()=>assenta(pid));/* rascunho que vai ser enviado: guarda que o total enviado já tem seguro */T(()=>{const p=get('propostas',pid);if(ehFocal(p)&&p.estado==='rascunho'&&p.focal_v&&!p.focal_v.seg){p.focal_v.seg=1;put('propostas',p,'Focal: seguro do transporte')}})});
function proxUtil(){const d=new Date();do{d.setDate(d.getDate()+1)}while(d.getDay()===0||d.getDay()===6||(window.RHCAL&&RHCAL.feriado(isoOf(d),'SP')));const z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())}
/* na venda: a taxa fica congelada (mudar a tabela depois não mexe em venda feita) e o Financeiro recebe UM título com o total a pagar */
function titulo(p){const st=p.focal_v;if(!st)return;const c=contaP(p);const ls=S.db.lancamentos.filter(l=>l.origem==='proposta'&&l.origem_id===p.id&&l.tipo==='receber');if(!ls.length||ls.some(l=>l.pago_em))return;
  const tpl=ls[0];S.db.lancamentos=S.db.lancamentos.filter(l=>!ls.includes(l));const cartao=st.meio==='credito'||st.meio==='debito';const venc=cartao?proxUtil():hojeISO();
  const rot=rotPag(st)+(c.parc>1?' '+c.parc+'×':' à vista')+(st.via==='link'&&st.meio!=='dinheiro'?' · link':'');
  put('lancamentos',Object.assign({},tpl,{id:uid('l'),valor:c.total,vencimento:venc,data_competencia:venc,data_caixa:venc,categoria:rot,descricao:'Proposta '+p.numero+' · '+rot+(c.frete?' · inclui frete '+R$(c.frete):'')+(c.seguro?' · inclui seguro '+R$(c.seguro):'')+(c.acresc?' · inclui acréscimo do cartão '+R$(c.acresc):''),
    focal_v:{produtos:c.prod,frete:c.frete,seguro:c.seguro,acrescimo:c.acresc,taxa:c.taxa,taxa_pct:c.tx,taxa_loja:c.taxaLoja}}),'Focal: título do total a pagar')}
embrulha('vendido',function(pid){T(()=>{assenta(pid);const p=get('propostas',pid);/* proposta Focal que nunca passou pelo quadro: vale o que a tela mostrava (lido do fechamento) */if(ehFocal(p)&&!p.focal_v){const l=legado(p);delete l._legado;delete l._sub;p.focal_v=l}if(ehFocal(p)&&p.focal_v&&!p.focal_v.cong){const c=contaP(p);
      if(c.ent==='entrega'&&c.fretePend)throw new RuleError(c.freteVelho?'Os itens ou o CEP mudaram: calcule o frete de novo antes de fechar a venda.':'Escolha o frete (PAC ou SEDEX) ou digite o valor antes de fechar a venda.');
      p.focal_v.cong={tx:c.tx,repassa:c.repassa,seg:c.seg.pct,em:hojeISO()};aplicaP(p,'Focal: taxa do cartão e seguro congelados na venda')}
      else if(ehFocal(p)&&p.focal_v&&p.focal_v.cong&&!fechada(p)){const s=contaP(p).seg.pct;if(p.focal_v.cong.seg!==s){p.focal_v.cong.seg=s;aplicaP(p,'Focal: seguro congelado na venda')}}})},
  function(r,a){T(()=>{const p=get('propostas',a[0]);if(ehFocal(p)&&p.focal_v)titulo(p)});return r});
/* RuleError dentro do pré-passo precisa parar a venda: T() engole — então a checagem roda também aqui, fora do T */
(function(){const v=A.vendido;if(typeof v!=='function'||v.__v301b)return;const g=function(pid){const p=get('propostas',pid);if(ehFocal(p)&&(p.focal_v||(PEND&&PEND.pid===pid))&&!(p.focal_v&&p.focal_v.cong)){if(PEND&&PEND.pid===pid)assenta(pid);const c=contaP(get('propostas',pid));
      if(c.ent==='entrega'&&c.fretePend)throw new RuleError(c.freteVelho?'Os itens ou o CEP mudaram: calcule o frete de novo antes de fechar a venda.':'Escolha o frete (PAC ou SEDEX) ou digite o valor antes de fechar a venda.')}return v.apply(this,arguments)};g.__v301=true;g.__v301b=true;A.vendido=g})();
/* fechar venda agora (carrinho): confere o frete ANTES de criar qualquer coisa; depois, o método/parcelas ficam os daqui */
(function(){const ck=A.checkoutFocal;if(typeof ck!=='function'||ck.__v301)return;const g=function(f){if(S.fv){sincroniza();const c=contaCtx('cart');if(c.ent==='entrega'&&c.fretePend)throw new RuleError(c.freteVelho?'Os itens ou o CEP mudaram: calcule o frete de novo antes de fechar a venda.':'Escolha o frete (PAC ou SEDEX) ou digite o valor antes de fechar a venda.')}
    const pid=ck.apply(this,arguments);T(()=>{const p=get('propostas',pid);if(p&&p.focal_v){aplicaP(p,'Focal: pagamento da venda');titulo(p)}});return pid};g.__v301=true;A.checkoutFocal=g})();

/* ───────────── comissões: a base é a Margem 2 ───────────── */
function taxaLojaDe(p){if(!ehFocal(p)||!p.focal_v)return 0;return T(()=>contaP(p).taxaLoja,0)||0}
(function(){const mf=W.MF;if(!mf||typeof mf.base!=='function'||mf.base.__v301)return;const b0=mf.base;const g=function(p,b){const v=b0.apply(this,arguments);const t=taxaLojaDe(p);if(!t)return v;
    if(b==='margem_total')return r2(v-t);const X=T(()=>M.margemFrente(p),null);const vs=X&&X.s?+X.s.venda||0:0,ve=X&&X.e?+X.e.venda||0:0;const tot=vs+ve;
    if(!tot)return b==='margem_equip'?r2(v-t):v;return r2(v-t*(b==='margem_servico'?vs:ve)/tot)};g.__v301=true;mf.base=g})();
/* quem lê a margem por frente também enxerga a Margem 2 (sem mudar a Margem 1) */
(function(){const m0=M.margemFrente;if(typeof m0!=='function'||m0.__v301)return;const g=function(p){const X=m0.apply(this,arguments);T(()=>{if(X&&X.t&&ehFocal(p)&&p.focal_v&&!g.__dentro){g.__dentro=true;try{const c=contaP(p);X.focal={taxaLoja:c.taxaLoja,taxa:c.taxa,taxaPct:c.tx,repassa:c.repassa,margem2:c.m2,mg2:c.mg2,totalPagar:c.total,frete:c.frete,seguro:c.seguro,acrescimo:c.acresc}}finally{g.__dentro=false}}});return X};g.__v301=true;M.margemFrente=g;W.MARGEM_FRENTE=g})();

/* ───────────── Base › Parâmetros financeiros: taxas do cartão, frete e pesos ───────────── */
A.v301cfg=function(k,v){if(!gestor())throw new RuleError('Só gestores alteram os parâmetros da Focal.');S.db.regras=S.db.regras||{};const g=S.db.regras.focal_venda=S.db.regras.focal_venda||{};
  if(k==='cep_origem'){const d=cepDig(v);if(d.length!==8)throw new RuleError('CEP precisa ter 8 números.');g.cep_origem=cepFmt(d)}
  else if(k==='absorve_ate'){const n=Math.round(+v);if(!(n>=0&&n<=12))throw new RuleError('Escolha de 0 a 12 parcelas.');g.absorve_ate=n}
  else if(k==='emb_peso_pct'||k==='emb_folga_cm'||k==='seguro_pct'||k==='debito'){const n=pn(v);if(!(n>=0&&n<=100))throw new RuleError('Digite um número entre 0 e 100.');g[k]=n;if(k==='debito'){g.conf=g.conf||{};g.conf.debito=1}}
  else if(k==='lim_pac'||k==='lim_sedex'){const n=pn(v);if(!(n>=0))throw new RuleError('Digite um valor em R$.');g[k]=r2(n)}
  else if(/^c\d+$/.test(k)){const n=pn(v);if(!(n>=0&&n<50))throw new RuleError('Digite a taxa em % (ex.: 4,3).');g.credito=g.credito||{};g.credito[+k.slice(1)]=n;g.conf=g.conf||{};g.conf[+k.slice(1)]=1}
  T(()=>log('regras','Focal · venda',k+': '+v+' por '+T(()=>me().nome,'')))};
function cardBase(){const c=cfg();const ok=gestor();const inp=(k,v,w,rot)=>ok?`<input class="form-control form-control-sm text-end" style="width:${w||80}px" inputmode="decimal" aria-label="${E(rot)}" value="${E(N1(v))}" onchange="run(()=>A.v301cfg('${k}',this.value),'Salvo — as propostas em aberto releem')">`:`<b>${N1(v)}</b>`;
  const est=k=>!(DA_APRESENTACAO[k]||c.conf[k]);const P=W.V301_PESOS||{};const fn=prodsFocal();const semPeso=fn.filter(p=>{const w=pesoDe(p);return !w||!(w.a>0&&w.l>0&&w.p>0)}).length;
  return `<div class="card p-3 mb-3 v301" id="v301base" style="border-left:4px solid #0d6efd"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0">Focal · cartão, frete e seguro</h6><span class="sub">${ok?'você é gestor: pode alterar':'só gestores alteram'}</span></div>
   <div class="sub mt-1" style="font-size:12.5px">Vale para a maquininha e para o link de pagamento da loja Focal. Até <b>${c.absorve_ate}×</b> a taxa sai da margem (é a diferença entre a Margem 1 e a Margem 2); acima disso é repassada ao cliente no total. Venda já fechada guarda a taxa do dia.</div>
   <div class="d-flex flex-wrap gap-3 mt-2 align-items-end"><div><label class="sub d-block" style="font-size:11px">Débito (%)</label>${inp('debito',c.debito,80,'Taxa do débito (%)')}</div>
    ${Array.from({length:12},(_,i)=>i+1).map(n=>`<div><label class="sub d-block" style="font-size:11px">${n}× (%)${est(n)?' <span class="warn" title="Não consta na apresentação da maquininha: confirme na tabela oficial">· estimada</span>':''}</label>${inp('c'+n,c.credito[n],72,'Taxa do crédito em '+n+' vezes (%)')}</div>`).join('')}</div>
   <div class="sub mt-1" style="font-size:11.5px">Fonte: apresentação “Maquininha: decisão” (29/10/2026), plano InfinitePay “Receba em 1 dia útil” — débito, 1×, 3×, 6× e 12×. As marcadas <span class="warn">estimada</span> ficam entre esses pontos até alguém digitar a taxa da tabela oficial.</div>
   <div class="d-flex flex-wrap gap-3 mt-3 align-items-end"><div><label class="sub d-block" style="font-size:11px">A loja absorve até (parcelas)</label>${inp('absorve_ate',c.absorve_ate,80,'A loja absorve a taxa até quantas parcelas')}</div>
    <div><label class="sub d-block" style="font-size:11px">CEP de origem do frete</label>${ok?`<input class="form-control form-control-sm" style="width:110px" aria-label="CEP de origem" value="${E(c.cep_origem)}" onchange="run(()=>A.v301cfg('cep_origem',this.value),'Salvo')">`:`<b>${E(c.cep_origem)}</b>`}</div>
    <div><label class="sub d-block" style="font-size:11px">Embalagem: peso a mais (%)</label>${inp('emb_peso_pct',c.emb_peso_pct,80,'Peso da embalagem (%)')}</div>
    <div><label class="sub d-block" style="font-size:11px">Embalagem: folga por lado (cm)</label>${inp('emb_folga_cm',c.emb_folga_cm,80,'Folga da caixa (cm)')}</div>
    <div><label class="sub d-block" style="font-size:11px">Seguro do transporte (%)</label>${inp('seguro_pct',c.seguro_pct,80,'Seguro do transporte (%)')}</div>
    <div><label class="sub d-block" style="font-size:11px">Cobertura máx. PAC (R$)</label>${inp('lim_pac',c.lim_pac,110,'Cobertura máxima dos Correios no PAC (R$)')}</div>
    <div><label class="sub d-block" style="font-size:11px">Cobertura máx. SEDEX (R$)</label>${inp('lim_sedex',c.lim_sedex,110,'Cobertura máxima dos Correios no SEDEX (R$)')}</div>
    <div><button type="button" class="btn-soft" onclick="V301.pesos()">Peso e medidas dos produtos · ${fn.length.toLocaleString('pt-BR')} Focal/Naim${semPeso?' · <b class="warn">'+semPeso.toLocaleString('pt-BR')+' sem dados</b>':''}</button></div></div>
   <div class="sub mt-1" style="font-size:11.5px">O frete é a estimativa da calculadora pública dos Correios (PAC e SEDEX), um volume por produto, com o peso e as medidas da ficha do fabricante mais a embalagem acima. O seguro é um % do preço de cada produto já com o desconto, somado ao frete (planilha “Tabela de Fretes Rev.03”, 01/12/2026 — aguarda validação do Rodolfo). Cobertura máxima = teto do Valor Declarado dos Correios por volume (abril de 2026).</div></div>`}
if(typeof SCREENS.parametros==='function'&&!SCREENS.parametros.__v301){const _p=SCREENS.parametros;const g=function(){let h=_p.apply(this,arguments);if(typeof h!=='string')return h;css();const i=h.indexOf('<div class="card');return i>=0?h.slice(0,i)+cardBase()+h.slice(i):h+cardBase()};g.__v301=true;SCREENS.parametros=g}

/* peso e medidas: uma linha por produto Focal/Naim, só o gestor edita; em branco = usa a ficha do fabricante */
const prodsFocal=()=>(S.db.produtos||[]).filter(p=>/focal|naim|fpbn/i.test(String(p.marca_orig||'')+' '+String(p.marca||''))&&!String(p.nome||'').startsWith('Demais itens'));
let PF={q:'',so:false};
A.v301peso=function(pid,k,v){if(!gestor())throw new RuleError('Só gestores alteram o peso e as medidas.');const p=get('produtos',pid);if(!p)throw new RuleError('Produto não encontrado.');const w=pesoDe(p)||{kg:0,a:0,l:0,p:0};
  const f=Object.assign({kg:w.kg,a:w.a,l:w.l,p:w.p},p.frete||{});const n=pn(v);if(!(n>=0&&n<1000))throw new RuleError('Digite um número.');f[k]=n;f.por=T(()=>me().nome,'');f.em=hojeISO();p.frete=f;put('produtos',p,'peso e medidas para o frete')};
function pesosHTML(){const ok=gestor();const q=norm(PF.q);let ls=prodsFocal().map(p=>({p,w:pesoDe(p)}));const tot=ls.length;const falta=x=>!x.w||!(x.w.a>0&&x.w.l>0&&x.w.p>0);const nf=ls.filter(falta).length;
  if(q)ls=ls.filter(x=>norm(x.p.nome).includes(q));if(PF.so)ls=ls.filter(falta);ls.sort((a,b)=>String(a.p.nome).localeCompare(String(b.p.nome)));
  const cel=(x,k)=>{const v=x.w?x.w[k]:'';return ok?`<input class="form-control form-control-sm text-end n" inputmode="decimal" aria-label="${k==='kg'?'Peso (kg)':k==='a'?'Altura (cm)':k==='l'?'Largura (cm)':'Profundidade (cm)'} de ${E(String(x.p.nome).split(' — ')[0])}" value="${v?E(N1(v)):''}" onchange="run(()=>A.v301peso('${E(x.p.id)}','${k}',this.value),'Salvo');V301.pesos(true)">`:(v?N1(v):'—')};
  return `<div class="pn v301" role="dialog" aria-label="Peso e medidas dos produtos"><div class="d-flex justify-content-between align-items-center gap-2"><h5 class="mb-0">Peso e medidas · Focal e Naim</h5><button type="button" class="btn-soft" onclick="V301.fechaPesos()">Fechar</button></div>
   <div class="sub mt-1" style="font-size:12.5px">${tot.toLocaleString('pt-BR')} produtos = ${(tot-nf).toLocaleString('pt-BR')} com peso e medidas + <b class="${nf?'warn':'ok'}">${nf.toLocaleString('pt-BR')} sem dados</b>. Peso e medidas do produto sem embalagem (uma unidade como é vendida); a embalagem entra pela regra da Base. O que for digitado aqui vale no lugar da ficha do fabricante.</div>
   <div class="d-flex gap-2 align-items-center flex-wrap mt-2"><input class="form-control form-control-sm" style="max-width:260px" placeholder="Buscar produto…" aria-label="Buscar produto" value="${E(PF.q)}" oninput="V301.filtraPesos(this.value)"><label style="font-size:13px"><input type="checkbox" ${PF.so?'checked':''} onchange="V301.soSem(this.checked)"> só os sem dados</label><span class="sub" style="font-size:12px">Mostrando ${ls.length.toLocaleString('pt-BR')} de ${tot.toLocaleString('pt-BR')}</span></div>
   <table class="mt-2"><thead><tr><th>Produto</th><th>Peso (kg)</th><th>Alt. (cm)</th><th>Larg. (cm)</th><th>Prof. (cm)</th><th>De onde vem</th></tr></thead><tbody id="v301pb">${ls.slice(0,400).map(x=>`<tr><td>${E(String(x.p.nome).split(' — ')[0])}${x.w&&x.w.conj?' <span class="sub">(conjunto)</span>':''}</td><td>${cel(x,'kg')}</td><td>${cel(x,'a')}</td><td>${cel(x,'l')}</td><td>${cel(x,'p')}</td><td class="sub" style="font-size:11.5px;max-width:200px;overflow:hidden;text-overflow:ellipsis" title="${E(x.w?x.w.fonte:'')}">${x.w?(x.w.base?'digitado na Base':E(String(x.w.fonte).replace(/^https?:\/\/(www\.)?/,'').slice(0,40))):'<span class="warn">sem dados</span>'}</td></tr>`).join('')||'<tr><td colspan="6" class="sub">Nenhum produto.</td></tr>'}</tbody></table></div>`}
function pesos(manter){css();let d=document.getElementById('v301dr');const sc=d&&manter?d.querySelector('.pn').scrollTop:0;if(!d){d=document.createElement('div');d.id='v301dr';d.addEventListener('click',e=>{if(e.target===d)fechaPesos()});document.body.appendChild(d)}d.innerHTML=pesosHTML();if(sc)d.querySelector('.pn').scrollTop=sc}
function fechaPesos(){const d=document.getElementById('v301dr');if(d)d.remove();if(tela()==='parametros')T(()=>render())}
let tF=null;function filtraPesos(v){PF.q=v;clearTimeout(tF);tF=setTimeout(()=>{const d=document.getElementById('v301dr');if(!d)return;const i=d.querySelector('input[placeholder="Buscar produto…"]');const pos=i?i.selectionStart:0;pesos();const j=document.querySelector('#v301dr input[placeholder="Buscar produto…"]');if(j){j.focus();try{j.setSelectionRange(pos,pos)}catch(e){}}},180)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('v301dr'))fechaPesos()});

/* ───────────── a loja: o método antigo "Stripe / PIX 5%" some das telas ───────────── */
(function(){const f0=SCREENS.focal;if(typeof f0!=='function'||f0.__v301)return;const g=function(){T(()=>{if((S.fview||'loja')==='checkout')sincroniza()});return f0.apply(this,arguments)};g.__v301=true;Object.keys(f0).forEach(k=>{try{g[k]=f0[k]}catch(e){}});SCREENS.focal=g})();

/* ───────────── depois de cada desenho ───────────── */
function depois(){T(()=>cartDOM());T(()=>reciboDOM());T(()=>editorDOM())}
(function(){const rm=W.renderMain;if(typeof rm!=='function'||rm.__v301)return;const g=function(){const r=rm.apply(this,arguments);depois();return r};g.__v301=true;W.renderMain=g;try{renderMain=g}catch(e){}})();
(function(){const NPo=W.NP;if(!NPo||typeof NPo.go!=='function'||NPo.go.__v301)return;const g0=NPo.go;const g=function(){const r=g0.apply(this,arguments);setTimeout(depois,0);return r};g.__v301=true;NPo.go=g})();
W.addEventListener('hashchange',()=>setTimeout(depois,60));
setInterval(()=>{const k=tela();if(k==='editor'||k==='focal')depois()},800);

W.V301={set,calcularFrete,copiar,doc:docBtn,pesos,fechaPesos,filtraPesos,soSem:v=>{PF.so=!!v;pesos()},conta,contaCtx,contaP,seguroDe,cfg,pesoDe,volumes,geraDoc,dadosDoc,mensagem,painel,taxaLojaDe,PADRAO};
})();
