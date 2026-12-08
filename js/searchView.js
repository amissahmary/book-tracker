import { searchBooks } from "./openLibrary.js";
import { rememberBook } from "./bookService.js";
import { escapeHtml } from "./utils.js";

export function renderSearchView(container) {
  container.innerHTML = `
    <h2>Find a book</h2>
    <form class="search-form" role="search">
      <label class="visually-hidden" for="q">Title, author or ISBN</label>
      <input id="q" name="q" type="search" placeholder="Title, author or ISBN" required>
      <button class="btn" type="submit">Search</button>
    </form>
    <p class="status" role="status" aria-live="polite"></p>
    <ul class="results"></ul>`;

  const form = container.querySelector("form");
  const status = container.querySelector(".status");
  const results = container.querySelector(".results");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = form.q.value.trim();
    if (!query) return;

    sessionStorage.setItem("lastQuery", query);
    status.className = "status";
    status.textContent = "Searching…";
    results.innerHTML = "";

    try {
      const books = await searchBooks(query);
      if (books.length === 0) {
        status.textContent = `No books found for "${query}". Try a different title or author.`;
        return;
      }
      status.textContent = `${books.length} results`;
      results.append(...books.map((book) => createCard(book)));
    } catch (error) {
      console.error(error);
      status.className = "status error";
      status.textContent = "Search failed. Check your connection and try again.";
    }
  });

  const lastQuery = sessionStorage.getItem("lastQuery");
  if (lastQuery) {
    form.q.value = lastQuery;
    form.requestSubmit();
  }
}

function createCard(book) {
  const li = document.createElement("li");
  const cover = book.coverUrl
    ? `<img src="${book.coverUrl}" alt="" data-title="${escapeHtml(book.title)}" loading="lazy">`
    : `<div class="cover-placeholder" aria-hidden="true">${escapeHtml(book.title)}</div>`;
  li.innerHTML = `
    <a class="card" href="#book/${book.id}">
      ${cover}
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(book.title)}</h3>
        <p class="card-meta">${escapeHtml(book.author)}${book.year ? `, ${book.year}` : ""}</p>
      </div>
    </a>`;
  li.querySelector("a").addEventListener("click", () => rememberBook(book));
  return li;
}