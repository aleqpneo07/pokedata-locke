/**
 * Helper de iconos vectoriales SVG retrofuturistas (sprite inline en index.html).
 * Prefijo interno _rfi* para compatibilidad con bundle_singlefile.py (IIFE).
 */

function _rfiClean(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

export function rfIcon(name, cls = "") {
  const id = _rfiClean(name);
  if (!id) return "";
  const extra = cls ? ` ${cls}` : "";
  return `<svg class="rf-ico${extra}" aria-hidden="true" focusable="false"><use href="#ico-${id}"></use></svg>`;
}
