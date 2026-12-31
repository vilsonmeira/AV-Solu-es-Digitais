/* Avaliação e melhorias — AV Soluções Digitais (avaliacao-v1)
   Uso: <script src="https://av-solucoes-digitais.vercel.app/avaliacao.js" defer
          data-app="atendivox" data-nome="ATENDIVOX"></script>
   data-modo="cards" no portfólio: botão abaixo de cada projeto.
   Regra: primeiros 50 e-mails por aplicativo em modo teste ganham +30 dias. */
(function(){
'use strict';
var API='https://zeejleodbzmtvtowwhaq.supabase.co/rest/v1/rpc/';
var KEY='sb_publishable_vMyY7rBOPp2blqEnrkRZJQ_NDuQ1btd';
var TESTE={'atendivox':1,'hortifruti':1,'territorios':1,'carrinho':1,'escala-trabalho':1,'congregacao':1};
var CARDMAP={
 'ATENDIVOX':['atendivox','ATENDIVOX'],'Hortifruti PDV':['hortifruti','Hortifruti PDV'],
 'Controle de Territórios':['territorios','Controle de Territórios'],
 'Carrinho de Publicação':['carrinho','Carrinho de Publicação'],
 'VM Vision AI':['vm-vision-ai','VM Vision AI'],'AV Soluções Digitais':['av-solucoes','AV Soluções Digitais'],
 'Viraliza Aí':['viraliza-ai','Viraliza Aí'],'Cia Ideal':['cia-ideal','Cia Ideal'],
 'Escala de Trabalho e Folga':['escala-trabalho','Escala de Trabalho e Folga'],
 'Sítio do Meira':['sitio-do-meira','Sítio do Meira'],'Karaokê Vilson':['karaoke','Karaokê Vilson'],
 'Jogo Lara e Lais':['jogo-lara-lais','Jogo Lara e Lais'],'Aventura Davi e Gael':['aventura-davi-gael','Aventura Davi e Gael'],
 'Jogo Hortifruti':['jogo-hortifruti','Jogo Hortifruti'],'Eletricista SENAI':['eletricista-senai','Eletricista SENAI'],
 'Programa':['programa','Programa'],'Programa da Congregação':['congregacao','Programa da Congregação'],
 'Quadro de Anúncios':['congregacao','Quadro de Anúncios (Programa da Congregação)'],
 'BTC Analyzer':['btc-analyzer','BTC Analyzer'],'Sync FordKa':['sync-ford','Sync FordKa'],
 'Contabilidade Carina e Vando':['contabilidade','Contabilidade Carina e Vando']
};
function rpc(fn,body,token){
  return fetch(API+fn,{method:'POST',headers:{'apikey':KEY,'Authorization':'Bearer '+(token||KEY),'Content-Type':'application/json'},body:JSON.stringify(body||{})})
    .then(function(r){return r.json()});
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var css='#avAvalBtn{position:fixed;left:12px;bottom:12px;z-index:99990;background:#f5b82e;color:#3a2b07;border:0;border-radius:999px;padding:12px 16px;font:700 14px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer}'
+'.av-aval-cardbtn{display:block;width:100%;margin-top:10px;background:#fff3d6;color:#72500a;border:1px solid #f3d99a;border-radius:11px;padding:11px;font:700 14px system-ui;cursor:pointer}'
+'.av-aval-media{display:block;margin-top:8px;font:600 13px system-ui;color:#a9b8cc}'
+'#avAvalOverlay{position:fixed;inset:0;background:rgba(3,10,22,.72);z-index:99999;display:flex;align-items:flex-end;justify-content:center}'
+'#avAvalBox{background:#fff;color:#17243a;width:min(560px,100%);max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:22px;font-family:system-ui}'
+'@media(min-width:640px){#avAvalOverlay{align-items:center}#avAvalBox{border-radius:20px}}'
+'#avAvalBox h2{margin:0 34px 4px 0;font-size:21px}#avAvalBox .sub{color:#66758b;font-size:14px;line-height:1.5;margin:0 0 12px}'
+'#avAvalBox label{display:block;font-weight:700;font-size:14px;margin:13px 0 6px}'
+'#avAvalBox input,#avAvalBox select,#avAvalBox textarea{width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd7e6;border-radius:11px;font:inherit;font-size:16px;background:#fff;color:#17243a}'
+'#avAvalClose{float:right;border:0;background:#eef2f8;border-radius:999px;width:36px;height:36px;font-size:17px;cursor:pointer}'
+'.av-stars{display:flex;gap:6px}.av-stars button{flex:1;font-size:30px;padding:6px 0;background:#f7fafd;border:1px solid #e1e8f2;border-radius:12px;cursor:pointer;color:#cbd7e6}'
+'.av-stars button.on{color:#f5b82e;background:#fff8e7;border-color:#f3d99a}'
+'.av-bonus{background:#e7f7ee;border:1px solid #a9dfc0;color:#0d5c31;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.55}'
+'.av-msg{display:none;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.55;margin-top:14px}'
+'.av-msg.err{display:block;background:#fdecec;border:1px solid #f3b8b8;color:#8c1d1d}'
+'.av-msg.ok{display:block;background:#e7f7ee;border:1px solid #a9dfc0;color:#0d5c31}'
+'#avAvalSend{width:100%;margin-top:18px;border:0;border-radius:12px;padding:15px;background:#128c4a;color:#fff;font:800 16px system-ui;cursor:pointer}'
+'#avAvalSend:disabled{opacity:.55}.av-code{font:950 30px ui-monospace,monospace;letter-spacing:2px;text-align:center;margin:10px 0;word-break:break-all}'
+'#avAvalPreview{max-width:100%;border-radius:12px;margin-top:8px;display:none}';
var style=document.createElement('style');style.textContent=css;document.head.appendChild(style);

var atual={app:'',nome:''},estrelas=0,printData=null;
function fechar(){var o=document.getElementById('avAvalOverlay');if(o)o.remove()}
function abrir(app,nome){
  atual={app:app,nome:nome};estrelas=0;printData=null;fechar();
  var salvo={};try{salvo=JSON.parse(localStorage.getItem('av_avaliador')||'{}')}catch(e){}
  var o=document.createElement('div');o.id='avAvalOverlay';
  o.innerHTML='<div id="avAvalBox" role="dialog" aria-modal="true" aria-label="Avaliar '+esc(nome)+'">'
   +'<button id="avAvalClose" aria-label="Fechar">✕</button>'
   +'<h2>⭐ Avaliar '+esc(nome)+'</h2>'
   +'<p class="sub">Sua avaliação e ideia de melhoria vão direto para o administrador. Se encontrou um erro, anexe o print da tela.</p>'
   +(TESTE[app]?'<div class="av-bonus" id="avBonusInfo">🎁 <b>Primeiros 50 usuários</b> que avaliarem este aplicativo em modo teste ganham <b>mais 30 dias grátis</b> — o código aparece aqui ao enviar.</div>':'')
   +'<label>Sua nota</label><div class="av-stars" id="avStars">'
   +[1,2,3,4,5].map(function(n){return '<button type="button" data-n="'+n+'" aria-label="'+n+' estrela(s)">★</button>'}).join('')+'</div>'
   +'<label for="avNome">Seu nome</label><input id="avNome" autocomplete="name" maxlength="120" value="'+esc(salvo.nome||'')+'" placeholder="Como você se chama">'
   +'<label for="avEmail">Seu e-mail</label><input id="avEmail" type="email" autocomplete="email" maxlength="160" value="'+esc(salvo.email||'')+'" placeholder="voce@email.com">'
   +'<label for="avTipo">Tipo</label><select id="avTipo"><option value="melhoria">💡 Sugestão de melhoria</option><option value="erro">🐞 Erro encontrado</option><option value="elogio">👏 Elogio</option><option value="outro">Outro</option></select>'
   +'<label for="avComentario">Comentário / ideia de melhoria</label><textarea id="avComentario" rows="4" maxlength="3000" placeholder="Conte o que achou e o que pode melhorar..."></textarea>'
   +'<label for="avPrint">📷 Print do erro (opcional)</label><input id="avPrint" type="file" accept="image/*"><img id="avAvalPreview" alt="Prévia do print">'
   +'<button id="avAvalSend">Enviar avaliação</button><div class="av-msg" id="avMsg"></div></div>';
  document.body.appendChild(o);
  o.addEventListener('click',function(e){if(e.target===o)fechar()});
  document.getElementById('avAvalClose').onclick=fechar;
  document.querySelectorAll('#avStars button').forEach(function(b){b.onclick=function(){
    estrelas=+b.dataset.n;
    document.querySelectorAll('#avStars button').forEach(function(x){x.classList.toggle('on',+x.dataset.n<=estrelas)});
  }});
  document.getElementById('avPrint').onchange=function(){
    var f=this.files&&this.files[0];if(!f)return;
    var img=new Image(),url=URL.createObjectURL(f);
    img.onload=function(){
      var max=1200,esc2=Math.min(1,max/Math.max(img.width,img.height));
      var c=document.createElement('canvas');c.width=Math.round(img.width*esc2);c.height=Math.round(img.height*esc2);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      printData=c.toDataURL('image/jpeg',0.72);
      var p=document.getElementById('avAvalPreview');p.src=printData;p.style.display='block';
      URL.revokeObjectURL(url);
    };
    img.src=url;
  };
  if(TESTE[app])rpc('avaliacao_status',{p_app:app}).then(function(r){
    var el=document.getElementById('avBonusInfo');
    if(el&&r&&r.ok)el.innerHTML=r.bonus_restantes>0
      ?'🎁 <b>Primeiros 50 usuários</b> que avaliarem este aplicativo em modo teste ganham <b>mais 30 dias grátis</b>. Restam <b>'+r.bonus_restantes+' vaga(s)</b> — o código aparece aqui ao enviar.'
      :'🎁 As 50 vagas do bônus de +30 dias deste aplicativo já foram preenchidas. Sua avaliação continua muito bem-vinda!';
  }).catch(function(){});
  document.getElementById('avAvalSend').onclick=enviar;
}
function msg(tipo,html){var m=document.getElementById('avMsg');m.className='av-msg '+tipo;m.innerHTML=html;m.scrollIntoView({behavior:'smooth',block:'nearest'})}
function enviar(){
  var nome=document.getElementById('avNome').value.trim(),
      email=document.getElementById('avEmail').value.trim(),
      comentario=document.getElementById('avComentario').value.trim(),
      tipo=document.getElementById('avTipo').value,btn=document.getElementById('avAvalSend');
  if(!estrelas)return msg('err','Escolha de 1 a 5 estrelas.');
  if(nome.length<2)return msg('err','Informe seu nome.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return msg('err','Informe um e-mail válido.');
  if(comentario.length<10)return msg('err','Escreva um comentário com pelo menos 10 caracteres.');
  btn.disabled=true;btn.textContent='Enviando...';
  try{localStorage.setItem('av_avaliador',JSON.stringify({nome:nome,email:email}))}catch(e){}
  rpc('avaliacao_enviar',{p_app:atual.app,p_app_nome:atual.nome,p_nome:nome,p_email:email,
    p_estrelas:estrelas,p_tipo:tipo,p_comentario:comentario,p_print:printData})
  .then(function(r){
    btn.disabled=false;btn.textContent='Enviar avaliação';
    if(!r||!r.ok)return msg('err',esc((r&&r.msg)||'Não foi possível enviar. Tente de novo.'));
    if(r.bonus&&r.codigo){
      msg('ok','🎉 <b>Obrigado, '+esc(nome)+'!</b> Você é o usuário nº <b>'+r.posicao+' de 50</b> e ganhou <b>mais 30 dias grátis</b> no '+esc(atual.nome)+':'
        +'<div class="av-code">'+esc(r.codigo)+'</div>'
        +'Guarde este código e digite na tela de ativação/assinatura do aplicativo. Ele também ficou registrado para o seu e-mail <b>'+esc(email)+'</b> junto ao administrador.'
        +'<br><button type="button" id="avCopiar" style="margin-top:10px;border:1px solid #a9dfc0;background:#fff;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer">📋 Copiar código</button>');
      var cp=document.getElementById('avCopiar');
      if(cp)cp.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(r.codigo);cp.textContent='✅ Copiado'};
    }else if(r.ja_ganhou){
      msg('ok','✅ <b>Obrigado!</b> Avaliação enviada ao administrador. Você já tinha ganhado o bônus de +30 dias neste aplicativo com este e-mail.');
    }else{
      msg('ok','✅ <b>Obrigado, '+esc(nome)+'!</b> Sua avaliação foi enviada ao administrador e vai ajudar a melhorar o '+esc(atual.nome)+'.');
    }
  }).catch(function(){btn.disabled=false;btn.textContent='Enviar avaliação';msg('err','Sem conexão. Tente de novo.')});
}
window.AVAvaliacao={abrir:abrir};

function iniciar(){
  var s=document.querySelector('script[data-app],script[data-modo="cards"]');
  if(!s)return;
  if(s.dataset.modo==='cards'){
    var medias={};
    document.querySelectorAll('.card').forEach(function(card){
      var h=card.querySelector('h2');if(!h)return;
      var info=CARDMAP[h.textContent.trim()];if(!info)return;
      if(info[0]==='painel-licencas')return;
      var media=document.createElement('span');media.className='av-aval-media';media.dataset.app=info[0];
      media.textContent=TESTE[info[0]]?'🎁 Avalie e ganhe +30 dias (50 primeiros)':'';
      var b=document.createElement('button');b.className='av-aval-cardbtn';b.type='button';
      b.textContent='⭐ Avaliar e sugerir melhoria';
      b.onclick=function(){abrir(info[0],info[1])};
      card.appendChild(media);card.appendChild(b);
    });
    rpc('avaliacao_status_todos',{}).then(function(r){
      if(!r||!r.ok)return;
      (r.apps||[]).forEach(function(a){medias[a.app]=a});
      document.querySelectorAll('.av-aval-media').forEach(function(el){
        var a=medias[el.dataset.app],txt=[];
        if(a&&a.total)txt.push('⭐ '+String(a.media).replace('.',',')+' ('+a.total+' avaliação'+(a.total>1?'ões':'')+')');
        if(TESTE[el.dataset.app])txt.push(a&&a.bonus_restantes===0?'🎁 Bônus de +30 dias esgotado':'🎁 Avalie e ganhe +30 dias ('+((a&&a.bonus_restantes!=null)?a.bonus_restantes:50)+' vagas)');
        el.textContent=txt.join(' · ');
      });
    }).catch(function(){});
    return;
  }
  var app=s.dataset.app,nome=s.dataset.nome||app;
  if(document.getElementById('avAvalBtn'))return;
  var b=document.createElement('button');b.id='avAvalBtn';b.type='button';
  b.textContent=TESTE[app]?'⭐ Avaliar · ganhe +30 dias':'⭐ Avaliar e sugerir';
  b.onclick=function(){abrir(app,nome)};
  document.body.appendChild(b);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
