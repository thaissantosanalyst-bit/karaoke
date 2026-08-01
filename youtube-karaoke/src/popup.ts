import { loadCatalog, filterSongs, getCategories, formatDuration, type Song } from "./lib/catalog.js";
import { getFavorites, toggleFavorite } from "./lib/storage.js";

interface PopupState {
  allSongs: Song[];
  favorites: Set<string>;
  query: string;
  category: string;
}

const els = {
  list: document.getElementById("song-list") as HTMLElement,
  chips: document.getElementById("category-chips") as HTMLElement,
  search: document.getElementById("search-input") as HTMLInputElement,
  emptyState: document.getElementById("empty-state") as HTMLElement,
  count: document.getElementById("song-count") as HTMLElement,
};

function applyLayoutForContext(): void {
  // Quando alguém chega aqui pelo link "← Biblioteca" do player.html, esta
  // página abre numa aba normal, não no popup de 400px da barra de ferramentas.
  const isRealPopup = chrome.extension.getViews({ type: "popup" }).includes(window);
  if (!isRealPopup) {
    document.body.classList.add("is-full-page");
  }
}

async function init(): Promise<void> {
  applyLayoutForContext();

  const [catalog, favorites] = await Promise.all([loadCatalog(), getFavorites()]);

  const state: PopupState = {
    allSongs: catalog.songs,
    favorites,
    query: "",
    category: "Todas",
  };

  renderChips(state);
  render(state);

  els.search.addEventListener("input", () => {
    state.query = els.search.value;
    render(state);
  });
}

function renderChips(state: PopupState): void {
  const categories = getCategories(state.allSongs);
  els.chips.innerHTML = "";

  for (const category of categories) {
    const chip = document.createElement("button");
    chip.className = "chip" + (category === state.category ? " is-active" : "");
    chip.type = "button";
    chip.textContent = category;
    chip.addEventListener("click", () => {
      state.category = category;
      renderChips(state);
      render(state);
    });
    els.chips.appendChild(chip);
  }
}

function render(state: PopupState): void {
  const results = filterSongs(state.allSongs, {
    query: state.query,
    category: state.category,
  });

  els.list.innerHTML = "";
  els.emptyState.hidden = results.length > 0;
  els.count.textContent = `${results.length} música${results.length === 1 ? "" : "s"}`;

  for (const song of results) {
    els.list.appendChild(renderSongRow(song, state));
  }
}

function renderSongRow(song: Song, state: PopupState): HTMLElement {
  const row = document.createElement("article");
  row.className = "song-row";
  row.dataset.id = song.id;

  const isFavorite = state.favorites.has(song.id);
  const filledDots = "●".repeat(song.level) + "○".repeat(5 - song.level);

  row.innerHTML = `
    <img class="song-row__thumb" src="${song.thumbnail}" alt="" loading="lazy" />
    <div class="song-row__info">
      <p class="song-row__title" title="${escapeHtml(song.title)}">${escapeHtml(song.title)}</p>
      <p class="song-row__artist" title="${escapeHtml(song.artist)}">${escapeHtml(song.artist)}</p>
      <div class="song-row__meta">
        <span class="level-dots" data-active="${isFavorite}" aria-label="Dificuldade ${song.level} de 5">${filledDots}</span>
        <span class="song-row__duration">${formatDuration(song.durationSeconds)}</span>
      </div>
    </div>
    <div class="song-row__actions">
      <button class="fav-btn" aria-pressed="${isFavorite}" title="Favoritar">${isFavorite ? "★" : "☆"}</button>
      <button class="sing-btn">Cantar</button>
    </div>
  `;

  const favBtn = row.querySelector<HTMLButtonElement>(".fav-btn")!;
  favBtn.addEventListener("click", async (event) => {
    event.stopPropagation();
    const nowFavorite = await toggleFavorite(song.id);
    state.favorites = nowFavorite
      ? new Set(state.favorites).add(song.id)
      : new Set([...state.favorites].filter((id) => id !== song.id));
    favBtn.textContent = nowFavorite ? "★" : "☆";
    favBtn.setAttribute("aria-pressed", String(nowFavorite));
  });

  const singBtn = row.querySelector<HTMLButtonElement>(".sing-btn")!;
  singBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    openPlayer(song.id);
  });
  row.addEventListener("click", () => openPlayer(song.id));

  return row;
}

function openPlayer(songId: string): void {
  const url = chrome.runtime.getURL(`player.html?song=${encodeURIComponent(songId)}`);
  chrome.tabs.create({ url });
}

function escapeHtml(value: string): string {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

init().catch((error) => {
  console.error("[Karaokê YouTube] Erro ao iniciar o popup:", error);
  els.list.innerHTML = `<p class="empty-state" style="display:block">Não foi possível carregar a biblioteca.</p>`;
});
