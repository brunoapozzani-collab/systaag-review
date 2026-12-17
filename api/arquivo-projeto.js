/* /api/arquivo-projeto — os arquivos de PROJETO de uma obra (Bruno, 17/12/2026 · v323)
   Bruno: "I want to be able to put the information of the project in here so that the people who create the project can put
   their work in here like their pdfs, and other documents."
   Até aqui o botão "Enviar arquivo" (upload97) guardava o arquivo só na memória do navegador de quem subiu — ninguém mais via.
   Agora o arquivo vai para o Vercel Blob (o mesmo cofre da planta da proposta, /api/arquivo) e a Base guarda só o endereço.
   PDFs e DWGs passam fácil dos 4,5 MB que uma função aceita no corpo, então o navegador sobe DIRETO para o Blob:
     1. o navegador pede aqui uma licença de curta duração para UM caminho (projetos/<obra>/<arquivo>);
     2. sobe o arquivo direto para o Blob com essa licença (em pedaços, quando é grande);
     3. o Blob avisa aqui que terminou (nada a fazer: quem grava o endereço na Base é o próprio sistema).
   Usa o BLOB_READ_WRITE_TOKEN que o projeto já tem. Endereço com sufixo aleatório. */
import { handleUpload } from '@vercel/blob/client';

const MAX = 200 * 1024 * 1024;                       /* 200 MB por arquivo */
const CAMINHO = /^(projetos|diagramas)\/[\w.\-]{1,80}\/[\w.\-]{1,120}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }
  try {
    const out = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!CAMINHO.test(String(pathname || ''))) throw new Error('Caminho de arquivo inválido.');
        return { maximumSizeInBytes: MAX, addRandomSuffix: true, validUntil: Date.now() + 30 * 60 * 1000 };
      },
      onUploadCompleted: async () => {},
    });
    res.status(200).json(out);
  } catch (e) {
    res.status(400).json({ erro: String(e && e.message || e) });
  }
}
