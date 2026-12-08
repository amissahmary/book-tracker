const SEARCH_URL = "https://openlibrary.org/search.json";
const COVER_URL = "https://covers.openlibrary.org/b";
const FIELDS = "key,title,author_name,first_publish_year,cover_i,subject,isbn";

export function coverUrl(coverId, size = "M") {
  return coverId ? `${COVER_URL}/id/${coverId}-${size}.jpg` : null;
}

export async function searchBooks(query, limit = 20) {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(query)}&limit=${limit}&fields=${FIELDS}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Open Library error (${response.status})`);
  const data = await response.json();
  return data.docs.map(cleanBook);
}

function cleanBook(doc) {
  return {
    id: doc.key.replace("/works/", ""),
    title: doc.title ?? "Untitled",
    author: doc.author_name?.[0] ?? "Unknown author",
    year: doc.first_publish_year ?? null,
    coverId: doc.cover_i ?? null,
    coverUrl: coverUrl(doc.cover_i),
    subjects: (doc.subject ?? []).slice(0, 5),
    isbn: doc.isbn?.[0] ?? null,
  };
}