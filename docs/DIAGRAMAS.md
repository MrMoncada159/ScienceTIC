# Diagramas del Sistema (Mermaid) — ScienceTIC 2.5D

Todos los diagramas reflejan la arquitectura, rutas, tablas y flujos **100 % reales** implementados en el repositorio.

---

## 1. Diagrama de Arquitectura del Sistema

```mermaid
flowchart TD
    Browser["Navegador Web (HTML5, CSS3, ES Modules Nativos)"] --> Gate["Auth Gate Obligatorio (#auth-gate-screen)"]
    Gate --> AppCtrl["Controlador Principal (src/app.js)"]
    AppCtrl --> Store["Store Inmutable deepFreeze (src/state/store.js)"]

    subgraph FrontendModular ["Capa Frontend Modular (src/)"]
        Views["Vistas 7 Rutas (src/ui/views.js)"]
        Modals["Modales 2.5D y Libro 3D (src/ui/modals.js)"]
        Canvas["Motor Canvas 2.5D + GameFeel (src/visuals/)"]
        Audio["Web Audio Procedural + BGM (src/lab/soundEffects.js)"]
        Chem["Motores Quimicos Deterministas (src/chemistry/)"]
        Pedagogy["Modulo Pedagogico y Evaluador (src/pedagogy/ + src/plugins/)"]
    end

    Store --> Views
    Store --> Modals
    Store --> Canvas
    Store --> Audio
    Store --> Chem
    Store --> Pedagogy

    AppCtrl --> ApiClient["Cliente API Hibrido (src/api/client.js)"]
    ApiClient -->|HTTP REST JSON + Bearer| DevServer["Backend Local (scripts/dev_server.py o server/app.js)"]
    ApiClient -.->|Fallback Offline| OfflineStore["IndexedDB + localStorage"]

    DevServer --> SQLiteDB[("Base de Datos SQLite Activa (server/db/sciencetic.sqlite)")]
    DevServer -.->|Cascada IA Opcional| Gemini["Google Gemini API (/api/ai-chat)"]
    SQLiteDB -.->|scripts/export_database_sql.py| SQLDump["Respaldo PostgreSQL 14+ (database/schema_y_datos.sql)"]
```

---

## 2. Diagrama Entidad-Relación Completo (ER)

```mermaid
erDiagram
    usuarios ||--o{ sesiones : "mantiene tokens"
    usuarios ||--o{ experimentos : "guarda"
    usuarios ||--o{ intentos_actividad : "registra evaluacion"

    experimentos ||--o{ experimento_sustancias : "contiene dosis"
    experimentos ||--o{ experimento_reacciones : "registra reacciones"
    experimentos ||--o{ bitacora_fichas : "documenta notas"
    experimentos ||--o{ eventos_simulacion : "registra eventos"

    elementos_quimicos ||--o{ composicion_sustancias : "conforma"
    sustancias ||--o{ composicion_sustancias : "se descompone en"
    sustancias ||--o{ experimento_sustancias : "dosificada"
    sustancias ||--o{ reactivos_reaccion : "reactivo"
    sustancias ||--o{ productos_reaccion : "producto"
    sustancias ||--o{ moleculas_biologicas : "vincula"

    reacciones ||--|{ reactivos_reaccion : "consume"
    reacciones ||--|{ productos_reaccion : "genera"
    procesos_biologicos ||--|{ procesos_reacciones : "secuencia"
    reacciones ||--o{ procesos_reacciones : "participa"
    estructuras_biologicas ||--o{ componentes_estructura : "jerarquia celular"

    modulos_pedagogicos ||--o{ actividades_evaluativas : "contiene"
    actividades_evaluativas ||--o{ intentos_actividad : "evalua"

    assets ||--o{ asset_vinculos : "vinculado a"
```

---

## 3. Mapa de Navegación Real de la Aplicación

