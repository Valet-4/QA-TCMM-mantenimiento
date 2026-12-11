/*
 * QA-TCMM · Suite de pruebas de regresión (Actividad 6 · Reingeniería)
 *
 * Verifica que el comportamiento visible de la aplicación sea el mismo antes y
 * después de la reingeniería. Se ejecuta en el navegador, sin instalar nada:
 *   1. Abra index.html en Chrome o Edge.
 *   2. Presione F12 y vaya a la pestaña "Console" (Consola).
 *   3. Si el navegador lo pide, escriba:  allow pasting  y presione Enter.
 *   4. Pegue todo este archivo y presione Enter.
 * Advertencia: la suite restablece los datos de ejemplo de la aplicación.
 */
(async () => {
  const pausa = (ms = 60) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const boton = (texto) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(texto) && b.offsetParent !== null);
  const vista = () => q('#view').textContent;
  const ir = async (t) => { q(`.nav[data-t="${t}"]`).click(); await pausa(); };
  const elegir = async (sel, valor) => { const e = q(sel); e.value = valor; e.dispatchEvent(new Event('change', { bubbles: true })); await pausa(); };
  const entrar = async (correo, clave) => { q('#le').value = correo; q('#lp').value = clave; q('#lgo').click(); await pausa(); };
  const salir = async () => { boton('Cerrar sesión').click(); await pausa(); };
  const cerrarVentana = () => { const d = q('#dlg'); if (d.open) d.close(); };

  const resultados = [];
  const prueba = async (id, nombre, fn) => {
    let ok = false, detalle = '';
    try { const r = await fn(); ok = r === true; if (!ok) detalle = String(r); } catch (e) { detalle = e.message; }
    cerrarVentana();
    resultados.push({ ID: id, Prueba: nombre, Resultado: ok ? 'PASA' : 'FALLA', Detalle: detalle });
  };

  // Estado inicial conocido
  try { localStorage.removeItem('qatcmm-tema'); } catch (e) {}
  reset(); await pausa();

  await prueba('RG-01', 'Rechaza credenciales inválidas', async () => {
    await entrar('lizeth@qatcmm.co', 'mala'); return q('#lerr').textContent.includes('incorrectos') || 'sin mensaje de error';
  });
  await prueba('RG-02', 'Inicia sesión como Analista QA', async () => {
    await entrar('lizeth@qatcmm.co', 'qa2026'); return (q('#login').style.display === 'none' && vista().includes('Panel de calidad')) || 'no entró al panel';
  });
  await prueba('RG-03', 'Indicadores del panel (3 casos, 1 defecto abierto)', async () => {
    const k = q('#kpis').textContent; return (k.includes('3Casos de prueba') && k.includes('1Defectos abiertos')) || k;
  });
  await prueba('RG-04', 'Navega por los 7 módulos', async () => {
    const t = { panel: 'Panel de calidad', proy: 'Proyectos y usuarios', casos: 'Casos de prueba', ejec: 'Ejecución y evidencias', defe: 'Gestión de defectos', repo: 'Reportes', notif: 'Notificaciones' };
    for (const [k, v] of Object.entries(t)) { await ir(k); if (!q('#view h1').textContent.includes(v)) return 'falló ' + k; }
    return true;
  });
  await prueba('RG-05', 'Busca casos por texto', async () => {
    await ir('casos'); const f = q('#fq'); f.value = 'copago'; f.dispatchEvent(new Event('input')); await pausa();
    const filas = q('#tbl').querySelectorAll('tr').length - 1; f.value = ''; f.dispatchEvent(new Event('input')); return filas === 1 || filas + ' filas';
  });
  await prueba('RG-06', 'Filtra casos por estado', async () => {
    await elegir('#view select[onchange^="fe="]', 'Aprobado'); const t = q('#tbl').textContent;
    const ok = t.includes('TC-102') && !t.includes('TC-101'); await elegir('#view select[onchange^="fe="]', ''); return ok || t;
  });
  await prueba('RG-07', 'Rechaza un paso sin resultado esperado', async () => {
    q('#ct').value = 'Caso incompleto'; q('#cr').value = 'RF-02'; q('#cs').value = 'Solo acción'; boton('Crear caso').click(); await pausa();
    return (!q('#tbl').textContent.includes('Caso incompleto') && q('#toast').textContent.includes('resultado esperado')) || 'se creó el caso';
  });
  await prueba('RG-08', 'Crea un caso de prueba (TC-104)', async () => {
    q('#ct').value = 'Validar regresión'; q('#cr').value = 'RF-02'; q('#cs').value = 'Abrir el módulo | Se muestra la lista'; boton('Crear caso').click(); await pausa();
    return q('#tbl').textContent.includes('TC-104') || 'no aparece TC-104';
  });
  await prueba('RG-09', 'Edita un caso y genera la versión 2', async () => {
    q('#tbl tr:last-child button').click(); await pausa(); q('#ct').value = 'Validar regresión editado'; boton('Guardar nueva versión').click(); await pausa();
    return q('#tbl').textContent.includes('Validar regresión editadoRequisito') && q('#tbl tr:last-child').textContent.includes('v2') || q('#tbl tr:last-child').textContent;
  });
  await prueba('RG-10', 'Duplica un caso (TC-105)', async () => {
    [...q('#tbl tr:last-child').querySelectorAll('button')].find((b) => b.textContent === 'Duplicar').click(); await pausa();
    return q('#tbl').textContent.includes('TC-105') || 'no se duplicó';
  });
  await prueba('RG-11', 'Ejecución fallida crea defecto y notificación', async () => {
    await ir('ejec'); await elegir('#view select[onchange^="runCid"]', 'TC-104');
    q('#st0').value = 'no'; q('#ob').value = 'Falla detectada en regresión'; boton('Finalizar ejecución').click(); await pausa(200);
    return (S.defects.some((d) => d.cid === 'TC-104') && S.notifs.some((n) => n.txt.includes('DEF-502'))) || 'sin defecto DEF-502';
  });
  await prueba('RG-12', 'Exige observaciones si un paso falla', async () => {
    q('#st0').value = 'no'; q('#ob').value = ''; const n = S.execs.length; boton('Finalizar ejecución').click(); await pausa(200);
    return (S.execs.length === n) || 'registró la ejecución sin observaciones';
  });
  await prueba('RG-13', 'HU-02 · Filtra defectos por severidad', async () => {
    await ir('defe'); await elegir('#fdv', 'Crítica'); const ok = q('#fdc').textContent.includes('Mostrando 1 de 2'); await elegir('#fdv', ''); return ok || q('#fdc').textContent;
  });
  await prueba('RG-14', 'HU-03 · Agrega un comentario a un defecto', async () => {
    boton('Comentarios (0)').click(); await pausa(); q('#ctx').value = 'Comentario de regresión'; boton('Agregar comentario').click(); await pausa();
    return (q('#dlg').textContent.includes('Comentario de regresión') && S.defects[0].com.length === 1) || 'sin comentario';
  });
  await prueba('RG-15', 'HU-04 · Elimina un caso sin ejecuciones', async () => {
    await ir('casos'); const fila = [...q('#tbl').querySelectorAll('tr')].find((r) => r.textContent.includes('TC-105'));
    [...fila.querySelectorAll('button')].find((b) => b.textContent === 'Eliminar').click(); await pausa(); boton('Sí, eliminar').click(); await pausa();
    return !q('#tbl').textContent.includes('TC-105') || 'TC-105 sigue en la lista';
  });
  await prueba('RG-16', 'HU-05 · Exporta los casos a CSV', async () => {
    const original = dlFile; let archivo = null; dlFile = (nombre, texto) => { archivo = { nombre, texto }; };
    try { boton('Exportar casos a CSV').click(); await pausa(); } finally { dlFile = original; }
    return (archivo && archivo.texto.startsWith('Codigo,Titulo') && archivo.texto.split('\n').length === 5) || JSON.stringify(archivo);
  });
  await prueba('RG-17', 'Reporte de ejecuciones en CSV', async () => {
    await ir('repo'); return (window.CSV.startsWith('Ejecucion,Caso') && window.CSV.split('\n').length === 4) || window.CSV;
  });
  await prueba('RG-18', 'HU-01 · Cambia y recuerda el tema', async () => {
    // Funciona igual si Windows está en modo claro o en modo oscuro
    const raiz = document.documentElement;
    const antes = raiz.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    q('#thm').click(); await pausa();
    const despues = raiz.dataset.theme;
    const ok = despues && despues !== antes && localStorage.getItem('qatcmm-tema') === despues;
    q('#thm').click(); await pausa(); return ok || `antes=${antes} después=${despues}`;
  });
  await prueba('RG-19', 'Desarrollador resuelve un defecto y se notifica a QA', async () => {
    await salir(); await entrar('juan@qatcmm.co', 'dev2026'); await elegir('select[aria-label="Cambiar estado de DEF-501"]', 'Resuelto');
    await salir(); await entrar('lizeth@qatcmm.co', 'qa2026'); await ir('notif');
    return vista().includes('DEF-501 fue resuelto') || 'sin notificación';
  });
  await prueba('RG-20', 'Los datos persisten en el navegador', async () => {
    const g = JSON.parse(localStorage.getItem('qatcmm2')); return (g.cases.length === 4 && g.defects.length === 2) || 'datos no guardados';
  });

  // Dejar la aplicación en su estado inicial
  try { localStorage.removeItem('qatcmm-tema'); } catch (e) {}
  reset(); await pausa();

  const pasan = resultados.filter((r) => r.Resultado === 'PASA').length;
  console.table(resultados);
  console.log(`%cRegresión QA-TCMM: ${pasan} de ${resultados.length} pruebas superadas`, `font-size:15px;font-weight:bold;color:${pasan === resultados.length ? '#047857' : '#B91C1C'}`);

  // Panel visible con los resultados (para la evidencia)
  const panel = document.createElement('div');
  panel.id = 'panel-regresion';
  panel.style.cssText = 'position:fixed;inset:20px 20px auto auto;width:min(560px,94vw);max-height:92vh;overflow:auto;background:#fff;color:#0F172A;border:2px solid #1E3A8A;border-radius:12px;padding:14px 16px;z-index:99;font:13px/1.4 Segoe UI,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)';
  panel.innerHTML = `<b style="font-size:15px;color:#1E3A8A">Pruebas de regresión QA-TCMM</b>
    <div style="margin:6px 0 10px;font-weight:700;color:${pasan === resultados.length ? '#047857' : '#B91C1C'}">${pasan} de ${resultados.length} pruebas superadas · ${new Date().toLocaleString('es-CO')}</div>
    <table style="width:100%;border-collapse:collapse">${resultados.map((r) => `<tr style="border-top:1px solid #E2E8F0"><td style="padding:3px 6px;background:#fff;color:#0F172A">${r.ID}</td><td style="padding:3px 6px;background:#fff;color:#0F172A">${r.Prueba}</td><td style="padding:3px 6px;background:#fff;font-weight:700;color:${r.Resultado === 'PASA' ? '#047857' : '#B91C1C'}">${r.Resultado}</td></tr>`).join('')}</table>
    <button onclick="this.parentNode.remove()" style="margin-top:10px;padding:6px 12px;border-radius:8px;border:1px solid #CBD5E1;background:#F8FAFC;color:#0F172A;cursor:pointer">Cerrar</button>`;
  document.getElementById('panel-regresion')?.remove();
  document.body.appendChild(panel);
})();
