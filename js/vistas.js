/*
 * QA-TCMM · vistas.js
 * Vistas: genera el HTML de cada módulo (panel, proyectos, casos, ejecución,
 * defectos, reportes y notificaciones) y redibuja la pantalla activa.
 */
const ro = () =>
  role() === 'dev'
    ? '<div class="ro">Tu perfil de Desarrollador permite consultar los casos y actualizar el estado de los defectos que te asignan.</div>'
    : '';
const projSel = () =>
  `<label>Proyecto<select onchange="pid=this.value;edit=null;runCid=null;go()">${S.projects.map((p) => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>`;

function kpis() {
  const cs = pcases(),
    ap = cs.filter((c) => c.est === 'Aprobado').length,
    fa = cs.filter((c) => c.est === 'Fallido').length;
  $('#kpis').innerHTML = [
    [cs.length, 'Casos de prueba', ''],
    [ap, 'Aprobados', 'k-ok'],
    [fa, 'Fallidos', 'k-bad'],
    [openDef().length, 'Defectos abiertos', ''],
    [(cs.length ? Math.round((ap / cs.length) * 100) : 0) + '%', 'Cobertura aprobada', ''],
  ]
    .map((k) => `<div class="kpi ${k[2]}"><b>${k[0]}</b><span>${k[1]}</span></div>`)
    .join('');
}

