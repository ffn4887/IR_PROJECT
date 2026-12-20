# Salesianos GradeBook — contexto del proyecto

Cuaderno docente web para el colegio **Salesianos Santísima Trinidad (Sevilla)**. Convierte la evaluación tradicional por **puntos** de cada instrumento en notas por **criterios de evaluación** (LOMLOE) y genera la nota final que el docente registra a mano en **Séneca**.

Fuentes de verdad (no inventar funcionalidad fuera de ellas):
- `docs/ERS.pdf` — requisitos (UC-001…UC-036, BRU-001…BRU-009, FRQ, NFRQ, IRQ).
- `docs/DAS.pdf` — análisis: arquitectura, modelo de clases (ENT/ENUM/ASSO/CON), mapa de navegación (Diagramas 1–7) y mockups MOCK-001…MOCK-029.
- Figma `cKCiZlPIDoopDP0dZgJAhl` («Salesianos IR (Copy)»). Hay 3 iteraciones de pantallas: `4:*` (inicial), `196:*` y `203:*` (**la más reciente; úsala por defecto**). Componentes compartidos: sección `203:3468` (sidebar `203:3471`).

Idioma: **UI en español** (es-ES). Código, identificadores y commits en inglés.

## Stack y estructura

```
docs/                 ERS.pdf, DAS.pdf
frontend/             React 19 + Vite 8 + TypeScript + Tailwind CSS 4 + React Router 7 + lucide-react
  src/index.css       Tokens de diseño (@theme) — única fuente de colores/radios/tipografía
  src/App.tsx         Router (todas las rutas MOCK-001…029)
  src/lib/routes.ts   Helpers de rutas (`paths`) — no escribir URLs literales
  src/data/           types.ts (modelo) · mockData.ts (datos de ejemplo de los mockups, `createSeedData`)
  src/utils/          gradeCalculator.ts (motor de notas, fracciones exactas) · format.ts · csv.ts · xlsx.ts (+ *.test.ts)
  src/context/        GradeBookContext (estado global persistido en localStorage) · PageHeaderContext
  src/hooks/          useSubjectPage · useTopLevelPage · useUnsavedChanges
  src/components/ui/  Button, Card, Badge, Banner, Field, Modal/ConfirmDialog, SegmentedControl, FileDrop, Toast…
  src/components/layout/  Sidebar, ContextBar, PageHeading, Footer, SubjectGuard
  src/pages/          auth · profile · subjects · students · units · criteria · evaluation
backend/              Spring Boot 4.2 (Java 21) + Spring Data JPA + Flyway + PostgreSQL
  src/main/java/es/salesianos/gradebook/
    domain/model/     Entidades y enums del modelo (ENT-*, ENUM-*)
  src/main/resources/db/migration/    Migraciones Flyway (el esquema lo gobierna Flyway; ddl-auto=validate)
  compose.yaml        PostgreSQL local
```

