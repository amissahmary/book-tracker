const KEY = "library";

export const LISTS = [
  { key: "want", label: "Want to read" },
  { key: "reading", label: "Reading" },
  { key: "finished", label: "Finished" },
];

const emptyLibrary = () => ({ want: [], reading: [], finished: [] });

// Everything lives under one "library" key: { want: [], reading: [], finished: [] }
// Each entry is { book, addedAt } so extras (progress, rating, notes) can be added later.
export function getLibrary() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    return { ...emptyLibrary(), ...stored };
  } catch {
    return emptyLibrary();
  }
}

function saveLibrary(library) {
  try {
    localStorage.setItem(KEY, JSON.stringify(library));
  } catch (error) {
    console.error("Could not save library:", error);
  }
}

// Returns { list, ...entry } or null
export function findBook(id) {
  const library = getLibrary();
  for (const { key } of LISTS) {
    const entry = library[key].find((e) => e.book.id === id);
    if (entry) return { list: key, ...entry };
  }
  return null;
}

export function addBook(book, list) {
  if (findBook(book.id)) return;
  const library = getLibrary();
  library[list].push({ book, addedAt: Date.now() });
  saveLibrary(library);
}

export function moveBook(id, toList) {
  const library = getLibrary();
  const current = findBook(id);
  if (!current || current.list === toList) return;
  library[current.list] = library[current.list].filter((e) => e.book.id !== id);
  const { list, ...entry } = current;
  library[toList].push(entry);
  saveLibrary(library);
}

export function removeBook(id) {
  const library = getLibrary();
  for (const { key } of LISTS) {
    library[key] = library[key].filter((e) => e.book.id !== id);
  }
  saveLibrary(library);
}

// Save extra fields on an entry, e.g. { currentPage }, { rating }, { notes }
export function updateEntry(id, fields) {
  const library = getLibrary();
  for (const { key } of LISTS) {
    const entry = library[key].find((e) => e.book.id === id);
    if (entry) {
      Object.assign(entry, fields);
      saveLibrary(library);
      return;
    }
  }
}