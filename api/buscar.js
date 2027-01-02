export default async function handler(req, res) {
  const q = (req.query.q || '').toString().trim();
  if (!q) return res.status(400).json({ erro: 'Falta a busca' });
  const chave = process.env.YOUTUBE_API_KEY;
  if (!chave) return res.status(503).json({ erro: 'Busca do servidor ainda não configurada' });
  try {
    const url = 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&q=' + encodeURIComponent(q) + '&key=' + chave;
    const r = await fetch(url);
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ erro: 'YouTube recusou a busca', detalhe: data?.error?.errors?.[0]?.reason || data?.error?.message || '' });
    const itens = (data.items || []).map(i => ({ id: i.id.videoId, titulo: i.snippet.title, canal: i.snippet.channelTitle, capa: i.snippet.thumbnails?.medium?.url || '' }));
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ itens });
  } catch (e) { return res.status(502).json({ erro: 'Falha ao buscar' }); }
}
