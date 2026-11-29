# Guía de Instalación, Configuración y Despliegue — ScienceTIC 2.5D

Esta guía detalla cómo instalar, inicializar la base de datos y ejecutar **ScienceTIC 2.5D** en local para desarrollo o sustentación.

---

## 1. Requisitos Previos

- **Python 3.12+** (obligatorio para el servidor integrado con SQLite y los scripts de verificación).
- **Node.js 22+** (usado por `scripts/seed-database.js` y opcionalmente por `server/app.js`).
- **Microsoft Edge** (utilizado por `scripts/run_browser_tests.py` para las pruebas E2E automatizadas).
- **PostgreSQL 14+** *(opcional)* si se desea importar el archivo `database/schema_y_datos.sql` en un servidor PostgreSQL independiente.

---

## 2. Ejecución Rápida Recomendada (Python + SQLite 3 Relacional Activo)

No requiere instalar paquetes externos en el frontend ni configurar servicios aparte:

1. Ubícate en la carpeta raíz del proyecto:
   ```powershell
   cd c:\Users\julia\OneDrive\Desktop\Lab
   ```
2. *(Opcional)* Verifica o regenera la base de datos SQLite y la exportación SQL limpia:
   ```powershell
   python scripts/export_database_sql.py
   ```
3. Inicia el servidor web + API REST SQLite en el puerto `8080`:
   ```powershell
   python scripts/dev_server.py 8080
   ```
   > Al arrancar, `dev_server.py` verifica automáticamente que `server/db/sciencetic.sqlite` contenga todas las tablas (incluidas `usuarios`, `experimentos`, `modulos_pedagogicos`, `actividades_evaluativas` e `intentos_actividad`), los 118 elementos, 203 sustancias, 46 reacciones y las cuentas demo de sustentación.
4. Abre en tu navegador:
   - **Aplicación:** `http://127.0.0.1:8080/index.html`
   - **Estado API y BD:** `http://127.0.0.1:8080/api/health`
   - **Suite de Pruebas:** `http://127.0.0.1:8080/tests.html`

### Habilitación opcional de Gemini en vivo para Newt-ON IA
Si deseas que `/api/ai-chat` consulte la API de Gemini en lugar de usar exclusivamente el analizador químico dinámico local, define la variable de entorno antes de arrancar el servidor:
```powershell
$env:GEMINI_API_KEY="TU_CLAVE_DE_API_AQUI"
python scripts/dev_server.py 8080
```

---

## 3. Ejecución Alternativa con Backend Node.js / Express (`server/app.js`)

1. Instala las dependencias de backend dentro de `server/`:
   ```powershell
   cd server
   npm install
   ```
2. Crea `.env` a partir de `server/.env.example` si necesitas personalizar puerto o PostgreSQL.
3. Ejecuta el sembrador y arranca el servidor Express (puerto `3000` por defecto):
   ```powershell
   npm run seed
   npm start
   ```

---

## 4. Importación del Respaldo SQL en PostgreSQL 14+ (`database/schema_y_datos.sql`)

El archivo `database/schema_y_datos.sql` contiene el esquema completo (DDL con claves primarias, claves foráneas, restricciones `CHECK` e índices) junto con los datos iniciales de prueba (118 elementos, 203 sustancias, 46 reacciones, cuentas demo `estudiante_demo`/`docente_demo`, módulos pedagógicos e intentos iniciales).

1. Crea una base de datos vacía en PostgreSQL:
   ```bash
   createdb -U postgres -h localhost sciencetic_db
   ```
2. Importa esquema y datos iniciales en una sola transacción:
   ```bash
   psql -U postgres -h localhost -d sciencetic_db -v ON_ERROR_STOP=1 -f database/schema_y_datos.sql
   ```
3. Verifica los registros importados desde `psql`:
   ```sql
   SELECT COUNT(*) AS usuarios FROM usuarios;
   SELECT COUNT(*) AS modulos FROM modulos_pedagogicos;
   SELECT COUNT(*) AS intentos FROM intentos_actividad;
   ```

---

## 5. Despliegue en Vercel con PostgreSQL Compartido Multi-Dispositivo

Para que cualquier dispositivo (PC, tablet o teléfono) comparta usuarios, experimentos guardados, intentos pedagógicos y cuestionarios creados por docentes en tiempo real:

1. Crea una base de datos PostgreSQL gratuita en **Neon** (https://neon.tech), **Supabase** o **Vercel Postgres** y copia la cadena de conexión (`DATABASE_URL` / `POSTGRES_URL`).
2. Importa el repositorio en **Vercel** (Framework Preset: *Other* — ya incluye `vercel.json`, `package.json` y `api/index.js`).
3. En **Vercel > Project Settings > Environment Variables**, agrega:
   - `DATABASE_URL` = tu URI de PostgreSQL en la nube (`postgresql://...`).
   - `GEMINI_API_KEY` = *(opcional)* tu clave de Google Gemini para Newt-ON.
4. Despliega el proyecto. Al recibir la primera petición (`/api/health`), `server/db/postgresBootstrap.js` ejecutará automáticamente las migraciones `001..004` bajo bloqueo `pg_advisory_lock` y sembrará las tablas iniciales (118 elementos, 203 sustancias, 92 reacciones, cuentas demo y cuestionario inicial).
   - Opcionalmente puedes pre-cargar la base de datos manualmente usando `database/schema_y_datos.sql`.

---

## 6. Comandos de Verificación y Pruebas

- **Integridad estática de módulos ES, paleta canónica y cuarentena:**
  ```powershell
  python scripts/check_build.py
  ```
- **Suite completa en navegador (Escritorio `1280×800` y Móvil `390×844`):**
  ```powershell
  python scripts/run_browser_tests.py .test_artifacts
  ```
- **Re-exportación limpia de base de datos:**
  ```powershell
  python scripts/export_database_sql.py
  ```
