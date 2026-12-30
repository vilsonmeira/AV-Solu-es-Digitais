// Aviso de novo pedido de cliente na tela do caixa (polling leve).
(function(){'use strict';
let conhecidos=null;
function banner(n){
 let el=document.getElementById('alerta-pedidos-cliente');
 const badge=document.getElementById('badge-pedidos');
 if(badge)badge.textContent=n?`(${n} novo${n>1?'s':''})`:'';
 if(!n){el?.remove();return}
 if(!el){el=document.createElement('a');el.id='alerta-pedidos-cliente';el.href='pedidos-cliente.html';
  el.style.cssText='display:block;background:#f9a825;color:#3e2723;font-weight:800;text-align:center;'+
   'padding:12px;text-decoration:none;animation:piscarPedido 1s infinite alternate';
  const st=document.createElement('style');
  st.textContent='@keyframes piscarPedido{from{filter:brightness(1)}to{filter:brightness(1.25)}}';
  document.head.appendChild(st);document.body.prepend(el)}
 el.textContent=`🔔 ${n} pedido(s) novo(s) de cliente — toque para ver e separar`;}
async function checar(){
 const sb=window.pdvAuth?.supabase;if(!sb||window.pdvDemo)return;
 try{const{data,error}=await sb.rpc('hortifruti_operator_orders');if(error)return;
  const novos=(data||[]).filter(p=>p.status==='novo');
  if(conhecidos&&novos.some(p=>!conhecidos.has(p.id))){
   try{const c=new(window.AudioContext||window.webkitAudioContext)();const o=c.createOscillator(),g=c.createGain();
    o.connect(g);g.connect(c.destination);o.frequency.value=988;g.gain.value=.1;o.start();o.stop(c.currentTime+.35)}catch(e){}
   if(navigator.vibrate)navigator.vibrate([200,100,200]);}
  conhecidos=new Set((data||[]).map(p=>p.id));banner(novos.length);
 }catch(e){}}
document.addEventListener('pdv-auth-ready',()=>{checar();setInterval(checar,10000)});
})();
