/*
 * QA-TCMM · datos.js
 * Capa de datos y estado: datos de ejemplo (seed), carga y guardado en el navegador,
 * estado global de la interfaz y consultas sobre casos, defectos y usuarios.
 */
const seed = () => ({
  me: null,
  users: [
    { id: 'USR-001', nombre: 'Lizeth Cuta', rol: 'qa', email: 'lizeth@qatcmm.co', pass: 'qa2026' },
    { id: 'USR-002', nombre: 'Juan Gil', rol: 'dev', email: 'juan@qatcmm.co', pass: 'dev2026' },
  ],
  projects: [
    { id: 'PRJ-2026', nombre: 'Módulo Mantenimiento Salud', desc: 'Sistema de auditoría de facturación' },
  ],
  cases: [
    {
      id: 'TC-101',
      pid: 'PRJ-2026',
      titulo: 'Verificar cálculo de copago de usuario',
      req: 'RF-04',
      pre: 'Usuario activo en base de datos',
      pri: 'Alta',
      est: 'Fallido',
      ver: 2,
      steps: [
        { a: 'Enviar trama XML con servicio liquidado', r: 'Respuesta HTTP 200 con valor calculado' },
        { a: 'Consultar el copago en pantalla', r: 'El valor coincide con la tarifa vigente' },
      ],
      hist: [
        { v: 1, f: '2026-09-02', n: 'Creación del caso' },
        { v: 2, f: '2026-09-05', n: 'Se agregó el paso de consulta en pantalla' },
      ],
    },
    {
      id: 'TC-102',
      pid: 'PRJ-2026',
      titulo: 'Rechazar inicio de sesión con clave inválida',
      req: 'RF-01',
      pre: 'Usuario registrado',
      pri: 'Media',
      est: 'Aprobado',
      ver: 1,
      steps: [
        { a: 'Ingresar correo válido y clave incorrecta', r: 'El sistema muestra el mensaje de error' },
      ],
      hist: [{ v: 1, f: '2026-09-02', n: 'Creación del caso' }],
    },
    {
      id: 'TC-103',
      pid: 'PRJ-2026',
      titulo: 'Exportar reporte de auditoría a CSV',
      req: 'RF-09',
      pre: 'Existen ejecuciones registradas',
      pri: 'Baja',
      est: 'Diseñado',
      ver: 1,
      steps: [{ a: 'Abrir Reportes y descargar el CSV', r: 'El archivo contiene una fila por ejecución' }],
      hist: [{ v: 1, f: '2026-09-06', n: 'Creación del caso' }],
    },
  ],
  execs: [
    {
      id: 'EJ-888',
      cid: 'TC-102',
      fecha: '2026-09-04 10:10',
      res: 'APROBADA',
      obs: 'Sin novedades',
      ev: '',
      img: '',
      by: 'USR-001',
      rs: [{ ok: true, n: 'Mensaje de error mostrado' }],
    },
    {
      id: 'EJ-889',
      cid: 'TC-101',
      fecha: '2026-09-05 16:30',
      res: 'FALLIDA',
      obs: 'Time-out en el servicio web de liquidación',
      ev: 'log_timeout.txt',
      img: '',
      by: 'USR-001',
      rs: [
        { ok: true, n: 'HTTP 200 recibido' },
        { ok: false, n: 'Time-out en el servicio web' },
      ],
    },
  ],
  defects: [
    {
      id: 'DEF-501',
      eid: 'EJ-889',
      cid: 'TC-101',
      resumen: 'Excepción NullPointer en cálculo de cuota',
      sev: 'Crítica',
      est: 'Asignado',
      dev: 'USR-002',
      rec: false,
    },
  ],
  notifs: [
    {
      id: 1,
      to: 'USR-002',
      txt: 'Se te asignó DEF-501: Excepción NullPointer en cálculo de cuota',
      f: '2026-09-05 16:31',
      l: false,
    },
  ],
  seq: { tc: 103, ex: 889, df: 501, nt: 1 },
});
const CLAVE_DATOS = 'qatcmm2',
  CLAVE_TEMA = 'qatcmm-tema';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_DATOS)) || seed();
  } catch (e) {
    return seed();
  }
};
let S = load(),
  tab = 'panel',
  pid = S.projects[0].id,
  edit = null,
  runCid = null,
  fq = '',
  fe = '',
  fds = '',
  fdv = '';
const save = () => {
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(S));
  } catch (e) {
    toast('No hay espacio de almacenamiento; la evidencia pesada no se guardó.');
  }
};
const me = () => S.users.find((u) => u.id === S.me),
  role = () => (me() ? me().rol : '');
const cname = (id) => {
  const c = S.cases.find((x) => x.id === id);
  return c ? c.titulo : id;
};
const uname = (id) => (S.users.find((u) => u.id === id) || {}).nombre || '—';
const pcases = () => S.cases.filter((c) => c.pid === pid);
const openDef = () => S.defects.filter((d) => d.est !== 'Cerrado' && pcases().some((c) => c.id === d.cid));
const notify = (to, txt) => {
  if (to) S.notifs.push({ id: ++S.seq.nt, to, txt, f: now(), l: false });
};
const casosFiltrados = () => {
  const q = fq.toLowerCase();
  return pcases().filter(
    (c) => (!fe || c.est === fe) && (c.id + ' ' + c.titulo + ' ' + c.req).toLowerCase().includes(q),
  );
};
