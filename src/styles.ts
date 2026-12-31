// Every page's styles, in the first file: they're one stylesheet anyway, and index.css has
// to come after all of them, however the pages are split. Its classes win ties (`.btn`, `.mono`).
import.meta.glob("./**/*.module.css", { eager: true });
import "./index.css";
