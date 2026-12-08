import { LISTS, getLibrary, moveBook, removeBook, updateEntry } from "./storage.js";
import { escapeHtml } from "./utils.js";

// View state lives at module level so tab, sort and filter survive switching pages
let activeTab = "want";
let sortBy = "added";
let filterText = "";

const SORTS = {
  added: { label: "Recently added", compare: (a, b) => b.addedAt - a.addedAt },
  title: { label: "Title (A–Z)", compare: (a, b) => a.book.title.localeCompare(b.book.title) },
  author: { label: "Author (A–Z)", compare: (a, b) => a.book.author.localeCompare(b.book.author) },
  rating: { label: "Rating (highest first)", compare: (a, b) => (b.rating ?? 0) - (a.rating ?? 0), onlyIn: "finished" },
};

const labelOf = (key) => LISTS.find((l) => l.key === key).label;

export function renderLibraryView(container) {
  container.innerHTML = `
    <h2>My Library</h2>
    <dl class="stats" id="stats" aria-label="Reading statistics"></dl>
    <div class="tabs" role="tablist" aria-label="Reading lists"></div>
    <div class="library-controls">
      <label>Filter <input id="filter" type="search" placeholder="Title or author"></label>
      <label>Sort by <select id="sort"></select></label>
    </div>
    <p class="status" id="lib-status" role="status" aria-live="polite"></p>
    <div id="panel" role="tabpanel"></div>`;

  const tabs = container.querySelector(".tabs");
  const filter = container.querySelector("#filter");
  const sort = container.querySelector("#sort");
  const panel = container.querySelector("#panel");
  const status = container.querySelector("#lib-status");
  const stats = container.querySelector("#stats");

  filter.value = filterText;

  // ----- drawing -----
  function drawStats() {
    const library = getLibrary();
    const total = LISTS.reduce((n, l) => n + library[l.key].length, 0);
    if (total === 0) { stats.innerHTML = ""; return; }

    const rated = library.finished.filter((e) => e.rating > 0);
    const average = rated.reduce((n, e) => n + e.rating, 0) / (rated.length || 1);
    const pagesRead =
      library.finished.reduce((n, e) => n + (e.book.pageCount ?? 0), 0) +
      library.reading.reduce((n, e) => n + (e.currentPage ?? 0), 0);

    const items = [
      ["Books finished", library.finished.length],
      ["Pages read", pagesRead.toLocaleString()],
      ["Average rating", rated.length ? `${average.toFixed(1)} / 5` : "–"],
      ["Currently reading", library.reading.length],
    ];
    stats.innerHTML = items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
  }

  function drawTabs() {
    const library = getLibrary();
    tabs.innerHTML = LISTS.map(({ key, label }) => `
      <button class="tab" role="tab" type="button" data-tab="${key}" id="tab-${key}"
              aria-selected="${key === activeTab}" aria-controls="panel"
              tabindex="${key === activeTab ? 0 : -1}">${label} (${library[key].length})</button>`).join("");
    panel.setAttribute("aria-labelledby", `tab-${activeTab}`);
    drawStats();
  }

  function drawSortOptions() {
    const available = Object.entries(SORTS).filter(([, s]) => !s.onlyIn || s.onlyIn === activeTab);
    if (!available.some(([key]) => key === sortBy)) sortBy = "added";
    sort.innerHTML = available.map(([key, s]) =>
      `<option value="${key}" ${key === sortBy ? "selected" : ""}>${s.label}</option>`).join("");
  }

  function drawList() {
    const entries = getLibrary()[activeTab];
    const query = filterText.trim().toLowerCase();
    const shown = entries
      .filter((e) => !query || `${e.book.title} ${e.book.author}`.toLowerCase().includes(query))
      .sort(SORTS[sortBy].compare);

    if (entries.length === 0) {
      panel.innerHTML = `<p class="status">Nothing in "${labelOf(activeTab)}" yet. <a href="#search">Search for a book</a> to add one.</p>`;
    } else if (shown.length === 0) {
      panel.innerHTML = `<p class="status">No books match "${escapeHtml(filterText)}".</p>`;
    } else {
      panel.innerHTML = `<ul class="library-list">${shown.map(itemHtml).join("")}</ul>`;
    }
  }

  function setTab(key, focus = false) {
    activeTab = key;
    drawTabs();
    drawSortOptions();
    drawList();
    if (focus) tabs.querySelector(`#tab-${key}`).focus();
  }

  // ----- events -----
  tabs.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) setTab(tab.dataset.tab);
  });

  tabs.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const keys = LISTS.map((l) => l.key);
    const step = e.key === "ArrowRight" ? 1 : -1;
    setTab(keys[(keys.indexOf(activeTab) + step + keys.length) % keys.length], true);
  });

  filter.addEventListener("input", () => { filterText = filter.value; drawList(); });
  sort.addEventListener("change", () => { sortBy = sort.value; drawList(); });

  panel.addEventListener("click", (e) => {
    const item = e.target.closest("[data-id]");
    if (!item) return;
    const id = item.dataset.id;

    const star = e.target.closest("[data-star]");
    if (star) {
      const value = Number(star.dataset.star);
      const current = findEntry(id)?.rating ?? 0;
      const rating = current === value ? 0 : value; // clicking the same star clears it
      updateEntry(id, { rating });
      item.querySelector(".rating").innerHTML = starsHtml(rating);
      drawStats();
      if (sortBy === "rating") drawList();
      return;
    }

    if (e.target.closest("[data-remove]")) {
      const title = findEntry(id)?.book.title ?? "this book";
      if (!confirm(`Remove "${title}" from your library?`)) return;
      removeBook(id);
      status.textContent = `Removed "${title}".`;
      drawTabs();
      drawList();
    }
  });

  panel.addEventListener("change", (e) => {
    const item = e.target.closest("[data-id]");
    if (!item) return;
    const id = item.dataset.id;

    if (e.target.matches("[data-move]")) {
      const to = e.target.value;
      const entry = findEntry(id);
      moveBook(id, to);
      if (to === "finished" && entry.book.pageCount) updateEntry(id, { currentPage: entry.book.pageCount });
      status.textContent = `Moved "${entry.book.title}" to ${labelOf(to)}.`;
      drawTabs();
      drawSortOptions();
      drawList();
    } else if (e.target.matches("[data-page]")) {
      const max = Number(e.target.max) || Infinity;
      const page = Math.min(Math.max(parseInt(e.target.value, 10) || 0, 0), max);
      e.target.value = page;
      updateEntry(id, { currentPage: page });
      updateProgress(item, page, findEntry(id).book.pageCount);
      drawStats();
    } else if (e.target.matches("[data-notes]")) {
      updateEntry(id, { notes: e.target.value });
      status.textContent = "Notes saved.";
    }
  });

  drawTabs();
  drawSortOptions();
  drawList();
}

