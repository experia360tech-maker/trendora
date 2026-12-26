export type Field = { name: string; label: string; type?: string; value?: unknown; options?: string[] };

// In-page replacement for prompt/confirm/alert. Rejects with 0 when cancelled.
export function dialog(title: string, fields: Field[] = [], info?: unknown): Promise<Record<string, string>> {
  return new Promise((done, cancel) => {
    const el = (tag: string, props: object = {}) => Object.assign(document.createElement(tag), props) as any;
    const box = el('dialog', { className: 'app-dialog' }), form = el('form', { method: 'dialog' });
    form.append(el('h3', { textContent: title }));
    if (info && typeof info === 'object') {
      const table = el('table', { className: 'data-table' });
      Object.entries(info).forEach(([k, v]) => { const tr = el('tr'); tr.append(el('th', { textContent: k.replace(/_/g, ' ') }), el('td', { textContent: v !== null && typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v ?? '—') })); table.append(tr); });
      form.append(table);
    }
    fields.forEach(f => {
      const label = el('label', { textContent: f.label });
      const input = el(f.options ? 'select' : 'input', { name: f.name });
      if (f.options) f.options.forEach(o => input.append(el('option', { value: o, textContent: o })));
      else input.type = f.type || 'text';
      input.value = String(f.value ?? (f.options ? f.options[0] : ''));
      label.append(input); form.append(label);
    });
    const bar = el('div', { className: 'dialog-bar' });
    bar.append(el('button', { value: 'cancel', className: 'btn btn-outline', textContent: 'Cancel', formNoValidate: true }), el('button', { value: 'ok', className: 'btn btn-primary', textContent: 'OK' }));
    form.append(bar); box.append(form); document.body.append(box);
    // Enter in a field should confirm, not press Cancel (the first button).
    form.onkeydown = (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); box.close('ok'); } };
    box.onclose = () => { const values = Object.fromEntries(new FormData(form)) as Record<string, string>; box.remove(); box.returnValue === 'ok' ? done(values) : cancel(0); };
    box.showModal();
  });
}
