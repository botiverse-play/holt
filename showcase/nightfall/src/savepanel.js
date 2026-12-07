// The panel a save is exported and imported through. The engine's UI has no text field, so this is plain DOM laid
// over the canvas, in the game's colours: the save as text to copy or paste, and a file to download or choose.
// Where there is no page (a headless run) it returns null and the game says so.

const OUT = '#2a1c12';
const PAPER = '#e4dece';
const FONT = 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif';

function make(doc, tag, css, text) {
  const e = doc.createElement(tag);
  if (css) e.style.cssText = css;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(doc, label, attr, primary) {
  const b = make(doc, 'button', [
    'font: bold 15px ' + FONT, `color: ${primary ? '#fff6dc' : OUT}`, `background: ${primary ? '#74b559' : '#cfc8b6'}`,
    `border: 3px solid ${OUT}`, 'border-radius: 10px', 'padding: 8px 16px', 'cursor: pointer', 'min-width: 96px',
  ].join(';'), label);
  b.type = 'button';
  b.setAttribute(attr, '');
  return b;
}

/**
 * Opens the panel over the page and returns { close }, or null where there is no page to put it on.
 * mode 'export': `text` is the save, shown to copy, and `name` is the file it downloads as.
 * mode 'import': `onImport(text)` is called with what was pasted or read from a file. It returns null when the save
 * was taken (the page then leaves for it), or the reason it was refused, which `why(reason)` turns into a line.
 * `onClose` is called when the panel goes away, however it was closed.
 */
export function openSavePanel({ mode, text = '', name = '', t, onImport, why, onClose }) {
  const doc = typeof document !== 'undefined' ? document : null;
  if (!doc?.body?.appendChild) return null;
  const exporting = mode === 'export';
  const stop = (e) => e.stopPropagation(); // nothing here reaches the game: not a click, not a key
  const root = make(doc, 'div', [
    'position: fixed', 'inset: 0', 'z-index: 2147483000', 'display: flex', 'align-items: center', 'justify-content: center',
    'background: rgba(20, 12, 6, 0.55)', 'padding: 12px', 'box-sizing: border-box',
  ].join(';'));
  root.setAttribute('data-save-panel', mode);
  const box = make(doc, 'div', [
    `font: 15px ${FONT}`, `color: ${OUT}`, `background: ${PAPER}`, `border: 4px solid ${OUT}`, 'border-radius: 14px',
    'padding: 16px 18px', 'width: min(600px, 100%)', 'max-height: 100%', 'overflow: auto', 'box-sizing: border-box',
    'box-shadow: 0 6px 0 rgba(42, 28, 18, 0.55)',
  ].join(';'));
  const title = make(doc, 'h3', 'margin: 0 0 6px; font-size: 20px;', t(exporting ? 'save.title.export' : 'save.title.import'));
  const hint = make(doc, 'p', 'margin: 0 0 10px; font-size: 14px; line-height: 1.45;', t(exporting ? 'save.hint.export' : 'save.hint.import'));
  const area = make(doc, 'textarea', [
    'display: block', 'width: 100%', 'height: 190px', 'box-sizing: border-box', 'resize: vertical', 'padding: 8px',
    'font: 12px/1.35 ui-monospace, "SF Mono", Menlo, Consolas, monospace', 'color: #2a1c12', 'background: #fffaf0',
    'border: 2px solid #2a1c12', 'border-radius: 8px', 'white-space: pre', 'word-break: break-all',
  ].join(';'));
  area.setAttribute('data-save-text', '');
  area.spellcheck = false;
  area.value = text;
  area.readOnly = exporting;
  if (!exporting) area.placeholder = t('save.placeholder');
  const error = make(doc, 'p', 'margin: 8px 0 0; min-height: 20px; font-size: 14px; font-weight: bold; color: #b3261e;');
  error.setAttribute('data-save-error', '');
  const row = make(doc, 'div', 'display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; justify-content: flex-end;');
  const file = make(doc, 'input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.style.display = 'none';
  file.setAttribute('data-save-file', '');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.remove();
    onClose?.(); // the game stops holding the panel: its keys are its own again
  };
  // Nothing here reaches the game: a press stops at the panel on its way up, so the engine's window listeners never
  // see it (WASD in the text must not walk the survivor, a click must not land on the dialog behind). It is stopped
  // on the way up, not on the way down, or the panel's own buttons and text field would get nothing either.
  const onKey = (e) => {
    stop(e);
    if (e.key === 'Escape') close();
  };
  root.addEventListener('keydown', onKey);
  for (const type of ['keyup', 'keypress']) root.addEventListener(type, stop);
  if (exporting) {
    const download = button(doc, t('save.download'), 'data-save-download', true);
    download.onclick = () => {
      try {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = doc.createElement('a');
        a.href = url;
        a.download = name;
        doc.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch { /* this page cannot download: the text is there to copy */ }
    };
    const copy = button(doc, t('save.copy'), 'data-save-copy');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = t('save.copied');
      } catch {
        area.focus();
        area.select();
        try { if (doc.execCommand('copy')) copy.textContent = t('save.copied'); } catch { /* nothing can copy here */ }
      }
    };
    row.append(download, copy, button(doc, t('save.close'), 'data-save-close'));
    row.lastChild.onclick = close;
  } else {
    const choose = button(doc, t('save.choose'), 'data-save-choose');
    choose.onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files?.[0];
      if (!f) return;
      try { area.value = await f.text(); error.textContent = ''; } catch { error.textContent = why('read'); }
      file.value = '';
    };
    const run = button(doc, t('save.import'), 'data-save-import', true);
    run.onclick = () => {
      const refused = onImport(area.value);
      if (refused) error.textContent = why(refused);
      else close(); // the page is leaving for the save
    };
    row.append(file, choose, button(doc, t('save.cancel'), 'data-save-cancel'), run);
    row.children[2].onclick = close;
  }
  box.append(title, hint, area, error, row);
  root.append(box);
  // A press on the dimmed page round the panel closes it; every other press stops at the panel.
  root.addEventListener('pointerdown', (e) => { stop(e); if (e.target === root) close(); });
  for (const type of ['mousedown', 'mouseup', 'mousemove', 'click', 'touchstart', 'touchend', 'touchmove', 'wheel']) root.addEventListener(type, stop);
  doc.body.appendChild(root);
  area.focus();
  if (exporting) area.setSelectionRange(0, 0);
  return { close };
}
