# Karaokê YouTube — Fase 1 (MVP)

Extensão Chrome (Manifest V3 + TypeScript) que toca playbacks públicos do
YouTube previamente cadastrados, com letra sincronizada (`.lrc`) em tela.

Esta é a **Fase 1** de 5 planejadas. Ela prova a arquitetura central —
biblioteca → player embutido → letra sincronizada — sem ainda envolver
IndexedDB completo, microfone, pontuação ou backend. Veja [Roadmap](#roadmap)
no fim deste arquivo.

## ⚠️ Sobre o catálogo de exemplo

`data/catalog.json` vem com 3 músicas de exemplo, criadas a partir dos links
que você enviou:

| id | youtubeId | status |
|---|---|---|
| `sample-001` | `CfQtrMhXQFg` | Imperfeito/Coral Canto Jovem e Rayssa Andreoli |
| `sample-002` | `3fC_wuiZ8Lk` | Meu Mestre/Lázaro |
| `sample-003` | `Pvyr14QHd14` | Ninguém explica Deus/Preto no Branco e Gabriela Rocha|

Não consegui buscar automaticamente o título/artista/duração desses vídeos
(a ferramenta de busca retornou erro 429 — limite de requisições do
YouTube). Por isso os campos `title`, `artist` e `durationSeconds` estão
marcados como placeholder em `catalog.json`, e os arquivos `.lrc`
correspondentes em `data/lyrics/` contêm apenas uma **estrutura de
exemplo**, não a letra real — edite os dois antes de usar a extensão de
verdade. Isso também é proposital: o modelo do projeto é o administrador
cadastrar a letra sincronizada real (com os direitos devidos), nunca a
extensão "adivinhar" ou raspar letras da internet.

## Como rodar

Pré-requisitos: Node.js 18+.

```bash
npm install
npm run build      # compila src/**/*.ts -> dist/**/*.js
```

Depois, no Chrome/Edge:

1. Acesse `chrome://extensions`
2. Ative o **Modo desenvolvedor** (canto superior direito)
3. Clique em **Carregar sem compactação**
4. Selecione a pasta `youtube-karaoke/` (a raiz deste projeto)

O ícone da extensão vai aparecer na barra de ferramentas. Clique nele para
abrir a biblioteca.

Durante o desenvolvimento, rode `npm run watch` para recompilar automaticamente
a cada alteração — depois é só clicar em "recarregar" no card da extensão em
`chrome://extensions`.

## Estrutura do projeto

```
youtube-karaoke/
├── manifest.json          # MV3 — permissões, ícones, service worker
├── popup.html / popup.css # Biblioteca (busca, categorias, favoritos)
├── player.html / player.css # Palco: vídeo + letra sincronizada
├── src/
│   ├── background.ts      # Service worker (esqueleto — sync entra na Fase 4)
│   ├── popup.ts            # Lógica da biblioteca
│   ├── player.ts            # Lógica do player + IFrame API do YouTube
│   └── lib/
│       ├── catalog.ts       # Tipos + carregamento do catálogo
│       ├── lyrics.ts         # Parser de arquivos .lrc
│       └── storage.ts        # Favoritos e histórico (chrome.storage.local)
├── data/
│   ├── catalog.json         # Catálogo (Fase 1: arquivo local; Fase 4: via API)
│   └── lyrics/*.lrc          # Letras sincronizadas, uma por música
├── icons/                    # Ícones da extensão (16/48/128px)
├── scripts/copy-assets.js    # Checagem pós-build
└── dist/                     # JS compilado (gerado por `npm run build`)
```

## Como adicionar uma música de verdade

1. Pegue o ID do vídeo do YouTube (`https://youtu.be/<ID>` ou `?v=<ID>`).
2. Adicione uma entrada em `data/catalog.json`:
   ```json
   {
     "id": "minha-musica-01",
     "title": "Título real",
     "artist": "Artista real",
     "category": "Pop",
     "language": "pt-BR",
     "year": 2020,
     "level": 3,
     "youtubeId": "SEU_ID_AQUI",
     "thumbnail": "https://img.youtube.com/vi/SEU_ID_AQUI/hqdefault.jpg",
     "lyricsFile": "data/lyrics/minha-musica-01.lrc",
     "durationSeconds": 210,
     "tags": ["pop", "romantica"],
     "status": "ativo"
   }
   ```
3. Crie `data/lyrics/minha-musica-01.lrc` com a letra sincronizada real, no
   formato `[mm:ss.cc]Texto da linha` (uma linha por timestamp).
4. Recarregue a extensão em `chrome://extensions`.

> Este fluxo manual é temporário: na Fase 4, tudo isso passa a ser feito
> pelo painel administrativo web, que grava no backend e a extensão
> sincroniza sozinha.

## Nota técnica: como o player se comunica com o YouTube

O Manifest V3 bloqueia, por padrão, o carregamento de qualquer script externo
dentro de páginas da extensão (`script-src 'self'`). Isso inclui o script
oficial `https://www.youtube.com/iframe_api`. Por isso, `src/lib/youtube-embed.ts`
não usa a "YouTube IFrame Player API" oficial — em vez disso, embute um
`<iframe>` comum (sempre permitido) e implementa manualmente o protocolo de
`postMessage` que esse player já entende (`{"event":"command","func":"playVideo"}`,
eventos `infoDelivery` com o tempo atual etc.). Resultado: mesmo controle de
reprodução, sem carregar nenhum código remoto — e sem risco de reprovação na
revisão da Chrome Web Store por "remote code execution".

## O que a Fase 1 **não** faz (por design)

- Não modifica, baixa ou remove áudio do YouTube — só embute o player oficial.
- Não acessa o microfone nem calcula pontuação (isso é a Fase 3).
- Não usa IndexedDB nem backend — o catálogo é um JSON local (Fase 2 e 4).
- Não tem painel administrativo (será um app web separado, Fase 4).

## Roadmap

1. **Fase 1 — MVP (este projeto):** popup + player + letra sincronizada.
2. **Fase 2:** IndexedDB (catálogo, favoritos, histórico completos) substituindo
   `chrome.storage.local` simples.
3. **Fase 3:** acesso ao microfone + pontuação (ritmo/energia; afinação exige
   trilha de referência cadastrada por música — sem separar voz da faixa
   original, por respeito aos termos do YouTube).
4. **Fase 4:** painel administrativo web + API REST (Node/Express ou Lambda)
   + sincronização automática do catálogo via `chrome.alarms`.
5. **Fase 5:** playlists, temas, atalhos de teclado, polimento visual final.

## Permissões usadas

- `storage` — favoritos e histórico, salvos localmente no navegador.

Nenhuma outra permissão é solicitada nesta fase.
