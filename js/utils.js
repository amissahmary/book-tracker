export function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// Google Books descriptions can contain HTML tags; keep only the text
export function stripHtml(html) {
  return new DOMParser().parseFromString(html ?? "", "text/html").body.textContent.trim();
}