/* /api/arquivo — guarda a planta da proposta no Vercel Blob (03/12/2026, v277 · Planta → Proposta)
   POST /api/arquivo?nome=<arquivo>&pasta=plantas   corpo = os bytes do arquivo (JPEG/PNG já reduzido no navegador, até ~4 MB)
   → { url, nome, tam }
   Por que aqui: os arquivos que sobem hoje (upload97) ficam só na memória do navegador de quem subiu. A planta precisa ser vista
   por todos os computadores e pelo gerador da proposta — e não pode ir para a tabela compartilhada (todo computador baixaria tudo).
   Usa o BLOB_READ_WRITE_TOKEN que o projeto já tem (store systaag-review-comentarios, gru1). Endereço com sufixo aleatório. */
import { put } from '@vercel/blob';

export const config = { api: { bodyParser: false } };

const PASTAS = ['plantas'];
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX = 4 * 1024 * 1024;

async function corpo(req) {
  const partes = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > MAX) throw new Error('Arquivo grande demais (máx. 4 MB depois de reduzido).'); partes.push(c); }
  return Buffer.concat(partes);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    const pasta = PASTAS.includes(q.get('pasta')) ? q.get('pasta') : 'plantas';
    const tipo = String(req.headers['content-type'] || '').split(';')[0].trim();
    if (!TIPOS.includes(tipo)) { res.status(400).json({ erro: 'Envie a planta como imagem (JPEG, PNG ou WebP).' }); return; }
    const nome = String(q.get('nome') || 'planta').replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'planta';
    const dados = await corpo(req);
    if (!dados.length) { res.status(400).json({ erro: 'Arquivo vazio.' }); return; }
    const b = await put(`${pasta}/${nome}`, dados, { access: 'public', contentType: tipo, addRandomSuffix: true });
    res.status(200).json({ url: b.url, nome, tam: dados.length });
  } catch (e) {
    res.status(500).json({ erro: String(e && e.message || e) });
  }
}
