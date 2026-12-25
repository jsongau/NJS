// Coach portal: one door for every modal layer (the sign-in gate, focus mode, the day-complete card and every sheet).
// Each is a <dialog> opened with showModal(), so the page behind is inert and Tab stays inside. This module adds
// what the browser does not: the Back button closes the top layer instead of leaving the page, and focus goes back
// to the control that opened it (Mary's phone rule 5).
const stack = [];      // open layers, newest last
let skipPop = 0;       // history.back() calls of our own that are still on their way

if (typeof addEventListener === 'function') {
  addEventListener('popstate', () => {
    if (skipPop > 0) { skipPop--; return; }
    const top = stack[stack.length - 1];
    if (top && top.back) { top.popped = true; top.dlg.close(); }
  });
}

// opener: the element to focus again on close, or a function that finds it then (the screen may have been redrawn).
// back: false for a layer the Back button should not close (the sign-in gate).
export function openModal(dlg, { opener = document.activeElement, back = true, onClose = null } = {}) {
  if (dlg.open) return;
  const entry = { dlg, back, popped: false };
  stack.push(entry);
  if (back) { try { history.pushState({ ptLayer: stack.length }, ''); } catch { entry.back = false; } }
  dlg.showModal();
  dlg.addEventListener('close', function done() {
    dlg.removeEventListener('close', done);
    const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1);
    // Closed by its own button or Esc: take our history entry away again, quietly.
    if (entry.back && !entry.popped) { skipPop++; try { history.back(); } catch { skipPop--; } }
    try { onClose?.(); } catch { /* the layer's own tidy-up must not stop focus going home */ }
    const o = typeof opener === 'function' ? opener() : opener;
    if (o && o.isConnected && !o.disabled && typeof o.focus === 'function' && !document.querySelector('dialog[open]')) o.focus({ preventScroll: true });
  });
}
export const topModal = () => stack[stack.length - 1]?.dlg || null;

// A bottom sheet (a centred card from 700px). Built on open, removed on close. Returns the dialog.
// A visible Close button, the backdrop and Esc all close it. There is no grabber: one that does not drag would lie.
let n = 0;
export function openSheet(root, { title, body, opener, cls = '', onClose = null }) {
  const dlg = document.createElement('dialog'), id = 'pt-sheet-h' + (++n);
  dlg.className = 'pt-sheet ' + cls; dlg.setAttribute('aria-labelledby', id);
  dlg.innerHTML = `<div class="pt-sheet-in"><div class="pt-sheet-top"><h2 class="pt-h2" id="${id}">${title}</h2><button type="button" class="pt-sheet-x" data-sheet-x aria-label="Close">&times;</button></div>${body}</div>`;
  root.appendChild(dlg);
  // The dialog has no padding of its own, so a click whose target is the dialog itself landed on the backdrop.
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-sheet-x]')) dlg.close(); });
  openModal(dlg, { opener, onClose: () => { try { onClose?.(); } finally { dlg.remove(); } } });
  return dlg;
}
