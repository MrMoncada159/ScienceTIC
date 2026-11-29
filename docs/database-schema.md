# ScienceTIC 2.5D — Esquema de Base de Datos y Guía de Despliegue PostgreSQL (`database-schema.md`)

Este documento describe la arquitectura de persistencia normalizada (PostgreSQL 14+) de **ScienceTIC**, el catálogo relacional de entidades científicas y el procedimiento paso a paso para el despliegue del backend y sembrado de datos.

---

## 1. Arquitectura de Persistencia Híbrida

ScienceTIC implementa un modelo de persistencia híbrido en tres niveles:
1. **Nivel 1 (Backend PostgreSQL 14+):** Esquema relacional estricto con 17 tablas normalizadas, restricciones `CHECK`, claves foráneas con eliminación en cascada donde corresponde, índices optimizados y campos `JSONB` para telemetría visual.
2. **Nivel 2 (IndexedDB `sciencetic_offline_db`):** Base de datos transaccional en el navegador del usuario para almacenamiento persistente y sin conexión cuando no hay servidor disponible.
3. **Nivel 3 (Memoria / localStorage Fallback):** Adaptador determinista en memoria y almacenamiento local con cuarentena explícita para garantizar cero pérdida de datos.

---

## 2. Diagrama Entidad-Relación y 17 Tablas del Esquema

El archivo DDL canónico se ubica en [`server/db/migrations/001_init_sciencetic_schema.sql`](file:///c:/Users/julia/OneDrive/Desktop/Lab/server/db/migrations/001_init_sciencetic_schema.sql).

```mermaid
erDiagram
    usuarios ||--o{ experimentos : "crea"
    elementos_quimicos ||--o{ composicion_sustancias : "compone"
    sustancias ||--o{ composicion_sustancias : "posee"
    sustancias ||--o{ reactivos_reaccion : "participa como reactivo"
    sustancias ||--o{ productos_reaccion : "se forma como producto"
    reacciones ||--|{ reactivos_reaccion : "requiere"
    reacciones ||--|{ productos_reaccion : "genera"
    reacciones ||--o{ procesos_reacciones : "integra"
    procesos_biologicos ||--|{ procesos_reacciones : "secuencia"
    estructuras_biologicas ||--o{ componentes_estructura : "padre/hijo"
    experimentos ||--o{ experimento_sustancias : "contiene"
    sustancias ||--o{ experimento_sustancias : "dosificada en"
    experimentos ||--o{ eventos_simulacion : "registra telemetría"
    assets ||--o{ asset_vinculos : "referenciado por"
```

### Detalle de Tablas Principales:

1. **`usuarios`:** Control de acceso, perfiles de rol (`estudiante`, `profesor`, `investigador`, `admin`) y marcas temporales.
2. **`elementos_quimicos`:** Los 118 elementos IUPAC 2021 ($Z=1\dots118$), símbolos únicos, masa atómica canónica, categoría, estado estándar, reactividad (0 a 5), espectro a la llama y coordenadas en la tabla.
3. **`sustancias`:** Catálogo maestro de 203 sustancias químicas y biomoléculas, fórmula hill/IUPAC, masa molar, estado físico, solubilidad, pH base, receta de síntesis y procedencia.
4. **`composicion_sustancias`:** Desglose estequiométrico elemental con clave compuesta `(sustancia_id, elemento_id)` y conteo de átomos.
5. **`reacciones`:** Reglas químicas balanceadas, ecuación molecular e iónica neta, entalpía formal ($\Delta H^\circ$), tipo (`neutralizacion`, `precipitacion`, `redox`, `descomposicion`, `aluminotermia`, `explosion`) y condiciones térmicas/presión.
6. **`reactivos_reaccion` / `productos_reaccion`:** Coeficientes estequiométricos enteros, fase aceptada y destino (`precipitate`, `gas`, `dissolved`, `solvent`).
7. **`moleculas_biologicas`:** Macropolímeros, ácidos nucleicos, aminoácidos y nucleótidos energéticos (ATP, ADP, $\text{P}_i$).
8. **`estructuras_biologicas` / `componentes_estructura`:** Células, orgánulos y jerarquía subcelular con posicionamiento axonométrico 2.5D.
9. **`procesos_biologicos` / `procesos_reacciones`:** Vías metabólicas (glucólisis, ciclo de Krebs, fotosíntesis) con balance neto de ATP.
10. **`experimentos`:** Sesiones de laboratorio con UUID único, título, tipo, temperatura ($T$), volumen ($V$), pH y parámetros `JSONB`.
11. **`experimento_sustancias`:** Inventario de especies en el matraz con masa, volumen, moles calculados y fase física.
12. **`eventos_simulacion`:** Serie temporal de telemetría de simulación con tipo de evento y payload `JSONB`.
13. **`assets` / `asset_vinculos`:** Metadatos de ilustraciones y gráficos vectoriales SVG (ruta, formato, versión, hash y licencia; nunca binarios).

---

## 3. Guía Paso a Paso para el Despliegue en PostgreSQL

### Paso 1: Requisitos de Sistema
- **PostgreSQL 14+** instalado y en ejecución en `localhost:5432`.
- **Node.js 18+** y **npm** instalados.

### Paso 2: Crear la Base de Datos
Desde la consola o terminal psql:
```bash
createdb -U postgres -h localhost sciencetic_db
```
*(O ejecutar en `psql`: `CREATE DATABASE sciencetic_db;`)*

### Paso 3: Aplicar la Migración DDL
Ejecuta la migración inicial para crear las 17 tablas, índices y restricciones:
```bash
psql -U postgres -h localhost -d sciencetic_db -f server/db/migrations/001_init_sciencetic_schema.sql
```

### Paso 4: Sembrar el Catálogo Científico (Seed Script)
Ejecuta el script de sembrado con los 118 elementos, las 203 sustancias químicas y las reglas de reacción:
```bash
node scripts/seed-database.js
```
*Salida esperada:*
```text
[SEED] Conectando a PostgreSQL sciencetic_db...
[SEED] Sembrados 118 elementos químicos IUPAC.
[SEED] Sembradas 203 sustancias del catálogo maestro.
[SEED] Sembradas reglas de reacción y procesos biológicos.
[SEED] Base de datos lista para producción.
```

### Paso 5: Iniciar el Servidor de Backend
```bash
node server/app.js
```
El servidor REST iniciará en `http://localhost:3000/api` y expondrá los endpoints:
- `GET /api/health`: Estado de salud de la API y conexión a base de datos.
- `GET /api/elementos`: Consulta y filtrado de los 118 elementos.
- `GET /api/sustancias`: Consulta y filtrado de las 203 sustancias.
- `GET /api/reacciones`: Reglas de reacción y estequiometría.
- `POST /api/experimentos`: Guardado estructurado de sesiones de laboratorio.
- `GET /api/experimentos`: Recuperación de experimentos guardados.

---

## 4. Ejecución en Modo Web / PWA Offline (Sin Backend)

Si no se dispone de PostgreSQL instalado, ScienceTIC opera de forma autónoma con **Cero Dependencias**:
```bash
python scripts/dev_server.py 8080
```
- Aplicación: [http://127.0.0.1:8080/index.html](http://127.0.0.1:8080/index.html)
- Suite de Pruebas: [http://127.0.0.1:8080/tests.html](http://127.0.0.1:8080/tests.html)
- En este modo, el cliente API ([`src/api/client.js`](file:///c:/Users/julia/OneDrive/Desktop/Lab/src/api/client.js)) conmuta automáticamente a IndexedDB (`sciencetic_offline_db`) sin arrojar errores.
