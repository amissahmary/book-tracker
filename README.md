# Book Tracker

A small web app for finding books, keeping reading lists and tracking your progress. Everything you save stays in your own browser.

**Live site:**  https://amissahmary.github.io/book-tracker/

## Features
- Search books by title, author or ISBN (Open Library).
- Book details that combine Open Library and Google Books data (description, page count, publisher).
- Three lists: Want to read, Reading, Finished.
- Reading progress bar with a current-page input.
- Star rating and notes for finished books.
- Sort and filter each list, plus a statistics summary.
- Works on phones and desktops, with keyboard navigation.

## Built with
HTML, CSS and vanilla JavaScript (ES modules). No frameworks and no build step.

- [Open Library Search API](https://openlibrary.org/dev/docs/api/search) for search and covers
- [Google Books API](https://developers.google.com/books) for extra details
- `localStorage` for saving the library (key: `library`)

## Run it locally
ES modules do not work when you open the file directly, so use a local server:

1. Open the folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

## Project structure
```
index.html
manifest.webmanifest
css/styles.css
icons/                 favicon and app icons
js/
  main.js              routing, page titles, image fallback
  openLibrary.js       search API + cover URLs
  googleBooks.js       details lookup (ISBN or title + author)
  bookService.js       merges both APIs into one book object
  storage.js           get, add, move, update and remove books
  searchView.js        search form and results
  detailView.js        book details and add-to-list buttons
  libraryView.js       tabs, progress, ratings, notes, stats
  utils.js             text helpers
```

## Data and privacy
The library is stored only in this browser. Clearing site data or switching browsers or devices starts you with an empty library.

## Credits
Book data and covers from Open Library and Google Books.