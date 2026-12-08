import { lookupGoogleBook } from "./googleBooks.js";
import { findBook } from "./storage.js";

// Remember the book the person clicked, so the detail page can load it
// (also after a page refresh, within the same tab).
export function rememberBook(book) {
  try {
    sessionStorage.setItem(`book:${book.id}`, JSON.stringify(book));
  } catch (error) {
    console.error("Could not remember book:", error);
  }
}

export function getBaseBook(id) {
  const saved = findBook(id);
  if (saved) return saved.book;
  try {
    return JSON.parse(sessionStorage.getItem(`book:${id}`));
  } catch {
    return null;
  }
}

// Merge Open Library and Google Books. Open Library wins when it has a value;
// Google Books fills the gaps.
export async function getBookDetails(base) {
  const alreadyComplete = base.description && base.pageCount;
  const google = alreadyComplete ? null : await lookupGoogleBook(base);

  return {
    ...base,
    year: base.year ?? yearFrom(google?.publishedDate),
    coverUrl: base.coverUrl ?? google?.coverUrl ?? null,
    subjects: base.subjects?.length ? base.subjects : (google?.categories ?? []),
    description: base.description ?? google?.description ?? null,
    pageCount: base.pageCount ?? google?.pageCount ?? null,
    publisher: base.publisher ?? google?.publisher ?? null,
  };
}

function yearFrom(dateString) {
  const year = parseInt(dateString, 10);
  return Number.isNaN(year) ? null : year;
}