// Acesso diário ao Supabase para o banco não ser pausado por falta de uso
// (o plano grátis pausa o projeto depois de alguns dias sem acesso).
// Chamado todo dia pela Vercel (veja "crons" em vercel.json).
// Só lê uma linha da tabela de pedidos: não grava nem apaga nada.
//
// Se a variável CRON_SECRET existir na Vercel, só a própria Vercel consegue chamar este endereço.

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers?.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(500).json({ ok: false, erro: 'Supabase não configurado.' });

  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/leads?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!r.ok) {
      console.error('Supabase', r.status, await r.text());
      return res.status(502).json({ ok: false });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ ok: false });
  }
}
