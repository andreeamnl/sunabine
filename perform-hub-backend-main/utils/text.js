// Lowercase without diacritics, for comparing and searching: "Chișinău",
// "Chisinau" and "chisinau" all become "chisinau" (same rule as the website's
// src/utils/text.js)
export const normalizeText = (value = "") =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

// Makes text safe to use inside a regular expression
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
