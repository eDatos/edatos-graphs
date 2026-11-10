---
name: deudas-previas-conocidas
description: Fallos ya presentes en develop (no son hallazgos de una revisión) para reconocerlos rápido y mencionarlos solo aparte; verificar que siguen antes de citarlos
metadata:
  type: project
---

Comprobados el 2026-11-10; borrar la línea cuando se arregle.

- Exporter, desplegable de formatos: `key={d.value}` y los formatos no tienen `value` (aviso de keys en las pruebas).
- `parseTitle` con columna de tipo fecha: `parseObject` hace `toJSON()` (UTC) de una fecha parseada en hora local; muestra un ISO y, desde EDATOS-6021, depende de la zona horaria de quien ve el widget.
- Pruebas que ya fallan: 3 de `formatNumber` (parseUtils.test.js) y la suite App.test.js (ESM de axios).
