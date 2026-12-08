const API_URL = "https://www.googleapis.com/books/v1/volumes";

// Returns a cleaned object, or null if nothing is found or the request fails.
// It never throws, so the detail page still works when Google Books is down.
export async function lookupGoogleBook({ isbn, title, author }) {
  const query = isbn
    ? `isbn:${isbn}`
    : `intitle:${title}${author ? `+inauthor:${author}` : ""}`;

  try {
    const response = await fetch(`${API_URL}?q=${encodeURIComponent(query)}&maxResults=1`);
    if (!response.ok) return null;
    const data = await response.json();
    const info = data.items?.[0]?.volumeInfo;
    return info ? cleanVolume(info) : null;
  } catch (error) {
    console.error("Google Books lookup failed:", error);
    return null;
  }
}

function cleanVolume(info) {
  const thumbnail = info.imageLinks?.thumbnail ?? null;
  return {
    description: info.description ?? null,
    pageCount: info.pageCount ?? null,
    publisher: info.publisher ?? null,
    publishedDate: info.publishedDate ?? null,
    categories: info.categories ?? [],
    coverUrl: thumbnail ? thumbnail.replace("http://", "https://") : null,
  };
}