/* Módulo próprio: BALANÇA (equivalente a uma DLL do PDV)
   Lê peso de balança Toledo/Prix via Web Serial (Chrome/Edge, USB/serial).
   Sem suporte ou sem cabo, o operador digita o peso manualmente no campo.
   Expõe window.ModuloBalanca = { lerPeso } e liga o botão #btn-ler-balanca. */
(function(){
'use strict';
let portaBalanca=null;
async function lerPeso(){
    const status=document.getElementById('balanca-status');
    if(!('serial' in navigator)){
        if(status)status.textContent='Este navegador não lê a balança direto — digite o peso manualmente.';
        document.getElementById('peso-input')?.focus();
        return null;
    }
    try{
        if(status)status.textContent='Conectando à balança…';
        if(!portaBalanca)portaBalanca=await navigator.serial.requestPort();
        if(!portaBalanca.readable)await portaBalanca.open({baudRate:9600});
        const reader=portaBalanca.readable.getReader();
        let texto='';const limite=Date.now()+4000;
        while(Date.now()<limite&&!/\d+[.,]\d{3}/.test(texto)){
            const {value,done}=await Promise.race([reader.read(),new Promise(r=>setTimeout(()=>r({done:true}),1000))]);
            if(done)break;
            texto+=new TextDecoder().decode(value);
        }
        reader.releaseLock();
        const m=texto.match(/(\d+)[.,](\d{3})/);
        if(m){
            const peso=parseFloat(m[1]+'.'+m[2]);
            const campo=document.getElementById('peso-input');if(campo)campo.value=peso.toFixed(3);
            if(status)status.textContent='Peso lido da balança ✔';
            return peso;
        }
        if(status)status.textContent='Não consegui ler o peso — confira o cabo e tente de novo, ou digite manualmente.';
        return null;
    }catch(e){
        if(status)status.textContent='Balança não conectada — digite o peso manualmente.';
        return null;
    }
}
window.ModuloBalanca={lerPeso};
document.getElementById('btn-ler-balanca')?.addEventListener('click',lerPeso);
})();
