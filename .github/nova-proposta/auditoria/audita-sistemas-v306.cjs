const boot=require('./boot.cjs');const fs=require('fs');(async()=>{const {b,p,errs,ab}=await boot({w:1400,h:900});
await p.addScriptTag({content:fs.readFileSync('fx.js','utf8')});const id=(await p.evaluate(()=>__FX())).id;
const R=[];const C=(l,n,ok,d)=>{R.push([l,n,!!ok]);console.log((ok?'[PASS] ':'[FAIL] ')+'L'+l+' '+n+(d!==undefined?'  → '+(typeof d==='string'?d:JSON.stringify(d)).slice(0,420):''))};
await p.evaluate(id=>{location.hash='#/editor/'+id},id);await p.waitForTimeout(900);await p.evaluate(()=>PLANTANP.carregar());await p.waitForTimeout(600);
/* 25d: nomes com marcação em kit, produto e sistema */
const PAY='<img src=x onerror="window.__XSS=(window.__XSS||0)+1">';
await p.evaluate(([id,PAY])=>{const px='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
 const f=A.p277Pav(id,'Térreo',px,1000,800);A.p277Amb(id,f,{n:'Home',area:'Área Social',x:0,y:0,w:50,h:100});
 const put_=(t,n,x)=>{for(let i=0;i<n;i++)A.p277Item(id,t,f,x+i*0.5,10+i)};put_('cx_front',8,5);put_('sub',1,8);put_('cx_int',6,10);put_('cx_ext',2,15);put_('kp44',5,20);put_('kp42',3,22);put_('ap',5,35);
 const bs=blocosDe(get('propostas',id));const k=S.db.kits.find(k=>k.nome==='7.1 - Full');window.__KN=[k.nome,k.grupo];k.nome='7.1 - Full '+PAY;k.grupo=k.grupo+' '+PAY;
 A.npKitNoBloco(id,bs[0].id,k.id);A.npKitNoBloco(id,bs[1].id,S.db.kits.find(k=>k.nome==='4 Zonas - Full').id);
 const pr=get('produtos',bs[0].itens.find(l=>l.do_kit&&!l.planta_tipo).produto_id);window.__PN=[pr,pr.nome,pr.marca];pr.nome=pr.nome+' '+PAY;pr.marca=(pr.marca||'')+PAY;bs[0].nome='Home Cinema '+PAY;
 A.addBloco(id,'Sala sem planta');bs.forEach(b=>{S.np.aberto['b:'+b.id]=true;S.np.aberto['ad:'+b.id]=true;S.np.aberto['mo:'+b.id]=true;S.np.aberto['kx:'+b.id]=true});S.np.busca[bs[0].id]={q:'',c:'',m:pr.marca};NP.go(id,'sis')},[id,PAY]);await p.waitForTimeout(900);
const x=await p.evaluate(()=>({ran:window.__XSS||0,imgs:document.querySelectorAll('.np img[src="x"]').length,txt:(document.querySelector('.np').innerText.match(/<img src=x/g)||[]).length}));
C('25d','nome com marcação (kit, grupo, produto, marca, sistema) aparece como texto e não executa',x.ran===0&&x.imgs===0&&x.txt>=4,x);
await p.evaluate(()=>{const k=S.db.kits.find(k=>/onerror/.test(k.nome));k.nome=__KN[0];k.grupo=__KN[1];__PN[0].nome=__PN[1];__PN[0].marca=__PN[2];Object.values(S.np.busca).forEach(q=>q.m='')});
await p.evaluate(id=>{blocosDe(get('propostas',id))[0].nome='Home Cinema';NP.r()},id);await p.waitForTimeout(500);
/* 1 + 2 */
C('1','passo Sistemas abre sem erro de JS',errs.filter(e=>!/TUNNEL|Failed to load/.test(e)).length===0,errs.filter(e=>!/TUNNEL|Failed to load/.test(e)).slice(0,3));
const st=await p.evaluate(()=>{const t=document.querySelector('.np').innerText;return (t.match(/undefined|NaN|\[object|null\b/g)||[])});C('2','sem undefined / NaN / [object / null na tela',st.length===0,st.slice(0,5));
C('2','sem botão que só avisa (toast-only) e sem prompt/confirm nos controles novos',await p.evaluate(()=>![...document.querySelectorAll('.np [onclick],.np [onchange]')].some(e=>/k306|np-filtros/.test(e.closest('[class]').className+e.className)&&/^\s*(toast|alert|prompt|confirm)\(/.test(e.getAttribute('onclick')||e.getAttribute('onchange')||''))));
/* 15 layout */
const lay=async(w)=>{await p.setViewportSize({width:w,height:900});await p.waitForTimeout(500);return p.evaluate(()=>{const bad=[];const vw=document.documentElement.clientWidth;
 if(document.documentElement.scrollWidth>vw+1)bad.push('página rola para o lado: '+document.documentElement.scrollWidth+' > '+vw);
 document.querySelectorAll('.np .k306-kits, .np .k306-kits button, .np .k306-sel, .np .k306-cmp, .np .k306-cmp i, .np .k306-faixa, .np tr.k306-dobra td, .np .np-filtros select, .np .np-filtros input, .np .np-filtros label, .np .np-tile, .np .np-esc, .np .np-pick, .np .np-pick button, .np .np-fold, .np td.np-v, .np .np-un input, .np td.np-m input, .np td.np-p h4').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;
  if(r.right>vw+1||r.left<-1){/* dentro de uma área que rola de lado (tabela) é permitido */let s=e.parentElement,rola=false;while(s&&s!==document.body){if(/(auto|scroll)/.test(getComputedStyle(s).overflowX)&&s.scrollWidth>s.clientWidth){rola=true;break}s=s.parentElement}if(!rola)bad.push('fora da tela: '+e.className+' '+Math.round(r.left)+'–'+Math.round(r.right))}
  if((e.tagName==='BUTTON'||e.tagName==='I')&&e.scrollWidth>e.clientWidth+1)bad.push('texto cortado: '+e.innerText.slice(0,30))});
 /* sobreposição entre os botões do kit */const bs=[...document.querySelectorAll('.np .k306-kits button, .np .k306-kits select')].map(e=>[e,e.getBoundingClientRect()]).filter(x=>x[1].width);
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){if(bs[i][0].closest('.k306-kits')!==bs[j][0].closest('.k306-kits'))continue;const a=bs[i][1],c=bs[j][1];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)bad.push('sobrepostos: '+bs[i][0].innerText.slice(0,12)+' × '+(bs[j][0].innerText||'lista').slice(0,12))}
 return bad})};
