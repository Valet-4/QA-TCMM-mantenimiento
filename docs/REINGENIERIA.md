# Reingeniería de QA-TCMM (v1.0 → v2.0)

**Técnica de mantenimiento:** reingeniería, mediante reestructuración (refactorización) del código.
**Tipo de mantenimiento:** perfectivo, porque mejora la mantenibilidad sin agregar ni cambiar funciones.
**Control de cambios:** issue, rama `reingenieria/modularizacion`, commits por paso, pull request y etiquetas `v1.0` / `v2.0`.

## Origen y destino

| | Origen (v1.0) | Destino (v2.0) |
|---|---|---|
| Archivos | 1 (`index.html`) | 7 (HTML, CSS y 5 módulos JS) |
| Responsabilidades | HTML, CSS y JavaScript mezclados | Una responsabilidad por archivo |
| Líneas de más de 120 caracteres | 114 | 51 (plantillas HTML de `vistas.js`) |
| Filtro de casos | Repetido en 2 lugares | Una sola función: `casosFiltrados()` |
| Claves de almacenamiento | Texto repetido 4 veces | Constantes `CLAVE_DATOS` y `CLAVE_TEMA` |
| Pruebas de regresión | — | 20 de 20 superadas (igual que en v1.0) |

## Fases

1. **Diagnóstico y línea base:** métricas del código y 20 pruebas de regresión sobre v1.0 (20/20).
2. **Preparación:** etiqueta `v1.0` (punto de reversión), issue y rama de trabajo, suite de pruebas versionada.
3. **Reestructuración incremental:** 5 pasos, un commit por paso:
   1. Estilos a `css/estilos.css`.
   2. Utilidades y datos a `js/utilidades.js` y `js/datos.js`.
   3. Vistas a `js/vistas.js`.
   4. Acciones y arranque a `js/acciones.js` y `js/app.js`; eliminación de duplicados.
   5. Formato legible y documentación de cada módulo.
4. **Verificación y regresión:** mismas métricas y misma suite sobre v2.0 (20/20).
5. **Cierre:** documentación, pull request y etiqueta `v2.0`.

## Decisiones técnicas

- Se usan scripts clásicos (`<script src>`) y no módulos ES, porque los navegadores bloquean los módulos ES al abrir el archivo con doble clic (`file://`). Así la app sigue funcionando sin servidor.
- Orden de carga: `utilidades` → `datos` → `vistas` → `acciones` → `app`.

## Hallazgo para un mantenimiento correctivo posterior

Durante el diagnóstico se observó que la función `now()` combina la fecha en hora UTC con la hora local, por lo que después de las 7:00 p. m. (hora de Colombia) registra la fecha del día siguiente. No se corrigió en esta reingeniería porque cambiaría el comportamiento; queda registrado para un mantenimiento correctivo.

## Cómo ejecutar las pruebas

1. Abre `index.html` en Chrome o Edge y presiona F12 → Console.
2. Si el navegador lo pide, escribe `allow pasting`.
3. Pega el contenido de `pruebas/regresion.js` y presiona Enter.