// ----- helpers -----
function findEntry(id) {
  const library = getLibrary();
  for (const { key } of LISTS) {
    const entry = library[key].find((e) => e.book.id === id);
    if (entry) return entry;
  }
  return null;
}

function percent(page, total) {
  if (!total) return 0;
  return Math.min(100, Math.round(((page ?? 0) / total) * 100));
}

function updateProgress(item, page, total) {
  const bar = item.querySelector(".progress");
  if (!bar) return;
  const pct = percent(page, total);
  bar.setAttribute("aria-valuenow", pct);
  bar.firstElementChild.style.width = `${pct}%`;
  item.querySelector(".progress-pct").textContent = `${pct}%`;
}

function starsHtml(rating = 0) {
  return [1, 2, 3, 4, 5].map((i) => `
    <button class="star" type="button" data-star="${i}" aria-pressed="${i <= rating}"
            aria-label="${i} ${i === 1 ? "star" : "stars"}">${i <= rating ? "★" : "☆"}</button>`).join("");
}

function itemHtml(entry) {
  const { book, currentPage, rating, notes } = entry;
  const list = activeTab;

  const cover = book.coverUrl
    ? `<img class="thumb" src="${book.coverUrl}" alt="" data-title="${escapeHtml(book.title)}" loading="lazy">`
    : `<div class="cover-placeholder thumb" aria-hidden="true">${escapeHtml(book.title)}</div>`;

  let extras = "";
  if (list === "reading") {
    const pct = percent(currentPage, book.pageCount);
    extras = `
      <div class="progress-row">
        ${book.pageCount ? `
          <div class="progress" role="progressbar" aria-label="Reading progress"
               aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
          <span class="progress-pct">${pct}%</span>` : ""}
        <label>Current page
          <input type="number" min="0" ${book.pageCount ? `max="${book.pageCount}"` : ""}
                 value="${currentPage ?? 0}" data-page>
        </label>
        ${book.pageCount ? `<span class="card-meta">of ${book.pageCount}</span>` : ""}
      </div>`;
  } else if (list === "finished") {
    extras = `
      <div class="rating" role="group" aria-label="Rating">${starsHtml(rating)}</div>
      <label class="notes">Notes
        <textarea rows="3" data-notes>${escapeHtml(notes ?? "")}</textarea>
      </label>`;
  }

  return `
    <li class="library-item" data-id="${book.id}">
      ${cover}
      <div class="item-body">
        <h3 class="card-title"><a href="#book/${book.id}">${escapeHtml(book.title)}</a></h3>
        <p class="card-meta">${escapeHtml(book.author)}${book.year ? `, ${book.year}` : ""}</p>
        ${extras}
        <div class="item-actions">
          <label>Move to
            <select data-move>
              ${LISTS.map((l) => `<option value="${l.key}" ${l.key === list ? "selected" : ""}>${l.label}</option>`).join("")}
            </select>
          </label>
          <button class="btn btn-link" type="button" data-remove>Remove</button>
        </div>
      </div>
    </li>`;
}