const l1=await lay(1400);C('15','layout 1400 px: nada cortado, sobreposto ou fora da tela',l1.length===0,l1.slice(0,5));await p.screenshot({path:'aud_1400.png'});
const l2=await lay(390);C('15','layout 390 px (celular): nada cortado, sobreposto ou fora da tela',l2.length===0,l2.slice(0,6));
await p.evaluate(()=>{const e=document.querySelector('.np .sys');e.scrollIntoView({block:'start'});scrollBy(0,-70)});await p.waitForTimeout(300);await p.screenshot({path:'aud_390.png'});
await p.setViewportSize({width:1400,height:900});await p.waitForTimeout(400);
/* 27 */
await p.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
const ax=await p.evaluate(async()=>{const r=await axe.run(document.querySelector('.np'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});const meu=[],tudo={};
 r.violations.forEach(v=>{tudo[v.id]=v.nodes.length;v.nodes.forEach(n=>{if(/k306|np-filtros|data-np-f|np-add|np-l2|np-tile|np-esc|np-pick|np-fold|np-un|np-q|np-m|np-p|aria-label="(Quantidade|Preço unitário|Miscelânea da linha)"/.test(n.html+' '+n.target.join(' ')))meu.push([v.id,v.impact,n.html.slice(0,110)])})});return {meu,tudo}});