```mermaid
flowchart LR
    Start(["Inicio de App (index.html)"]) --> Auth{"Sesion Activa?"}
    Auth -->|No| Gate["Auth Gate (#auth-gate-screen): Login / Registro / Cuentas Demo"]
    Gate -->|Login valido| Home["Menu Principal (#home · Alt+1)"]
    Auth -->|Si| Home

    Home --> Lab["Laboratorio 2.5D (#lab · Alt+2)"]
    Home --> Catalog["Catalogo Quimico (#catalog · Alt+3)"]
    Home --> Tools["Herramientas y Pedagogia (#tools · Alt+4)"]
    Home --> Saved["Guardados (#saved · Alt+5)"]
    Home --> Help["Ayuda y Paleta (#help · Alt+6)"]
    Home --> Settings["Ajustes y Volumen (#settings · Alt+7)"]

    Lab --> ModPT["Modal Tabla Periodica 118 (#periodicModal)"]
    Lab --> ModSynth["Modal Sintetizador (#synthModal)"]
    Lab --> ModBook["Modal Libro 3D 18 Experimentos (#experimentsModal)"]
    Lab --> ModTW["Modal Bitacora Maquina de Escribir (#typewriterModal)"]
    Lab --> ModAI["Modal Tutor Newt-ON IA (#reactionDetailModal)"]

    Tools --> PlugPed["Modulo Pedagogico: Ruta, Quiz y Panel Docente"]
    Tools --> PlugArcade["Reto Arcade: Balanceo Quimico"]
    Tools --> PlugTit["Simulador de Titulacion Acido-Base"]
    Tools --> PlugSalts["Analisis Sistematico de Sales"]
    Tools --> PlugBal["Balanceador Analitico Gauss-Jordan"]
```

---

## 4. Casos de Uso por Rol (Estudiante vs. Docente)

```mermaid
flowchart TD
    Est(["Actor: Estudiante (estudiante_demo)"])
    Doc(["Actor: Docente (docente_demo)"])

    UC1["Iniciar sesion con usuario y rol"]
    UC2["Simular reacciones 2.5D, pH, temperatura y gases"]
    UC3["Explorar Libro de 18 Experimentos y consultar a Newt-ON IA"]
    UC4["Guardar experimentos y fichas de bitacora en BD"]
    UC5["Seguir Ruta Pedagogica: Objetivos -> Practica -> Quiz"]
    UC6["Recibir retroalimentacion inmediata y ver Mi Progreso"]
    UC7["Consultar Panel Docente: calificaciones e intentos del curso"]

    Est --> UC1
    Est --> UC2
    Est --> UC3
    Est --> UC4
    Est --> UC5
    Est --> UC6

    Doc --> UC1
    Doc --> UC2
    Doc --> UC3
    Doc --> UC4
    Doc --> UC5
    Doc --> UC6
    Doc --> UC7
```

---

## 5. Secuencia de Trazabilidad del Módulo Pedagógico

```mermaid
sequenceDiagram
    actor U as "Usuario (Estudiante o Docente)"
    participant UI as "Modulo Pedagogico (pedagogicalModulePlugin.js)"
    participant Eval as "Evaluador Puro (evaluatePedagogyQuiz)"
    participant API as "Cliente Hibrido (src/api/client.js)"
    participant BE as "Servidor REST (dev_server.py / server/app.js)"
    participant DB as "SQLite / PostgreSQL (intentos_actividad)"

    U->>UI: "1. Revisa Objetivos y Contenidos del nivel"
    U->>UI: "2. Ejecuta Actividad Practica (#lab o #tools)"
    U->>UI: "3. Responde Quiz y pulsa Calificar y Guardar"
    UI->>Eval: "evaluatePedagogyQuiz(moduleId, answers)"
    Eval-->>UI: "Nota (0-100 y 0.0-5.0) + retroalimentacion por item"
    UI->>U: "4. Muestra Retroalimentacion Inmediata en pantalla"
    UI->>API: "recordPedagogyAttempt(payload)"
    API->>BE: "POST /api/pedagogia/intentos (Authorization: Bearer)"
    BE->>DB: "INSERT INTO intentos_actividad"
    DB-->>BE: "Registro persistido con ID y timestamp"
    BE-->>API: "HTTP 201 + datos persistidos"
    API-->>UI: "Confirmacion 'Guardado en Base de Datos'"
```
