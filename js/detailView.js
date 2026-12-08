import { getBaseBook, getBookDetails } from "./bookService.js";
import { LISTS, findBook, addBook, moveBook, removeBook } from "./storage.js";
import { escapeHtml, stripHtml } from "./utils.js";

export async function renderDetailView(container, id) {
  const base = getBaseBook(id);
  if (!base) {
    container.innerHTML = `<p class="status error">We couldn't find that book. <a href="#search">Back to search</a></p>`;
    return;
  }

  container.innerHTML = `<p class="status" role="status">Loading details…</p>`;
  const book = await getBookDetails(base);
  if (!location.hash.endsWith(id)) return; // person navigated away while loading
  draw(container, book);
}

function draw(container, book) {
  document.title = `${book.title} · Book Tracker`;
  const cover = book.coverUrl
    ? `<img class="detail-cover" src="${book.coverUrl}" alt="Cover of ${escapeHtml(book.title)}" data-title="${escapeHtml(book.title)}">`
    : `<div class="cover-placeholder detail-cover" aria-hidden="true">${escapeHtml(book.title)}</div>`;

  const facts = [
    book.year && `First published ${book.year}`,
    book.publisher,
    book.pageCount && `${book.pageCount} pages`,
  ].filter(Boolean).map(escapeHtml).join(" · ");

  const description = book.description
    ? `<p class="description">${escapeHtml(stripHtml(book.description))}</p>`
    : `<p class="status">No description available.</p>`;

  const subjects = book.subjects?.length
    ? `<ul class="tags">${book.subjects.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>`
    : "";

  container.innerHTML = `
    <a class="back-link" href="#search">Back to search</a>
    <article class="detail">
      ${cover}
      <div>
        <h2>${escapeHtml(book.title)}</h2>
        <p class="detail-author">${escapeHtml(book.author)}</p>
        <p class="card-meta">${facts}</p>
        <div class="list-buttons" role="group" aria-label="Add to a list"></div>
        ${description}
        ${subjects}
      </div>
    </article>`;

  const buttons = container.querySelector(".list-buttons");
  const refresh = () => drawButtons(buttons, book, refresh);
  refresh();
}

function drawButtons(group, book, refresh) {
  const current = findBook(book.id)?.list ?? null;

  group.innerHTML = LISTS.map(({ key, label }) =>
    `<button class="btn ${current === key ? "" : "btn-outline"}" type="button"
             data-list="${key}" aria-pressed="${current === key}">${label}</button>`
  ).join("") + (current ? `<button class="btn btn-link" type="button" data-remove>Remove from library</button>` : "");

  group.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-remove")) {
      removeBook(book.id);
    } else if (current) {
      moveBook(book.id, button.dataset.list);
    } else {
      addBook(book, button.dataset.list);
    }
    refresh();
  };
}