C('27a','WCAG 2.2 AA (axe-core) nos controles novos: zero violações',ax.meu.length===0,ax.meu.slice(0,6));console.log('   (a tela inteira, fora dos controles novos, já tinha: '+JSON.stringify(ax.tudo)+')');
const doors=await p.evaluate(()=>[...document.querySelectorAll('.np [class*=k306][onclick], .np [class*=k306] [onclick], .np .np-add [onclick], .np table.np-l2 [onclick], .np .np-fold')].filter(e=>!['BUTTON','A','SELECT','INPUT'].includes(e.tagName)&&!(e.getAttribute('role')&&e.hasAttribute('tabindex'))).map(e=>e.tagName+'.'+e.className));
C('27b','portas de teclado nos controles novos (nada só de mouse)',doors.length===0,[...new Set(doors)].slice(0,4));
/* teclado abre a dobra */
await p.evaluate(()=>{Object.keys(S.np.aberto).forEach(k=>{if(k.startsWith('kx:'))S.np.aberto[k]=false});NP.r()});await p.waitForTimeout(400);await p.focus('.np tr.k306-dobra');await p.keyboard.press('Enter');await p.waitForTimeout(400);
C('27b','Enter na linha "O kit também traz" abre as linhas',await p.evaluate(()=>document.querySelector('.np tr.k306-dobra').getAttribute('aria-expanded')==='true'));
/* 12: clicar/mudar cada controle do passo */
const snap=await p.evaluate(id=>JSON.stringify(get('propostas',id)),id);
const total=await p.evaluate(()=>{window.__CTL=()=>[...document.querySelectorAll('.np main button, .np button, .np a[onclick], .np select, .np input, .np [role=button], .np .sys-h, .np .res > div[onclick]')].filter(e=>e.getBoundingClientRect().width>0&&!e.closest('#np-ov')&&!e.closest('.legacy'));return __CTL().length});
const achados=[];let feitos=0,mudou=0;
for(let i=0;i<total;i++){
 await p.evaluate(([id,s])=>{const q=get('propostas',id);const o=JSON.parse(s);Object.keys(q).forEach(k=>delete q[k]);Object.assign(q,o);NP.fecha();document.getElementById('__dlg')?.remove();if(!/#\/editor\//.test(location.hash))location.hash='#/editor/'+id;S.np.passo[id]='sis';blocosDe(q).forEach(b=>{S.np.aberto['b:'+b.id]=true;S.np.aberto['ad:'+b.id]=true;S.np.aberto['mo:'+b.id]=true});NP.r()},[id,snap]);await p.waitForTimeout(120);
 const n0=errs.length;
 const d=await p.evaluate(async i=>{const e=__CTL()[i];if(!e)return null;const desc=(e.tagName+' '+(e.innerText||e.getAttribute('aria-label')||e.placeholder||e.className||'').trim().replace(/\s+/g,' ').slice(0,46));const antes=document.querySelector('.np').innerHTML.length+'|'+location.hash+'|'+JSON.stringify(S.np).length;
  try{if(e.tagName==='SELECT'){const o=[...e.options].find(o=>o.value&&o.value!==e.value)||e.options[0];e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}))}
   else if(e.tagName==='INPUT'){e.focus();if(e.type==='checkbox'||e.type==='radio')e.click();else{e.value=e.type==='number'?'2':(e.classList.contains('wide')?'focal':'7');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}}
   else e.click()}catch(x){return {desc,throw:String(x.message||x).slice(0,140)}}
  await new Promise(r=>setTimeout(r,160));const dlg=!!document.querySelector('#np-ov,#__dlg,.modal.show');const tb=[...document.querySelectorAll('.toast')].filter(t=>t.getBoundingClientRect().width>0).map(t=>t.innerText.trim().slice(0,90));
  const depois=(document.querySelector('.np')?document.querySelector('.np').innerHTML.length:0)+'|'+location.hash+'|'+JSON.stringify(S.np).length;return {desc,efeito:antes!==depois||dlg||tb.length>0,dlg,tb}},i);
 if(!d)continue;feitos++;const novos=errs.slice(n0).filter(e=>!/TUNNEL|Failed to load/.test(e));
 if(d.throw||novos.length)achados.push([d.desc,'erro: '+(d.throw||novos[0])]);else if(!d.efeito)achados.push([d.desc,'sem efeito']);else mudou++;
 await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(t=>t.remove())})}
C('12','cada controle do passo Sistemas faz alguma coisa e não dá erro ('+feitos+' controles, '+mudou+' com efeito)',achados.length===0,achados.slice(0,8));
C('—','escritas na Base real durante a auditoria = 0',ab()===0,ab());
console.log('VEREDITO '+R.filter(r=>r[2]).length+'/'+R.length);await b.close()})();
