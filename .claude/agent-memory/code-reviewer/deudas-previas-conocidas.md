---
name: deudas-previas-conocidas
description: Fallos ya presentes en develop (no son hallazgos de una revisión) para reconocerlos rápido y mencionarlos solo aparte; verificar que siguen antes de citarlos
metadata:
  type: project
---

Comprobados el 2026-11-10; borrar la línea cuando se arregle.

- Pruebas que ya fallan: 3 de `formatNumber` (parseUtils.test.js) y la suite App.test.js (ESM de axios).
- En el editor, `getChartOptions` recibe `dataTypes` `undefined` (src/components/ChartPreview/ChartPreview.js pasa `chart.dataTypes`, que ningún gráfico define) y el widget recibe los reales; lo que un mapping haga con `dataTypes` (p. ej. la agregación por defecto de `getDimensionAggregator`) puede dar otro resultado en el widget. Lo que necesite los tipos de las columnas en los dos sitios se resuelve antes de llamar al mapping, como el título desde EDATOS-6021.
