import { renderSearchView } from "./searchView.js";
import { renderLibraryView } from "./libraryView.js";
import { renderDetailView } from "./detailView.js";

const app = document.getElementById("app");
const views = { search: renderSearchView, library: renderLibraryView };
const TITLES = { search: "Search", library: "My Library" };

function route() {
  const hash = location.hash.slice(1);
  app.innerHTML = "";

  let name = hash in views ? hash : "search";
  if (hash.startsWith("book/")) {
    name = "search"; // keep "Search" highlighted while viewing a book
    renderDetailView(app, hash.slice("book/".length));
  } else {
    views[name](app);
  }
  document.title = hash.startsWith("book/") ? "Book details · Book Tracker" : `${TITLES[name]} · Book Tracker`;
  document.querySelectorAll("nav a").forEach((link) => {
    link.toggleAttribute("aria-current", link.dataset.view === name);
    if (link.dataset.view === name) link.setAttribute("aria-current", "page");
  });
}

window.addEventListener("hashchange", () => {
  route();
  app.focus(); // move keyboard and screen reader users to the new page
});
route();

// If a cover image fails to load, swap in the text placeholder
document.addEventListener("error", (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const placeholder = document.createElement("div");
  placeholder.className = `cover-placeholder ${img.className}`;
  placeholder.setAttribute("aria-hidden", "true");
  placeholder.textContent = img.dataset.title ?? "";
  img.replaceWith(placeholder);
}, true);