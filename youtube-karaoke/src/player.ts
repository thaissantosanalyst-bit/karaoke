import { loadCatalog, formatDuration, type Song } from "./lib/catalog.js";
import { parseLrc, findActiveLineIndex, type LyricLine } from "./lib/lyrics.js";
import { isFavorite, toggleFavorite, addHistoryEntry } from "./lib/storage.js";
import { YouTubeEmbed } from "./lib/youtube-embed.js";

const els = {
  stage: document.getElementById("stage") as HTMLElement,
  loading: document.getElementById("loading-message") as HTMLElement,
  error: document.getElementById("error-message") as HTMLElement,
  thumb: document.getElementById("song-thumb") as HTMLImageElement,
  title: document.getElementById("song-title") as HTMLElement,
  artist: document.getElementById("song-artist") as HTMLElement,
  favBtn: document.getElementById("fav-btn") as HTMLButtonElement,
  progressBar: document.getElementById("progress-bar") as HTMLElement,
  timeCurrent: document.getElementById("time-current") as HTMLElement,
  timeTotal: document.getElementById("time-total") as HTMLElement,
  linePrev: document.getElementById("line-prev") as HTMLElement,
  lineCurrent: document.getElementById("line-current") as HTMLElement,
  lineNext: document.getElementById("line-next") as HTMLElement,
};

async function init(): Promise<void> {
  const songId = new URLSearchParams(location.search).get("song");
  if (!songId) return showError();

  const catalog = await loadCatalog();
  const song = catalog.songs.find((s) => s.id === songId);
  if (!song) return showError();

  await addHistoryEntry(song.id);
  renderHeader(song);
  await wireFavoriteButton(song);

  const lyrics = await loadLyrics(song);
  const playerContainer = document.getElementById("yt-player") as HTMLElement;
  await mountYouTubePlayer(playerContainer, song, lyrics);

  els.loading.hidden = true;
  els.stage.hidden = false;
}

function renderHeader(song: Song): void {
  els.thumb.src = song.thumbnail;
  els.thumb.alt = song.title;
  els.title.textContent = song.title;
  els.artist.textContent = song.artist;
  els.timeTotal.textContent = formatDuration(song.durationSeconds);
  document.title = `${song.title} — Karaokê YouTube`;
}

async function wireFavoriteButton(song: Song): Promise<void> {
  const current = await isFavorite(song.id);
  paintFavoriteButton(current);

  els.favBtn.addEventListener("click", async () => {
    const nowFavorite = await toggleFavorite(song.id);
    paintFavoriteButton(nowFavorite);
  });
}

function paintFavoriteButton(active: boolean): void {
  els.favBtn.textContent = active ? "★" : "☆";
  els.favBtn.setAttribute("aria-pressed", String(active));
}

async function loadLyrics(song: Song): Promise<LyricLine[]> {
  try {
    const response = await fetch(chrome.runtime.getURL(song.lyricsFile));
    if (!response.ok) return [];
    const raw = await response.text();
    return parseLrc(raw);
  } catch (error) {
    console.warn("[Karaokê YouTube] Não foi possível carregar a letra:", error);
    return [];
  }
}

function mountYouTubePlayer(container: HTMLElement, song: Song, lyrics: LyricLine[]): Promise<void> {
  return new Promise((resolve) => {
    let lastLineIndex = -2;
    let settled = false;

    const settle = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    // Rede de segurança: se em 7s nada chegou (nem sucesso, nem erro), libera
    // a tela mesmo assim em vez de travar para sempre em "Carregando música…".
    const safetyTimeout = setTimeout(settle, 7000);

    new YouTubeEmbed(container, song.youtubeId, {
      onReady: () => {
        clearTimeout(safetyTimeout);
        settle();
      },
      onError: (code) => {
        clearTimeout(safetyTimeout);
        settle();
        showEmbedError(song, code);
      },
      onTimeUpdate: (currentTime, duration) => {
        if (duration > 0) {
          els.progressBar.style.width = `${Math.min(100, (currentTime / duration) * 100)}%`;
          els.timeTotal.textContent = formatDuration(duration);
        }
        els.timeCurrent.textContent = formatDuration(currentTime);

        const activeIndex = findActiveLineIndex(lyrics, currentTime);
        if (activeIndex !== lastLineIndex) {
          lastLineIndex = activeIndex;
          renderLyricLines(lyrics, activeIndex);
        }
      },
    });
  });
}

function showEmbedError(song: Song, code: number): void {
  // 101 e 150 = o dono do vídeo desativou a reprodução em players incorporados.
  const isEmbedRestricted = code === 101 || code === 150;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(song.youtubeId)}`;

  const message = isEmbedRestricted
    ? `O dono deste vídeo desativou a reprodução incorporada (código ${code}). Esta música não pode ser usada no karaokê enquanto isso não mudar — escolha outra ou assista direto no YouTube.`
    : `O YouTube retornou um erro ao carregar este vídeo (código ${code}).`;

  els.lineCurrent.textContent = message;
  els.linePrev.textContent = "\u00A0";
  els.lineNext.innerHTML = `<a href="${watchUrl}" target="_blank" rel="noopener" style="color:inherit">Abrir no YouTube ↗</a>`;
}

function renderLyricLines(lyrics: LyricLine[], activeIndex: number): void {
  const prev = activeIndex >= 1 ? lyrics[activeIndex - 1]?.text : "";
  const current = activeIndex >= 0 ? lyrics[activeIndex]?.text : "Prepare-se…";
  const next = lyrics[activeIndex + 1]?.text ?? "";

  els.linePrev.textContent = prev || "\u00A0";
  els.lineCurrent.textContent = current || "\u00A0";
  els.lineNext.textContent = next || "\u00A0";
}

function showError(): void {
  els.loading.hidden = true;
  els.error.hidden = false;
}

init().catch((error) => {
  console.error("[Karaokê YouTube] Erro ao iniciar o player:", error);
  showError();
});
