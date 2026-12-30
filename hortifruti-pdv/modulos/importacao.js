/* Módulo próprio: IMPORTAÇÃO DE PLANILHA (equivalente a uma DLL do PDV)
   Importa produtos CSV/XLSX (codigo;nome;preco;estoque;unidade;categoria),
   atualizando preço/estoque na nuvem e cadastrando os novos.
   Depende de: produtos, salvarDados, sincronizarNuvem, renderProdutos (app.js)
   e da biblioteca XLSX carregada no index.html. */
// ===== IMPORTAR PLANILHA DE PRODUTOS (CSV/XLSX) =====
function numeroPlanilha(v) {
    if (typeof v === 'number') return v;
    const n = parseFloat(String(v ?? '').replace(/R\$/g,'').trim().replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));
    return Number.isFinite(n) ? n : 0;
}
document.getElementById('btn-importar-planilha')?.addEventListener('click', async () => {
    const arquivo = document.getElementById('arquivo-planilha')?.files?.[0];
    const status = document.getElementById('importar-status');
    if (!arquivo) return alert('Escolha o arquivo CSV ou XLSX primeiro.');
    if (!window.XLSX) return alert('Leitor de planilha não carregou. Verifique a internet e recarregue.');
    status.textContent = 'Lendo planilha…';
    try {
        const wb = XLSX.read(await arquivo.arrayBuffer());
        const linhas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const sb = window.pdvAuth?.supabase;
        let atualizados = 0, novos = 0, ignorados = 0;
        for (const linha of linhas) {
            const campos = {};
            Object.entries(linha).forEach(([k, v]) => campos[k.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')] = v);
            const nome = String(campos.nome || campos.produto || campos.descricao || '').trim();
            if (!nome) { ignorados++; continue; }
            const codigo = String(campos.codigo || campos.cod || '').trim();
            const registro = {
                codigo: codigo || nome.toUpperCase().replace(/[^A-Z0-9]+/g,'-').slice(0,40),
                nome,
                preco: numeroPlanilha(campos.preco ?? campos.valor),
                estoque: numeroPlanilha(campos.estoque ?? campos.quantidade),
                unidade: String(campos.unidade || 'un').trim().toLowerCase() === 'kg' ? 'kg' : 'un',
                categoria: String(campos.categoria || 'outros').trim().toLowerCase(),
                active: true
            };
            const existente = produtos.find(p => (codigo && String(p.codigo) === codigo) || p.nome.toLowerCase() === nome.toLowerCase());
            if (sb) {
                if (existente) {
                    const { error } = await sb.from('hortifruti_products').update(registro).eq('id', existente.id);
                    if (error) throw error;
                    atualizados++;
                } else {
                    const { error } = await sb.from('hortifruti_products').insert(registro);
                    if (error) throw error;
                    novos++;
                }
            } else if (existente) { Object.assign(existente, registro); atualizados++; }
            else { produtos.push({ id: Date.now() + novos, emoji: '🥬', minimo: 0, ...registro }); novos++; }
        }
        salvarDados('produtos', produtos);
        if (sb) await sincronizarNuvem(); else renderProdutos();
        status.textContent = `✔ Importação concluída: ${atualizados} atualizados, ${novos} novos, ${ignorados} ignorados.`;
    } catch (e) {
        console.error(e);
        status.textContent = 'Erro ao importar: ' + (e.message || e);
    }
});

