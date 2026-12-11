/*
 * QA-TCMM · app.js
 * Arranque de la aplicación: tema claro/oscuro, eventos de navegación e inicio de sesión.
 */
function boot() {
  $('#login').style.display = S.me ? 'none' : 'flex';
  if (S.me) {
    $('#wn').innerHTML = `<b>${esc(me().nombre)}</b>${role() === 'qa' ? 'Analista QA' : 'Desarrollador'}`;
    go();
  }
}
// HU-01: el usuario elige el tema y la preferencia se recuerda entre sesiones
const sysDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
function applyTheme() {
  let t = null;
  try {
    t = localStorage.getItem(CLAVE_TEMA);
  } catch (e) {}
  if (t) document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : sysDark();
  $('#thm').textContent = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme || (sysDark() ? 'dark' : 'light'),
    n = t === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(CLAVE_TEMA, n);
  } catch (e) {}
  applyTheme();
  toast('Tema ' + (n === 'dark' ? 'oscuro' : 'claro') + ' aplicado.');
}
document.querySelectorAll('.nav').forEach(
  (b) =>
    (b.onclick = () => {
      tab = b.dataset.t;
      edit = null;
      go();
    }),
);
$('#lgo').onclick = login;
$('#lp').onkeydown = (e) => {
  if (e.key === 'Enter') login();
};
$('#fq1').onclick = () => {
  $('#le').value = 'lizeth@qatcmm.co';
  $('#lp').value = 'qa2026';
};
$('#fq2').onclick = () => {
  $('#le').value = 'juan@qatcmm.co';
  $('#lp').value = 'dev2026';
};
applyTheme();
boot();
