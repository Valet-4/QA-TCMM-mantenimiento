/*
 * QA-TCMM · utilidades.js
 * Utilidades generales: escape de HTML, fechas, avisos (toast), etiquetas de estado,
 * ventanas modales, lectura de evidencias y descarga de archivos.
 */
const esc = (t) =>
  String(t == null ? '' : t).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const $ = (s) => document.querySelector(s);
const now = () => {
  const d = new Date();
  return d.toISOString().slice(0, 10) + ' ' + d.toTimeString().slice(0, 5);
};
const toast = (m) => {
  const t = $('#toast');
  t.textContent = m;
  t.style.display = 'block';
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.display = 'none'), 3800);
};
const CL = {
  Aprobado: 'ok',
  APROBADA: 'ok',
  Resuelto: 'ok',
  Cerrado: 'n',
  Fallido: 'bad',
  FALLIDA: 'bad',
  Crítica: 'bad',
  Reincidente: 'bad',
  Diseñado: 'n',
  Asignado: 'warn',
  'En corrección': 'warn',
  Alta: 'warn',
  Media: 'info',
  Baja: 'n',
};
const tag = (e) => `<span class="tag t-${CL[e] || 'n'}">${esc(e)}</span>`;
const modal = (h) => {
  const d = $('#dlg');
  d.innerHTML = h + '<div class="row"><button class="b" onclick="dlg.close()">Cerrar</button></div>';
  if (!d.open) d.showModal();
};
const readEv = (f) =>
  new Promise((r) => {
    if (!f || !/^image\//.test(f.type)) return r('');
    const fr = new FileReader();
    fr.onerror = () => r('');
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => r('');
      im.onload = () => {
        const k = Math.min(1, 720 / im.width),
          c = document.createElement('canvas');
        c.width = im.width * k;
        c.height = im.height * k;
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        r(c.toDataURL('image/jpeg', 0.72));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(f);
  });
function dlFile(name, txt) {
  const b = new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
