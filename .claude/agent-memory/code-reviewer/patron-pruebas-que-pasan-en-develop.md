---
name: patron-pruebas-que-pasan-en-develop
description: Pruebas de regresión del Exporter/widget que pasan también con el código de develop porque no le dan las props que le pasa App.js
metadata:
  type: project
---

Al revisar una prueba nueva, razonar si fallaría con el código de develop. En los componentes que reciben mucho de App.js (Exporter, ChartPreview), es fácil omitir la prop que activaba el comportamiento antiguo y la prueba pasa en vacío.

**Why:** EDATOS-6021 (2026-11-10): «keeps the variables of the title» de src/components/Exporter/Exporter.test.js pasaba también con el Exporter de develop, que resolvía el título con la prop `dataset` que la prueba no le pasaba.

**How to apply:** comparar las props que monta la prueba con las del JSX de src/App.js en develop (`git show origin/develop:src/App.js`); si falta la que importaba, proponer añadirla. Relacionado: [[patron-columnas-fuera-del-mapping-widget]].