const V = {
  panel() {
    const cs = pcases(),
      n = (e) => cs.filter((c) => c.est === e).length,
      t = cs.length || 1,
      od = openDef();
    const mine =
      role() === 'dev'
        ? od
            .filter((d) => d.dev === S.me)
            .map((d) => `<tr><td>${d.id}</td><td>${esc(d.resumen)}</td><td>${tag(d.sev)}</td></tr>`)
        : cs
            .filter((c) => c.est !== 'Aprobado')
            .map(
              (c) =>
                `<tr class="${c.est === 'Fallido' ? 'fail' : ''}"><td>${c.id}</td><td>${esc(c.titulo)}</td><td>${tag(c.est)}</td></tr>`,
            );
    const last = S.execs
      .filter((e) => cs.some((c) => c.id === e.cid))
      .slice(-5)
      .reverse()
      .map((e) => `<tr><td>${e.id}</td><td>${esc(cname(e.cid))}</td><td>${tag(e.res)}</td></tr>`)
      .join('');
    return `<h1>Panel de calidad</h1><p class="sub">Estado actual del proyecto de un vistazo.</p><div class="f" style="margin-bottom:14px">${projSel()}</div>
 <div class="g2"><div class="card"><h2>Estado de los casos</h2><div class="stack">${[
   ['Aprobado', 'ok'],
   ['Fallido', 'bad'],
   ['Diseñado', 'n'],
 ]
   .map(([e, k]) => `<i class="s-${k}" style="width:${(n(e) / t) * 100}%"></i>`)
   .join('')}</div>
 <p>${tag('Aprobado')} ${n('Aprobado')} &nbsp; ${tag('Fallido')} ${n('Fallido')} &nbsp; ${tag('Diseñado')} ${n('Diseñado')}</p>
 <h2 style="margin-top:14px">Defectos abiertos por severidad</h2><p>${['Crítica', 'Alta', 'Media', 'Baja'].map((s) => `${tag(s)} ${od.filter((d) => d.sev === s).length}`).join(' &nbsp; ')}</p></div>
 <div class="card"><h2>${role() === 'dev' ? 'Defectos asignados a ti' : 'Casos pendientes de aprobar'}</h2><div class="tw"><table>${mine.join('') || '<tr><td>Todo al día. No tienes pendientes.</td></tr>'}</table></div></div></div>
 <div class="card"><h2>Últimas ejecuciones</h2><div class="tw"><table><tr><th>Código</th><th>Caso</th><th>Resultado</th></tr>${last || '<tr><td colspan="3">Aún no hay ejecuciones.</td></tr>'}</table></div></div>`;
  },
  proy() {
    const rows = S.projects
      .map((p) => {
        const cs = S.cases.filter((c) => c.pid === p.id),
          ap = cs.filter((c) => c.est === 'Aprobado').length,
          cv = cs.length ? Math.round((ap / cs.length) * 100) : 0;
        return `<tr><td>${p.id}</td><td><b>${esc(p.nombre)}</b><br><small>${esc(p.desc)}</small></td><td>${cs.length}</td><td><span class="bar"><i style="width:${cv}%"></i></span>${cv}%</td></tr>`;
      })
      .join('');
    const us = S.users
      .map(
        (u) =>
          `<tr><td>${u.id}</td><td>${esc(u.nombre)}</td><td>${esc(u.email)}</td><td>${tag(u.rol === 'qa' ? 'Analista QA' : 'Desarrollador')}</td></tr>`,
      )
      .join('');
    const q = role() === 'qa';
    return `<h1>Proyectos y usuarios</h1><p class="sub">Espacios de trabajo y equipo que participa en las pruebas.</p>${ro()}
 <div class="card"><h2>Proyectos</h2><div class="tw"><table><tr><th>Código</th><th>Proyecto</th><th>Casos</th><th>Cobertura</th></tr>${rows}</table></div>
 ${q ? `<div class="f" style="margin-top:14px"><label>Nombre del proyecto<input id="pn"></label><label>Descripción<input id="pd"></label></div><div class="row"><button class="b p" onclick="addProj()">Crear proyecto</button></div>` : ''}</div>
 <div class="card"><h2>Usuarios y roles</h2><div class="tw"><table><tr><th>Código</th><th>Nombre</th><th>Correo</th><th>Rol</th></tr>${us}</table></div>
 ${q ? `<div class="f" style="margin-top:14px"><label>Nombre<input id="un"></label><label>Correo<input id="ue" type="email"></label><label>Clave inicial<input id="up"></label><label>Rol<select id="ur"><option value="qa">Analista QA</option><option value="dev">Desarrollador</option></select></label></div><div class="row"><button class="b p" onclick="addUser()">Agregar usuario</button></div>` : ''}</div>`;
  },
  casos() {
    const c = edit ? S.cases.find((x) => x.id === edit) : null;
    return `<h1>Casos de prueba</h1><p class="sub">Cada caso se vincula a un requisito y conserva su historial de versiones.</p>${ro()}
 <div class="card"><div class="f">${projSel()}<label>Buscar por código, título o requisito<input id="fq" value="${esc(fq)}" oninput="fq=this.value;drawCases()"></label>
 <label>Estado<select onchange="fe=this.value;drawCases()">${['', 'Diseñado', 'Aprobado', 'Fallido'].map((x) => `<option value="${x}" ${x === fe ? 'selected' : ''}>${x || 'Todos'}</option>`).join('')}</select></label></div><div class="tw" id="tbl" style="margin-top:10px"></div><div class="row"><button class="b" onclick="dlCases()">Exportar casos a CSV</button></div></div>
 ${
   role() === 'qa'
     ? `<div class="card"><h2>${c ? 'Editar ' + c.id + ' (se guardará como v' + (c.ver + 1) + ')' : 'Nuevo caso de prueba'}</h2>
 <div class="f"><label class="w">Título<input id="ct" value="${c ? esc(c.titulo) : ''}"></label><label>Requisito asociado<input id="cr" placeholder="RF-01" value="${c ? esc(c.req) : ''}"></label>
 <label>Prioridad<select id="cp">${['Alta', 'Media', 'Baja'].map((x) => `<option ${c && c.pri === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
 <label class="w">Precondiciones<input id="cc" value="${c ? esc(c.pre) : ''}"></label>
 <label class="w">Pasos (uno por línea: acción | resultado esperado)<textarea id="cs">${c ? c.steps.map((s) => s.a + ' | ' + s.r).join('\n') : ''}</textarea></label></div>
 <div class="row"><button class="b p" onclick="saveCase()">${c ? 'Guardar nueva versión' : 'Crear caso'}</button>${c ? '<button class="b" onclick="edit=null;go()">Cancelar</button>' : ''}</div></div>`
     : ''
 }`;
  },
  ejec() {
    const list = pcases();
    if (!runCid || !list.some((c) => c.id === runCid)) runCid = list.length ? list[0].id : null;
    const c = list.find((x) => x.id === runCid);
    const steps = c
      ? c.steps
          .map(
            (s, i) =>
              `<div class="step"><div><b>Paso ${i + 1}.</b> ${esc(s.a)}<br><small>Esperado: ${esc(s.r)}</small></div><select id="st${i}" aria-label="Resultado del paso ${i + 1}"><option value="ok">Cumple</option><option value="no">No cumple</option></select><input class="w" id="so${i}" placeholder="Resultado obtenido"></div>`,
          )
          .join('')
      : '';
    return `<h1>Ejecución y evidencias</h1><p class="sub">Ejecuta los pasos, adjunta la evidencia y registra el resultado.</p>${ro()}
 <div class="card"><div class="f">${projSel()}<label>Caso a ejecutar<select onchange="runCid=this.value;go()">${list.map((x) => `<option value="${x.id}" ${x.id === runCid ? 'selected' : ''}>${x.id} · ${esc(x.titulo)}</option>`).join('')}</select></label></div></div>
 ${
   c && role() === 'qa'
     ? `<div class="card"><h2>${c.id} · versión ${c.ver}</h2><small>Precondiciones: ${esc(c.pre)}</small>${steps}
 <div class="f" style="margin-top:12px"><label>Severidad si hay falla<select id="sv"><option>Crítica</option><option>Alta</option><option selected>Media</option><option>Baja</option></select></label><label>Evidencia (imagen de la falla)<input type="file" id="ev" accept="image/*"></label><label class="w">Observaciones (obligatorio si algún paso falla)<input id="ob" placeholder="Describe qué ocurrió"></label></div>
 <div class="row"><button class="b p" onclick="finish()">Finalizar ejecución</button></div></div>`
     : ''
 }
 <div class="card"><h2>Ejecuciones registradas</h2><div class="tw"><table><tr><th>Código</th><th>Caso</th><th>Fecha</th><th>Resultado</th><th>Evidencia</th><th></th></tr>${S.execs
   .filter((e) => list.some((x) => x.id === e.cid))
   .slice()
   .reverse()
   .map(
     (e) =>
       `<tr class="${e.res === 'FALLIDA' ? 'fail' : ''}"><td>${e.id}</td><td>${esc(cname(e.cid))}</td><td>${e.fecha}</td><td>${tag(e.res)}</td><td>${e.img ? 'Imagen adjunta' : esc(e.ev || '—')}</td><td><button class="b" onclick="viewExec('${e.id}')">Ver detalle</button></td></tr>`,
   )
   .join('')}</table></div></div>`;
  },
  defe() {
    // HU-02: filtro por estado y severidad
    const ds = S.defects.filter((d) => (!fds || d.est === fds) && (!fdv || d.sev === fdv));
    const opt = (arr, v, all) =>
      ['', ...arr]
        .map((x) => `<option value="${x}" ${x === v ? 'selected' : ''}>${x || all}</option>`)
        .join('');
    const rows =
      ds
        .map(
          (
            d,
          ) => `<tr class="${d.est !== 'Cerrado' && d.sev === 'Crítica' ? 'fail' : ''}"><td>${d.id}</td><td><b>${esc(d.resumen)}</b> ${d.rec ? tag('Reincidente') : ''}<br><small>${d.cid} · ${esc(cname(d.cid))} · origen ${d.eid}</small></td><td>${tag(d.sev)}</td><td>${tag(d.est)}</td><td>${esc(uname(d.dev))}</td>
 <td><button class="b" onclick="viewExec('${d.eid}')">Ver detalle</button> <button class="b" onclick="viewCom('${d.id}')">Comentarios (${(d.com || []).length})</button> ${role() === 'dev' && d.est !== 'Cerrado' ? `<select aria-label="Cambiar estado de ${d.id}" onchange="setDef('${d.id}',this.value)">${['Asignado', 'En corrección', 'Resuelto'].map((x) => `<option ${x === d.est ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}${role() === 'qa' && d.est === 'Resuelto' ? `<button class="b p" onclick="closeDef('${d.id}')">Cerrar y reprobar</button>` : ''}</td></tr>`,
        )
        .join('') ||
      (S.defects.length
        ? '<tr><td colspan="6">Ningún defecto coincide con los filtros.</td></tr>'
        : '<tr><td colspan="6">No hay defectos. Se crean automáticamente cuando una ejecución falla.</td></tr>');
    return `<h1>Gestión de defectos</h1><p class="sub">Cada defecto queda amarrado a la ejecución y al caso que lo originó.</p>
 <div class="card"><div class="f"><label>Estado<select id="fds" onchange="fds=this.value;go()">${opt(['Asignado', 'En corrección', 'Resuelto', 'Cerrado'], fds, 'Todos')}</select></label><label>Severidad<select id="fdv" onchange="fdv=this.value;go()">${opt(['Crítica', 'Alta', 'Media', 'Baja'], fdv, 'Todas')}</select></label></div>
  <p class="sub" id="fdc" style="margin:10px 0 6px">Mostrando ${ds.length} de ${S.defects.length} defecto(s).</p><div class="tw"><table><tr><th>Código</th><th>Hallazgo</th><th>Severidad</th><th>Estado</th><th>Asignado a</th><th>Acción</th></tr>${rows}</table></div></div>`;
  },
  repo() {
    const cs = pcases(),
      ex = S.execs.filter((e) => cs.some((c) => c.id === e.cid));
    const csv = ['Ejecucion,Caso,Titulo,Fecha,Resultado,Analista,Defecto']
      .concat(
        ex.map((e) => {
          const d = S.defects.find((x) => x.eid === e.id);
          return [
            e.id,
            e.cid,
            '"' + cname(e.cid).replace(/"/g, '""') + '"',
            e.fecha,
            e.res,
            uname(e.by),
            d ? d.id : '',
          ].join(',');
        }),
      )
      .join('\n');
    window.CSV = csv;
    const reqs = [...new Set(cs.map((c) => c.req))]
      .sort()
      .map((r) => {
        const g = cs.filter((c) => c.req === r),
          est = g.some((c) => c.est === 'Fallido')
            ? 'Fallido'
            : g.every((c) => c.est === 'Aprobado')
              ? 'Aprobado'
              : 'Diseñado';
        return `<tr class="${est === 'Fallido' ? 'fail' : ''}"><td><b>${esc(r)}</b></td><td>${g.map((c) => c.id).join(', ')}</td><td>${tag(est)}</td><td>${S.defects.filter((d) => d.est !== 'Cerrado' && g.some((c) => c.id === d.cid)).length}</td></tr>`;
      })
      .join('');
    return `<h1>Reportes</h1><p class="sub">Trazabilidad, resultados y exportación de datos.</p>
 <div class="card"><div class="f">${projSel()}</div>
 <h2 style="margin-top:14px">Matriz de trazabilidad requisito, casos y defectos</h2><div class="tw"><table><tr><th>Requisito</th><th>Casos</th><th>Estado</th><th>Defectos abiertos</th></tr>${reqs || '<tr><td colspan="4">Sin casos.</td></tr>'}</table></div>
 <h2 style="margin-top:14px">Ejecuciones</h2><div class="tw"><table><tr><th>Ejecución</th><th>Caso</th><th>Fecha</th><th>Resultado</th><th>Defecto</th></tr>${
   ex
     .map((e) => {
       const d = S.defects.find((x) => x.eid === e.id);
       return `<tr><td>${e.id}</td><td>${esc(cname(e.cid))}</td><td>${e.fecha}</td><td>${tag(e.res)}</td><td>${d ? d.id : '—'}</td></tr>`;
     })
     .join('') || '<tr><td colspan="5">Sin ejecuciones en este proyecto.</td></tr>'
 }</table></div>
 <div class="row noprint"><button class="b p" onclick="dl()">Descargar CSV</button><button class="b" onclick="window.print()">Imprimir o guardar como PDF</button></div></div>
 <div class="card noprint"><h2>Vista previa del CSV</h2><pre>${esc(csv)}</pre></div>`;
  },
  notif() {
    const ns = S.notifs
      .filter((n) => n.to === S.me)
      .slice()
      .reverse();
    return `<h1>Notificaciones</h1><p class="sub">Avisos de asignación y cambios de estado de los defectos.</p><div class="card">${ns.map((n) => `<div class="nt ${n.l ? '' : 'n'}">${esc(n.txt)}<br><small>${n.f}</small></div>`).join('') || '<p>No tienes notificaciones.</p>'}
 ${ns.some((n) => !n.l) ? '<div class="row"><button class="b" onclick="readAll()">Marcar todas como leídas</button></div>' : ''}</div>`;
  },
};

function drawCases() {
  const r = casosFiltrados()
    .map(
      (
        c,
      ) => `<tr class="${c.est === 'Fallido' ? 'fail' : ''}"><td>${c.id}</td><td><b>${esc(c.titulo)}</b><br><small>Requisito ${esc(c.req)} · ${c.steps.length} paso(s)</small></td><td>${tag(c.pri)}</td><td>${tag(c.est)}</td>
 <td><details><summary>v${c.ver}</summary><small>${c.hist.map((h) => `v${h.v} · ${h.f} · ${esc(h.n)}`).join('<br>')}</small></details></td>
 <td>${role() === 'qa' ? `<button class="b" onclick="edit='${c.id}';go()">Editar</button> <button class="b" onclick="dupCase('${c.id}')">Duplicar</button>${S.execs.some((e) => e.cid === c.id) ? '' : ` <button class="b" onclick="askDel('${c.id}')">Eliminar</button>`}` : ''}</td></tr>`,
    )
    .join('');
  $('#tbl').innerHTML =
    `<table><tr><th>Código</th><th>Caso</th><th>Prioridad</th><th>Estado</th><th>Versión</th><th></th></tr>${r || '<tr><td colspan="6">Ningún caso coincide con la búsqueda. Cambia los filtros o crea uno nuevo.</td></tr>'}</table>`;
}
const A = { casos: drawCases };
function go() {
  document.querySelectorAll('.nav').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  kpis();
  const u = S.notifs.filter((n) => n.to === S.me && !n.l).length;
  $('#nb').textContent = u || '';
  $('#view').innerHTML = V[tab]();
  if (A[tab]) A[tab]();
}
