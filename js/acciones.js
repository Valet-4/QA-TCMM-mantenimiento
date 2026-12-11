/*
 * QA-TCMM · acciones.js
 * Acciones del usuario: sesión, proyectos, usuarios, casos, ejecuciones, defectos,
 * comentarios, notificaciones y exportaciones.
 */
function login() {
  const u = S.users.find((x) => x.email === $('#le').value.trim().toLowerCase() && x.pass === $('#lp').value);
  if (!u) {
    $('#lerr').textContent = 'Correo o clave incorrectos. Usa una de las cuentas de ejemplo.';
    return;
  }
  $('#lerr').textContent = '';
  S.me = u.id;
  tab = u.rol === 'dev' ? 'defe' : 'panel';
  save();
  boot();
}
function logout() {
  S.me = null;
  save();
  boot();
}
function addProj() {
  const n = $('#pn').value.trim();
  if (!n) return toast('Escribe el nombre del proyecto.');
  S.projects.push({ id: 'PRJ-' + (2026 + S.projects.length), nombre: n, desc: $('#pd').value.trim() });
  save();
  toast('Proyecto creado.');
  go();
}
function addUser() {
  const n = $('#un').value.trim(),
    e = $('#ue').value.trim().toLowerCase(),
    p = $('#up').value;
  if (!n || !e || !p) return toast('Completa nombre, correo y clave inicial.');
  if (S.users.some((u) => u.email === e)) return toast('Ya existe un usuario con ese correo.');
  S.users.push({ id: 'USR-00' + (S.users.length + 1), nombre: n, rol: $('#ur').value, email: e, pass: p });
  save();
  toast('Usuario agregado.');
  go();
}
function saveCase() {
  const t = $('#ct').value.trim(),
    r = $('#cr').value.trim(),
    st = $('#cs')
      .value.split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const p = l.split('|');
        return { a: p[0].trim(), r: (p[1] || '').trim() };
      });
  if (!t || !r) return toast('Completa el título y el requisito asociado.');
  if (!st.length || st.some((s) => !s.r))
    return toast('Cada paso necesita acción y resultado esperado, separados por |.');
  const f = now().slice(0, 10);
  if (edit) {
    const c = S.cases.find((x) => x.id === edit);
    Object.assign(c, {
      titulo: t,
      req: r,
      pre: $('#cc').value,
      pri: $('#cp').value,
      steps: st,
      est: 'Diseñado',
    });
    c.ver++;
    c.hist.push({ v: c.ver, f, n: 'Modificación del caso' });
    toast(c.id + ' guardado como versión ' + c.ver + '.');
    edit = null;
  } else {
    S.cases.push({
      id: 'TC-' + ++S.seq.tc,
      pid,
      titulo: t,
      req: r,
      pre: $('#cc').value,
      pri: $('#cp').value,
      est: 'Diseñado',
      ver: 1,
      steps: st,
      hist: [{ v: 1, f, n: 'Creación del caso' }],
    });
    toast('Caso creado correctamente.');
  }
  save();
  go();
}
function dupCase(id) {
  const c = JSON.parse(JSON.stringify(S.cases.find((x) => x.id === id))),
    f = now().slice(0, 10);
  Object.assign(c, {
    id: 'TC-' + ++S.seq.tc,
    titulo: c.titulo + ' (copia)',
    est: 'Diseñado',
    ver: 1,
    hist: [{ v: 1, f, n: 'Duplicado de ' + id }],
  });
  S.cases.push(c);
  save();
  toast('Caso duplicado como ' + c.id + '.');
  go();
}
// HU-04: solo se eliminan casos sin ejecuciones, para no perder trazabilidad
function askDel(id) {
  modal(
    `<h2>Eliminar ${id}</h2><p>¿Seguro que quieres eliminar <b>${esc(cname(id))}</b>? Esta acción no se puede deshacer.</p><div class="row"><button class="b p" onclick="delCase('${id}')">Sí, eliminar</button></div>`,
  );
}
function delCase(id) {
  if (S.execs.some((e) => e.cid === id)) {
    dlg.close();
    return toast('No se puede eliminar: el caso tiene ejecuciones registradas.');
  }
  S.cases = S.cases.filter((c) => c.id !== id);
  if (edit === id) edit = null;
  save();
  dlg.close();
  toast('Caso ' + id + ' eliminado.');
  go();
}
async function finish() {
  const c = S.cases.find((x) => x.id === runCid),
    rs = c.steps.map((s, i) => ({ ok: $('#st' + i).value === 'ok', n: $('#so' + i).value.trim() })),
    bad = rs.map((r, i) => (r.ok ? -1 : i)).filter((i) => i >= 0),
    ob = $('#ob').value.trim();
  if (bad.length && !ob) return toast('Describe el fallo en Observaciones antes de finalizar.');
  const f = $('#ev').files[0],
    img = await readEv(f),
    e = {
      id: 'EJ-' + ++S.seq.ex,
      cid: c.id,
      fecha: now(),
      res: bad.length ? 'FALLIDA' : 'APROBADA',
      obs: ob,
      ev: f ? f.name : '',
      img,
      by: S.me,
      rs,
    };
  S.execs.push(e);
  c.est = bad.length ? 'Fallido' : 'Aprobado';
  if (bad.length) {
    const dev = S.users.find((u) => u.rol === 'dev'),
      rec = S.defects.some((x) => x.cid === c.id && x.est === 'Cerrado'),
      d = {
        id: 'DEF-' + ++S.seq.df,
        eid: e.id,
        cid: c.id,
        resumen: 'Falla en el paso ' + (bad[0] + 1) + ': ' + c.steps[bad[0]].a,
        sev: $('#sv').value,
        est: 'Asignado',
        dev: dev ? dev.id : '',
        rec,
      };
    S.defects.push(d);
    notify(d.dev, 'Se te asignó ' + d.id + (rec ? ' (reincidente)' : '') + ': ' + d.resumen);
    toast(
      rec
        ? 'Falla reincidente: este caso ya tenía un defecto cerrado. Se creó ' + d.id + '.'
        : 'Ejecución fallida. Se creó ' + d.id + ' y se notificó al desarrollador.',
    );
  } else toast('Ejecución aprobada. Estado del caso actualizado.');
  save();
  go();
}
function viewExec(id) {
  const e = S.execs.find((x) => x.id === id),
    c = S.cases.find((x) => x.id === e.cid);
  modal(`<h2>${e.id} · ${esc(c.titulo)}</h2><p>${tag(e.res)} <small>${e.fecha} · ${esc(uname(e.by))}</small></p><div class="tw"><table><tr><th>Paso</th><th>Esperado</th><th>Resultado</th></tr>${c.steps
    .map((s, i) => {
      const r = (e.rs || [])[i] || {};
      return `<tr><td>${i + 1}. ${esc(s.a)}</td><td>${esc(s.r)}</td><td>${tag(r.ok ? 'Aprobado' : 'Fallido')}<br><small>${esc(r.n || '')}</small></td></tr>`;
    })
    .join('')}</table></div>
 <p><b>Observaciones:</b> ${esc(e.obs || '—')}</p>${e.img ? `<img class="ev" alt="Evidencia de la ejecución ${e.id}" src="${e.img}">` : `<p><small>Evidencia: ${esc(e.ev || 'sin archivo adjunto')}</small></p>`}`);
}
function setDef(id, v) {
  const d = S.defects.find((x) => x.id === id),
    e = S.execs.find((x) => x.id === d.eid);
  d.est = v;
  if (v === 'Resuelto')
    notify(e.by, d.id + ' fue resuelto por ' + uname(S.me) + '. Ya puedes volver a probar ' + d.cid + '.');
  save();
  toast('Estado actualizado a ' + v + '.');
  go();
}
function closeDef(id) {
  const d = S.defects.find((x) => x.id === id);
  d.est = 'Cerrado';
  S.cases.find((c) => c.id === d.cid).est = 'Diseñado';
  notify(d.dev, d.id + ' fue cerrado por QA.');
  save();
  toast('Defecto cerrado. El caso quedó listo para una nueva ejecución.');
  go();
}
// HU-03: comentarios entre el analista QA y el desarrollador en cada defecto
function viewCom(id) {
  const d = S.defects.find((x) => x.id === id),
    cs = d.com || [];
  modal(`<h2>Comentarios de ${d.id}</h2><p><small>${esc(d.resumen)}</small></p>${cs.map((c) => `<div class="nt"><b>${esc(uname(c.by))}</b> <small>${c.f}</small><br>${esc(c.t)}</div>`).join('') || '<p>Aún no hay comentarios en este defecto.</p>'}
 <label class="f" style="margin-top:12px"><span class="w"><small>Nuevo comentario</small><textarea id="ctx" placeholder="Escribe un avance, una duda o la causa encontrada"></textarea></span></label>
 <div class="row"><button class="b p" onclick="addCom('${d.id}')">Agregar comentario</button></div>`);
}
function addCom(id) {
  const t = $('#ctx').value.trim();
  if (!t) return toast('Escribe el comentario antes de agregarlo.');
  const d = S.defects.find((x) => x.id === id),
    e = S.execs.find((x) => x.id === d.eid);
  (d.com = d.com || []).push({ by: S.me, f: now(), t });
  notify(role() === 'dev' ? e.by : d.dev, uname(S.me) + ' comentó en ' + d.id + ': ' + t.slice(0, 60));
  save();
  toast('Comentario agregado.');
  go();
  viewCom(id);
}
function readAll() {
  S.notifs.forEach((n) => {
    if (n.to === S.me) n.l = true;
  });
  save();
  go();
}
function dl() {
  dlFile('reporte-ejecuciones-' + pid + '.csv', window.CSV);
  toast('Reporte CSV descargado.');
}
// HU-05: exporta los casos visibles (respeta la búsqueda y el filtro de estado)
function dlCases() {
  const cs = casosFiltrados();
  if (!cs.length) return toast('No hay casos para exportar con los filtros actuales.');
  const qt = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  dlFile(
    'casos-de-prueba-' + pid + '.csv',
    ['Codigo,Titulo,Requisito,Prioridad,Estado,Version,Pasos']
      .concat(
        cs.map((c) =>
          [
            c.id,
            qt(c.titulo),
            c.req,
            c.pri,
            c.est,
            c.ver,
            qt(c.steps.map((s, i) => i + 1 + '. ' + s.a + ' -> ' + s.r).join(' / ')),
          ].join(','),
        ),
      )
      .join('\n'),
  );
  toast(cs.length + ' caso(s) exportado(s) a CSV.');
}
function reset() {
  S = seed();
  pid = S.projects[0].id;
  edit = null;
  runCid = null;
  save();
  toast('Datos de ejemplo restablecidos. Inicia sesión de nuevo.');
  boot();
}
