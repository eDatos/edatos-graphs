---
name: patron-columnas-fuera-del-mapping-widget
description: El widget solo recibe las columnas mapeadas; cualquier opción que lea otra columna (p. ej. variables ${columna} del título) debe añadirla a la lista de exportación del Exporter
metadata:
  type: project
---

El Exporter (`getEGraphWidgetProps` en src/components/Exporter/Exporter.js) filtra `data` y `dataTypes` por una lista de columnas (`dataMappings`), y en el widget `parseDataset` de RAWGraphs descarta toda columna que no esté en `dataTypes`. Así que una opción visual que lea una columna no mapeada funciona en el editor (que tiene todas) y falla en silencio en el widget.

**Why:** EDATOS-6021 (2026-11-10): el título con `${Periodo}` sin mapear quedaba sin resolver en el widget hasta que se añadió `titleColumns(visualOptions.title)` a esa lista.

**How to apply:** si un cambio lee `datachart[i][col]` con una columna que sale de `visualOptions` (no de `mapping`), comprobar que el Exporter la exporta y que hay prueba de `config.dataTypes` en src/components/Exporter/Exporter.test.js. Las columnas extra no alteran los gráficos: `mapData` solo devuelve dimensiones mapeadas. Relacionado: [[patron-pruebas-que-pasan-en-develop]].