Comandos:
- Frontend (PowerShell): `cd frontend; npm.cmd ci; npm.cmd run dev` (http://localhost:5173, proxy `/api` → `:8080`), `npm.cmd run build`, `npm.cmd run typecheck`, `npm.cmd test` (vitest). On other shells, `npm` can replace `npm.cmd`.
- Demo: entrar con «Entrar con la cuenta de ejemplo» (`elena.romero@colegio.edu` / `Salesianos#2026`). «Restaurar datos de ejemplo» en el pie de página recarga los datos de los mockups.
- Backend: `cd backend && .\mvnw.cmd spring-boot:run` (API en `http://localhost:8080/api`), `mvn test`.
- Variables BD: `DB_URL`, `DB_USER`, `DB_PASSWORD` (por defecto `gradebook`/`gradebook` en `localhost:5432/gradebook`).

## Arquitectura (DAS §2)

1. **UI Layer** — interfaz única para docentes. Los administradores tienen la misma UI con privilegios globales sobre todas las asignaturas.
2. **Business Logic (Backend)** — **API Gateway** (punto único de entrada) + bus de mensajes/orquestación asíncrona con colas por servicio:
   - Authentication Service (sesión, RBAC)
   - Evaluation Service (lógica de evaluación y cálculo de notas)
   - Statistical Formulas Service (estadísticas del grupo)
   - CSV Parser (import CSV de alumnos/criterios; export CSV/XLSX)
   - Educagov Parser (scraping/normalización del portal Educagob; también acepta CSV de criterios)
3. **Repository Layer** — Data Repository → **PostgreSQL**.
4. **External Services** — **API de Claude (Anthropic)** para sugerir vínculos unidad‑criterio (FRQ-021, UC-025; nunca se aplican sin aceptación del docente) y **Educagob** (`educagob.educacionfpydeportes.gob.es`, FRQ-023).

Estado actual: el frontend funciona sin backend con un store en `localStorage` (`GradeBookContext`); la IA de UC-025 está **simulada** (emparejamiento por palabras clave). Al conectar la API, sustituir las acciones del store por llamadas `/api` manteniendo sus firmas.

Implementación inicial del backend: monolito modular Spring Boot con un paquete por servicio (`auth`, `evaluation`, `statistics`, `csv`, `educagob`, `ai`) detrás de `/api`. No introducir un bus de mensajes real hasta que se necesite.

## Modelo de datos (DAS §3)

| Id | Entidad | Atributos |
|---|---|---|
| ENT-001 | `AcademicCourse` | `level: Integer`, `stage: Stage` |
| ENT-002 | `Group` | `name: String`, `academicYear: Integer` |
| ENT-003 | `Student` | `id: String` (p. ej. `A001`), `name`, `surname` |
| ENT-004 | `Teacher` | `name`, `surname`, `email`, `password` (hash), `profilePicture` |
| ENT-005 | `Subject` | `name` |
| ENT-006 | `Assignment` | `academicYear: Integer` — asignatura impartida a un grupo por un docente en un año |
| ENT-007 | `Unit` | `name`, `evaluationPeriod: EvaluationPeriod`, `isDraft: Boolean` (+ orden, IRQ-004) |
| ENT-008 | `Criterion` | `code` (p. ej. `MAT.2.1.1`), `description` |
| ENT-009 | `AssessmentTool` | `name`, `type: AssessmentType`, `classification: Classification`, `maxPoints: Integer` |
| ENT-010 | `AssessmentGrade` | `pointsObtained: Integer` **nullable** (null = pendiente) |

Enumeraciones: `Stage {PRIMARIA, ESO, BACHILLERATO}` · `Classification {MANDATORY, EXTRA, DUMMY}` · `AssessmentType {EXAM, PROJECT, ASSIGNMENT, PRESENTATION}` · `EvaluationPeriod {FIRST_TERM (sep–dic), SECOND_TERM (ene–mar/abr), THIRD_TERM (mar/abr–jun)}`.

Asociaciones: AcademicCourse 1–* Group · Group *–* Student · AcademicCourse ◆ Subject · Group 1–* Assignment · Subject 1–* Assignment · Teacher 1–* Assignment · Subject ◆ Unit · Subject ◆ Criterion · Unit *–* Criterion · Unit 1–* AssessmentTool · Student ◆ AssessmentGrade · AssessmentGrade *–1 AssessmentTool.

Las notas calculadas (unidad, criterio, final) **son derivadas y no se persisten**.

## Invariantes y reglas de negocio

- **CON-001** Nota final calculable solo si todo criterio de la asignatura está vinculado a ≥1 unidad (BRU-004). Avisar de criterios sin unidad (banner de aviso).
- **CON-002 / BRU-005** `0 ≤ pointsObtained ≤ tool.maxPoints`, **enteros** (los docentes no usan decimales). `maxPoints` entero positivo (UC-026).
- **CON-003 / BRU-006** Solo se califica a alumnos de un grupo con Assignment de la asignatura del instrumento.
- **CON-004 / BRU-007** Los criterios de una unidad pertenecen a la misma asignatura que la unidad.
- **CON-005 / BRU-008** Nivel según etapa: PRIMARIA 1–6, ESO 1–4, BACHILLERATO 1–2.
- **BRU-009 / NFRQ-014** Un docente solo accede/modifica sus asignaturas, grupos y alumnos. Validar siempre en backend.

### Fórmulas (BRU-001…003, UC-031) — críticas

```
notaUnidad(alumno, u)    = Σ pointsObtained(t) / Σ maxPoints(t) × 10        t ∈ instrumentos de u
notaCriterio(alumno, c)  = media aritmética de notaUnidad(alumno, u)       u ∈ unidades vinculadas a c
notaFinal(alumno)        = media aritmética de notaCriterio(alumno, c)     c ∈ criterios evaluados
notaExportable(alumno)   = round_half_up(notaFinal)                        entero, SOLO al exportar a Séneca
```

Decisiones tomadas (confirmadas por el usuario o deducidas de los mockups):
- **EXTRA** suma sus puntos al numerador sin aumentar el denominador; la nota de unidad se limita a 10. Un EXTRA sin nota no deja la unidad pendiente.
- **DUMMY** no cuenta en ningún cálculo.
- Unidades en **borrador** o sin instrumentos obligatorios no se evalúan.
- La media final es la de los **criterios evaluados** en el periodo (vinculados a ≥1 unidad evaluable del periodo). Lo confirman los valores del MOCK-022 (Ana: (6,50 + 7,25 + 8,00) / 3 = 7,25). Un criterio sin unidades (p. ej. 3.1) no entra en la media y dispara el aviso CON-001. «Evaluación final» = todas las unidades del curso.
- Si falta un instrumento obligatorio → unidad pendiente → criterio pendiente → nota final pendiente.

Reglas de precisión (NFRQ-004):
- **Sin redondeos intermedios**: unidad, criterio y media final conservan todos los decimales. Backend: `BigDecimal` (o fracciones exactas), nunca `double` para persistir/comparar. Frontend: `utils/gradeCalculator.ts` usa fracciones `BigInt` exactas; sus tests reproducen los valores del MOCK-022.
- **Redondeo único** al entero más cercano con **0,5 hacia arriba** (`RoundingMode.HALF_UP`) y solo para la nota exportable (MOCK-023 muestra ambas: real y redondeada; MOCK-025 exporta la redondeada).
- En pantalla las notas se muestran con 2 decimales y coma (`7,25`) — es formato visual, no redondeo del valor; filtros y cálculos usan el valor sin redondear.
- **Pendiente ≠ 0**: una casilla vacía se guarda como `null` (UC-030 paso 8). Si un alumno tiene puntuaciones pendientes en una unidad, su nota de unidad es *pendiente* y se propaga: criterio pendiente → nota final pendiente (UC-031, FRQ-010). En UI: «—» + «Pendiente» / «Falta proyecto».
- Valores fuera de rango: se resaltan y **no se guarda** hasta corregirlos (UC-030 exc. 7). Mensajes que indiquen campo y cómo corregir (NFRQ-007), p. ej. «Entre 0 y 15».
- Alumnos sin nota final se **excluyen de la exportación** con aviso (UC-034). El sistema solo genera el fichero; nunca envía datos a Séneca.
- Cualquier cambio en puntos, instrumentos, unidades, criterios o vínculos dispara el recálculo (UC-031).

### Otras reglas funcionales relevantes
- Contraseña ≥ 12 caracteres combinando letras, números y símbolos; solo email del dominio corporativo del colegio (UC-002). La recuperación no revela si el email existe (UC-003).
- Editar/eliminar una asignatura afecta solo a ese grupo y año (UC-008/009). Copiar método anterior copia criterios, unidades, vínculos e instrumentos, **sin alumnos ni notas** (UC-010).
- Import CSV (alumnos y criterios): UTF‑8, separador auto/coma/punto y coma/tabulador, vista previa con estado (nuevo/duplicado/error), confirmar; no duplica existentes ni modifica datos actuales (UC-015, UC-023).
- Cuaderno de notas y Relación criterios‑unidades guardan **solo al pulsar «Guardar cambios»** (indicador «Cambios solo al guardar»; avisar al salir con cambios sin guardar). El resto de pantallas guardan al confirmar (indicador «Guardado y sincronizado · HH:MM»).

## Navegación (DAS Diagramas 1–7)

| Diagrama | Pantallas (MOCK) | Ruta |
|---|---|---|
| 1 Acceso | Log in (001), Crear cuenta (029), Recuperar contraseña (002), Revisa tu correo (003), Restablecer contraseña (004) | `/login`, `/register`, `/recover-password`, `/check-email`, `/reset-password` |
| 2 Asignaturas y perfil | Mis asignaturas (005), Añadir asignatura (006), Editar asignatura (008), Confirmar eliminar asignatura (009, modal), Mi perfil (026), Editar perfil (027) | `/subjects`, `/subjects/new`, `/subjects/:id/edit`, `/profile`, `/profile/edit` |
| 3 Hub de asignatura | Resumen (007) | `/subjects/:id/overview` |
| 4 Alumnado | Alumnado (010), Revisar importación (011), Añadir (012), Editar (013) | `…/students`, `…/students/import-review`, `…/students/new`, `…/students/:studentId/edit` |
| 5 Unidades e instrumentos | Listado (014), Nueva unidad (015), Editar unidad (016), Nuevo instrumento (017), Editar instrumento (018, modal) | `…/units`, `…/units/new`, `…/units/:unitId/edit`, `…/units/:unitId/instruments/new`, `…/units/instruments/:toolId/edit` (modal) |
| 6 Criterios | Relación criterios‑unidades + IA (019), Revisar CSV (020), Editar criterio (021) | `…/criteria`, `…/criteria/import-review`, `…/criteria/:criterionId/edit` |
| 7 Evaluación | Cuaderno de notas (022), Resultados y desglose (023), Estadísticas (024), Exportar notas (025) | `…/gradebook`, `…/results?student=`, `…/statistics`, `…/export` |

`:id` = id del `Assignment`. El periodo de evaluación viaja en `?period=` (FIRST_TERM…THIRD_TERM, FINAL). Todas las rutas viven en `frontend/src/lib/routes.ts`; no escribir rutas literales en componentes. Desde cualquier pantalla de asignatura el sidebar permite saltar a cualquier sección; «Ver perfil» y «Cerrar sesión» están en el sidebar de todas las pantallas (UC-036).

## Sistema de diseño (Figma)

Tokens en `frontend/src/index.css` (`@theme`). **No usar hex sueltos ni colores por defecto de Tailwind** (`gray-*`, `green-*`…).

| Token Tailwind | Hex | Uso |
|---|---|---|
| `canvas` | `#F5F4F0` | Fondo crema de página |
| `sidebar` | `#FAFAF7` | Sidebar, sub‑cabecera de tablas |
| `surface` | `#FFFFFF` | Tarjetas, barra de contexto, inputs |
| `subtle` | `#F7FAF8` | Cajas secundarias |
| `chip` | `#EFF2ED` | Chips de estado, avatar, celdas de nota de unidad |
| `line` / `line-strong` / `line-soft` | `#DFE5DF` / `#DEE5E1` / `#D9E3DE` | Bordes (general / modales y botones / divisores sidebar) |
| `ink` | `#243B3A` | Texto principal |
| `muted` / `muted-strong` | `#657572` / `#52645E` | Texto secundario / cabeceras de columna |
| `primary` | `#126F65` | Verde institucional: botones, enlaces, nav activo |
| `primary-soft` | `#E6F2ED` | Fondo nav activo, iconos de tarjeta, cajas info |
| `primary-deep` | `#0D514B` | Banda cabecera de tabla, notas de unidad |
| `danger` / `danger-solid` | `#9B3732` / `#A63932` | «Cerrar sesión», etiquetas destructivas / botón destructivo |
| `error` / `error-soft` | `#B03F37` / `#FBEDE8` | Valor no válido (borde 2px, texto, badge) |
| `warning` / `warning-strong` / `warning-soft` | `#875818` / `#925C10` / `#FFF4DF` | Pendiente, «N faltan», banner criterios sin unidad |

- Tipografía: **Inter** 400/600 únicamente, line-height 1.45. Escala: `text-micro` 10 · `text-caption` 11 · `text-label` 12 · `text-body` 13 · `text-body-lg` 14 · `text-grade` 15 · `text-subject` 17 · `text-section` 18 · `text-brand` 19 · `text-card-title` 22 · `text-modal-title` 24 · `text-page-title` 30 (lh 1.2, tracking −0.0267em).
- Radios: `rounded-sm` 6 (inputs de puntos, badges, botones de modal) · `rounded-md` 8 (botones, selects, nav, cajas info) · `rounded-lg` 10 (desplegables) · `rounded-xl` 12 (tarjetas, tabla, modales). Avatar circular 32px.
- **Sin sombras**: la jerarquía se marca con bordes de 1px.
- Iconos: `lucide-react`, 18px (14px en breadcrumbs, 16px en chevron de select, 22px en tiles de tarjeta), `strokeWidth` 1.75.

Layout (`MainLayout`): sidebar fijo 224px (`px-[18px] pt-[30px] pb-6`, borde derecho) con marca (logo 32px + «Salesianos GradeBook» 19/600), «CURSO ACADÉMICO» + selector 172×40, «Mis asignaturas», bloque «ASIGNATURA ACTUAL» + 8 secciones (solo dentro de una asignatura), y abajo docente (avatar iniciales), «Ver perfil», «Cerrar sesión». Barra de contexto blanca de 76px (`px-9`, borde inferior) con breadcrumbs (13px; enlaces `primary`, actual `ink` 600) y estado de sincronización (icono cloud-check + 12px `muted`). Contenido `pt-[30px] px-9 pb-6`, `gap-6`. Pie con nota 11px `muted`. Por debajo de `lg` el sidebar es un drawer.

Componentes de referencia:
- **Botón primario**: `bg-primary text-white h-10 px-3.5 rounded-md text-body-lg font-semibold`, icono 18px opcional, gap 8.
- **Botón secundario**: `bg-surface border border-line text-primary h-10 px-3.5 rounded-md text-body-lg font-semibold`.
- **Botón destructivo** (modales): `bg-danger-solid text-white px-3.5 py-[11px] rounded-sm`; «Cancelar» = secundario con `rounded-sm`.
- **Tarjeta**: `bg-surface border border-line rounded-xl p-6 gap-5` (seleccionada: `border-primary`); tile de icono 40×40 `bg-primary-soft rounded-lg`.
- **Chip/badge**: `rounded-sm px-[9px] py-1 text-label font-semibold` — neutro `bg-chip text-muted`, aviso `bg-warning-soft text-warning`, error `bg-error-soft text-error`.
- **Tabla**: contenedor `rounded-xl border`, banda `bg-primary-deep` texto blanco 12/600 mayúsculas, sub‑cabecera `bg-sidebar`.
- **Celda de puntos**: 96×36 `rounded-sm border`; inválida `bg-error-soft border-2 border-error` + ayuda 11px `text-error`; pendiente `bg-warning-soft border-warning text-warning`.
- **Caja info**: `bg-primary-soft rounded-md p-4 text-primary` con icono info. **Banner aviso**: `bg-warning-soft rounded-md p-4 text-warning` con triangle-alert.
- **Modal de confirmación**: 600px, `rounded-xl border-line-strong p-8 gap-5`, eyebrow 11/600 `text-danger` («REVISAR ANTES DE CONTINUAR»), título 24/600, acciones a la derecha gap 12.

## Convenciones de código

- Frontend: componentes funcionales en TS estricto, `PascalCase.tsx`; hooks `useX`. Las páginas de asignatura usan `useSubjectPage(título, { section, sync })` (breadcrumbs + datos, bajo `SubjectGuard`); las demás `useTopLevelPage`/`usePageHeader`. Pantallas con guardado manual usan `useUnsavedChanges(dirty)`. Accesibilidad: `label` en inputs, `aria-current` en breadcrumbs, foco visible.
- La lógica de cálculo de notas vive en el backend (Evaluation Service). Si se replica en el frontend para el recálculo en vivo, debe tener los mismos tests de casos límite que el backend.
- Backend: paquete raíz `es.salesianos.gradebook`, un subpaquete por servicio; DTOs separados de entidades; validación con Bean Validation; autorización por docente (BRU-009) en cada caso de uso; migraciones Flyway versionadas (`V1__…sql`).
- Tests obligatorios para cada fórmula e invariante (NFRQ-010): pendientes `null`, rango de puntos, redondeo `x,5` hacia arriba, sin redondeos intermedios.
- Comentarios citando el requisito cuando la regla no sea obvia (`// UC-031`, `// CON-002`).

## Discrepancias detectadas en la documentación (pendientes de decidir)

1. **Marca**: Figma usa «MADEJA RE»; ERS/DAS y mockups del DAS usan «Salesianos GradeBook» → se usa **Salesianos GradeBook**.
2. **Etapa Infantil**: UC-006 y Figma («Añadir asignatura · Infantil») la incluyen; `ENUM-001 Stage` y CON-005 no → el enum sigue el DAS (sin INFANTIL) hasta confirmar.
3. **Formato de exportación**: UC-034 dice Excel; GRQ-013/FRQ-013 dicen CSV → se ofrecen ambos (.xlsx y .csv con `;`).
4. ~~EXTRA/DUMMY~~ → resuelto (ver «Decisiones tomadas»).
5. **Media final**: BRU-003 dice «todos los criterios»; GRQ-003/UC-031 y los números del MOCK-022 dicen «criterios evaluados» → se usa «criterios evaluados».
6. **Orden de unidades** (IRQ-004, FRQ-003) no aparece como atributo en ENT-007.
7. El nodo Figma `4:20972` (iteración inicial) no tiene «Cerrar sesión» ni menú de asignatura; se sigue el componente `203:3471` y UC-036.
8. No existe MOCK-028 en el DAS (la numeración salta de 027 a 029).
9. **Unidades y criterios por Assignment**: el DAS los cuelga de `Subject` (compartido entre grupos y años), pero UC-008/009/010 exigen que editar/borrar afecte solo a un grupo y año y que el método se *copie*. El store los cuelga de `Assignment`.
10. **Colores**: un encargo posterior citó `#1B5E43` / `#F7F6F2`; se mantienen los tokens extraídos de Figma (`#126F65` / `#F5F4F0`). Cambiar solo en `index.css` si se decide lo contrario.
