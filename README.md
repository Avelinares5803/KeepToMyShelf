# KeepToMyShelf

**Español** | [English](README.en.md)

Aplicación de escritorio para organizar tu colección de **videojuegos, películas, series y anime**: portadas, valoraciones, seguimiento, filtros, colecciones y perfiles independientes. Funciona sin conexión: todo se queda en tu equipo, sin cuentas y sin internet.

Es el proyecto de mi Trabajo de Fin de Máster (TFM): una aplicación completa, publicada y mantenida, con su documentación, sus pruebas automáticas y su integración continua.

## Entrega del TFM

| Recurso                 | Acceso                                                                                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código fuente (público) | [github.com/Avelinares5803/KeepToMyShelf](https://github.com/Avelinares5803/KeepToMyShelf)                                                                                                                |
| Aplicación publicada    | [Última versión en GitHub Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest) (ver [Despliegue](#despliegue))                                                                      |
| Datos de demostración   | [docs/tfm/KeepToMyShelf-demo.zip](docs/tfm/KeepToMyShelf-demo.zip), una copia de seguridad para restaurar en la app (ver [Acceso y datos de prueba](#acceso-y-datos-de-prueba))                           |
| Presentación (slides)   | [Google Slides](https://docs.google.com/presentation/d/1RBJO_1QtIojgCvnDsLN5p3ROIWIYPCWCo3In9Lsqli4/edit?usp=sharing), y en PDF en [docs/tfm/KeepToMyShelf-slides.pdf](docs/tfm/KeepToMyShelf-slides.pdf) |
| Vídeo de la explicación | [youtu.be/QCBE0GSKGCE](https://youtu.be/QCBE0GSKGCE)                                                                                                                                                      |
| Usuario y contraseña    | No hacen falta: la app no tiene login (ver [Acceso y datos de prueba](#acceso-y-datos-de-prueba))                                                                                                         |

## Funcionalidades

- **Perfiles:** cada persona tiene su propia biblioteca, sus catálogos, sus colecciones y sus preferencias.
- **Cuatro bibliotecas** (videojuegos, películas, series y anime), que se muestran como una estantería de portadas del tamaño que elijas.
- **Fichas completas:** títulos alternativos, portada, galería de imágenes, documentos PDF (manuales, guías…), descripción, fechas de lanzamiento por región, plataformas, géneros, sagas, empresas, personas y su papel (dirección, reparto…), valoración con medias estrellas, estado, fechas de inicio y fin, horas jugadas, temporadas y episodios, formato (físico o digital), favorito, etiquetas y notas. El anime tiene además su formato de emisión (serie de TV, película, OVA…), las temporadas que abarca cada entrada, demografías, obra original, estudios de animación, y openings y endings con sus intérpretes.
- **Catálogos editables** de plataformas, géneros, empresas, personas, etiquetas… Empiezan con listas en tu idioma y nunca dejan referencias rotas. Se pueden fusionar los valores duplicados y copiar los catálogos de otro perfil.
- **Búsqueda y filtros:** búsqueda por título (sin distinguir mayúsculas ni tildes), filtros simples, filtros avanzados con Y/O, y ordenación.
- **Colecciones** que mezclan videojuegos, películas, series y anime.
- **Estadísticas** de toda la biblioteca o de un tipo: estados, valoraciones, horas jugadas, terminados por año, géneros y plataformas. Al pulsar una fila se abre la biblioteca con esos elementos.
- **Imágenes gestionadas por la app:** copias optimizadas (WebP), con la opción de conservar el original, miniaturas y sin duplicados.
- **Español e inglés**, tema claro y oscuro, y fondos con desenfoque y atenuación ajustables.
- **Copias de seguridad:** guarda un perfil en un `.zip` y restáuralo como perfil nuevo o sobre el perfil abierto. Las copias programadas se guardan solas.
- **Exportar e importar:** saca los datos de la biblioteca a JSON, o cada tipo a CSV para hojas de cálculo, y trae a un perfil una biblioteca exportada en JSON o los elementos de un CSV.
- **Papelera:** los elementos eliminados se pueden recuperar.

## Stack tecnológico

| Área             | Tecnología (versión)                                                                              | Para qué se usa                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicación       | [Electron](https://www.electronjs.org/) 45                                                        | App de escritorio para Windows con tecnologías web: Chromium para la interfaz y Node.js para el disco                                 |
| Lenguaje         | [TypeScript](https://www.typescriptlang.org/) 6                                                   | Todo el código, en modo estricto                                                                                                      |
| Interfaz         | [React](https://react.dev/) 19                                                                    | Pantallas y componentes                                                                                                               |
| Base de datos    | [SQLite](https://sqlite.org/) con [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) 13 | Una base de datos local por perfil, en un solo archivo, sin servidor                                                                  |
| Consultas        | [Kysely](https://kysely.dev/) 0.29                                                                | Consultas SQL con tipos, sobre todo para la búsqueda y los filtros combinables                                                        |
| Validación       | [zod](https://zod.dev/) 4                                                                         | Comprobar los datos que llegan al proceso principal y los archivos que se importan                                                    |
| Imágenes         | [sharp](https://sharp.pixelplumbing.com/) 0.35                                                    | Convertir a WebP, reducir el tamaño y generar miniaturas                                                                              |
| Archivos zip     | [yazl](https://github.com/thejoshwolfe/yazl) y [yauzl](https://github.com/thejoshwolfe/yauzl) 3   | Crear y leer las copias de seguridad                                                                                                  |
| Idiomas          | [i18next](https://www.i18next.com/) 27 y react-i18next 18                                         | Interfaz en español e inglés, con cambio de idioma al momento                                                                         |
| Listas largas    | [TanStack Virtual](https://tanstack.com/virtual) 3                                                | Dibujar solo las filas visibles de la cuadrícula, para bibliotecas de miles de elementos                                              |
| Compilación      | [electron-vite](https://electron-vite.org/) 6 y [Vite](https://vite.dev/) 8                       | Compilar las tres partes de la app y recargarla al cambiar el código                                                                  |
| Pruebas          | [Vitest](https://vitest.dev/) 5 y [Playwright](https://playwright.dev/) 1.65                      | Pruebas unitarias y de integración; pruebas E2E sobre la app real y prueba del instalador                                             |
| Calidad          | [ESLint](https://eslint.org/) 10, typescript-eslint y [Prettier](https://prettier.io/) 3          | Análisis del código y formato uniforme                                                                                                |
| Empaquetado      | [electron-builder](https://www.electron.build/) 26                                                | Instalador para Windows (NSIS) y versión portable                                                                                     |
| CI y publicación | [GitHub Actions](https://github.com/features/actions) y Dependabot                                | Comprobaciones del código en Windows y Linux en cada PR, publicación de versiones (solo para Windows) y actualización de dependencias |

Las versiones exactas están en [package.json](package.json).

## Instalación y ejecución

### Para usar la app

KeepToMyShelf funciona en **Windows 10 y 11** (64 bits); no hay versión para macOS ni para Linux. Descárgala en la página de [Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest). Hay dos opciones:

| Archivo                                | Cuándo elegirlo                                                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `KeepToMyShelf-Setup-<versión>.exe`    | **Recomendado.** Instala la app para tu usuario, sin permisos de administrador, y crea los accesos directos.                                                                               |
| `KeepToMyShelf-Portable-<versión>.zip` | Sin instalar. Descomprímela donde quieras (también en una memoria USB) y abre `KeepToMyShelf\KeepToMyShelf.exe`. Tus datos se guardan en la carpeta `KeepToMyShelf Data`, junto al `.exe`. |

**«Windows protegió su PC»:** la aplicación no está firmada digitalmente, así que SmartScreen puede avisarte. Pulsa **Más información → Ejecutar de todas formas**.

**Comprobar la descarga (opcional):** en PowerShell, `Get-FileHash .\<archivo>` debe dar el mismo valor que aparece en el `SHA256SUMS.txt` del release.

### Para ejecutarla desde el código

Requisitos: Windows 10 u 11, [Node.js](https://nodejs.org/) 24 o superior y Git. No hace falta compilar nada en C++: las dependencias nativas vienen precompiladas.

```powershell
git clone https://github.com/Avelinares5803/KeepToMyShelf.git
cd KeepToMyShelf
npm ci            # instala las dependencias exactas y descarga Electron
npm run dev       # abre la app en modo desarrollo, con recarga al cambiar el código
```

- **Desde el terminal de VS Code**, elimina antes la variable `ELECTRON_RUN_AS_NODE` (`Remove-Item Env:ELECTRON_RUN_AS_NODE`); si no, Electron arranca como Node.js y no abre la ventana.
- `npm run dev` usa la carpeta de datos real. Para probar sin tocarla: `$env:KTMS_USER_DATA_DIR = "$env:TEMP\ktms-dev"`.
- Otros comandos: `npm test` (pruebas unitarias y de integración), `npm run test:e2e` (pruebas E2E), `npm run lint`, `npm run typecheck` y `npm run package` (genera el instalador y el zip portable en `release/`).

La guía completa está en [docs/DEVELOPMENT.es.md](docs/DEVELOPMENT.es.md).

## Despliegue

KeepToMyShelf es una **aplicación de escritorio local, sin servidor y sin cuentas**, por diseño: los datos de cada persona no salen de su equipo. Por eso no se despliega en una web, sino que **se publica como descarga** en [GitHub Releases](https://github.com/Avelinares5803/KeepToMyShelf/releases/latest).

Cada versión se publica con un proceso automático ([RELEASING.es.md](docs/RELEASING.es.md)): al crear una etiqueta `vX.Y.Z`, un workflow de GitHub Actions pasa todas las pruebas, genera el instalador y el zip portable, **instala y prueba la app generada** (prueba de humo), calcula los `SHA256SUMS.txt` y deja un borrador del release que se revisa y se publica a mano. La versión actual es la **2.0.0**, y los cambios de cada versión están en el [CHANGELOG.md](CHANGELOG.md).

## Acceso y datos de prueba

**La app no tiene login, ni usuarios ni contraseñas.** Al abrirla por primera vez, se crea un perfil con el nombre que quieras; cada perfil es una biblioteca independiente en el mismo equipo.

**Datos de demostración:** para probarla con una biblioteca ya rellena, descarga [docs/tfm/KeepToMyShelf-demo.zip](docs/tfm/KeepToMyShelf-demo.zip) (botón «Download raw file» en GitHub). Es una copia de seguridad de un perfil «Demo» con 27 elementos de los cuatro tipos, tres colecciones, un elemento en la papelera y datos variados para probar los filtros y las estadísticas. Las portadas son imágenes generadas, no carátulas oficiales.

1. Abre KeepToMyShelf. En la pantalla de perfiles (también en la primera, antes de crear ninguno), pulsa **«Restaurar copia de seguridad…»**.
2. Elige `KeepToMyShelf-demo.zip`. Aparece el mensaje «Perfil «Demo» restaurado.».
3. Pulsa el perfil **Demo** para abrirlo.

No es una importación: se restaura como un perfil nuevo y no cambia ningún otro perfil. Para quitarla, elimina el perfil «Demo».

## Estructura del proyecto

```text
KeepToMyShelf/
├── src/
│   ├── core/              Reglas de negocio puras (fechas, textos, filtros, importación…), sin Electron ni Node.js
│   ├── shared/            Contrato IPC entre la interfaz y el proceso principal, sus esquemas zod y los tipos comunes
│   ├── main/              Proceso principal de Electron (Node.js): la única parte que toca el disco
│   │   ├── application/   Servicios: perfiles, elementos, catálogos, colecciones, multimedia, copias, estadísticas…
│   │   ├── infrastructure/ SQLite y sus migraciones, archivos, imágenes, copias en zip, rutas de datos
│   │   └── ipc/           Handlers finos: validan la entrada y llaman a un servicio
│   ├── preload/           Puente mínimo entre la interfaz y el proceso principal (window.api)
│   └── renderer/          Interfaz React
│       ├── features/      Una carpeta por área: biblioteca, fichas, catálogos, colecciones, estadísticas…
│       ├── components/    Componentes comunes (diálogos, selectores…)
│       └── i18n/          Traducciones (es.json y en.json)
├── tests/
│   ├── unit/              Pruebas unitarias (Vitest)
│   ├── integration/       Servicios y bases de datos reales en carpetas temporales (Vitest)
│   ├── e2e/               La app real, manejada como un usuario (Playwright)
│   └── smoke/             Prueba del instalador y de la versión portable
├── docs/                  Arquitectura, desarrollo, pruebas, flujo de Git, publicación, hoja de ruta, ADR y especificación
├── scripts/               Empaquetado portable, icono y prueba de humo
├── build/                 Icono de la app
└── .github/               Workflows de CI y de publicación, Dependabot y plantilla del release
```

La organización en capas, el arranque y la comunicación entre procesos se explican en [docs/ARCHITECTURE.es.md](docs/ARCHITECTURE.es.md).

## Calidad y pruebas

- **Pruebas automáticas:** más de 1.300 pruebas unitarias y de integración y más de 150 pruebas E2E sobre la app real. Cada migración de la base de datos tiene su prueba con datos de la versión anterior.
- **Integración continua:** cada pull request pasa el formato, el análisis del código, los tipos, las pruebas y la compilación en Windows y en Linux, más las E2E y el empaquetado en Windows. `main` está protegida y solo acepta cambios con todo en verde. Las comprobaciones en Linux vigilan que el código no dependa de Windows sin darse cuenta, pero **la app solo se publica y se prueba en Windows**.
- La estrategia de pruebas está en [docs/TESTING.es.md](docs/TESTING.es.md).

## Tus datos

| Versión   | Dónde están los datos                                           |
| --------- | --------------------------------------------------------------- |
| Instalada | `%APPDATA%\KeepToMyShelf` (pégalo en el Explorador de archivos) |
| Portable  | `KeepToMyShelf Data`, junto a `KeepToMyShelf.exe`               |

- **Los archivos que añades se copian** a esa carpeta. Tus originales nunca se modifican, se mueven ni se borran.
- **Copias de seguridad:** en **Ajustes → Copias de seguridad**, «Crear copia de seguridad…» guarda el perfil abierto en un `.zip`. Guárdala en otro sitio (otro disco, la nube…). Para recuperarla, usa «Restaurar copia de seguridad…» en la pantalla de perfiles (como perfil nuevo) o «Restaurar copia sobre este perfil…» en Ajustes.
- **Copias programadas:** en **Ajustes → Copias de seguridad**, cada perfil elige nunca, cada día, cada semana (por defecto) o cada mes. La app guarda una en segundo plano al abrir el perfil, si toca y hay cambios, y conserva las 10 últimas de cada perfil. Incluyen las imágenes y los documentos, así que pueden ocupar mucho espacio, y se eliminan con el perfil.
- **Exportar:** en **Ajustes → Exportar**, se guardan los datos de la biblioteca en un JSON (con la papelera) o los elementos de un tipo en un CSV (sin ella). No incluye imágenes, documentos ni ajustes, así que no sustituye a una copia de seguridad.
- **Importar:** en **Ajustes → Importar**, «Importar desde JSON…» añade al perfil abierto una biblioteca exportada, de ese perfil o de otro. Antes muestra qué añadirá y pide confirmación. Solo añade lo que falta: los elementos y las colecciones que ya existen no se modifican. «Importar desde CSV…» añade los elementos del tipo elegido desde un CSV con las columnas de la exportación (solo «Título» es obligatoria). Si hay errores, se indican por fila y columna; las filas cuyo título ya existe se muestran, y por defecto se omiten. Un CSV de películas o de series se puede importar como anime (sin la columna «Temporadas» de las series), para pasar al anime lo que estaba guardado como serie. Los archivos exportados con la versión 2.0 no se pueden importar en la 1.x.
- **Copias automáticas:** la app guarda una antes de eliminar un perfil, de restaurar una copia sobre él y de importar en él (conserva las 10 últimas). También copia cada base de datos antes de actualizar su formato.
- **Desinstalar nunca borra tus datos.** Si quieres borrarlos también, elimina la carpeta de arriba después de desinstalar.

## Actualizar

- **Instalada:** descarga y ejecuta el instalador de la versión nueva. Tus datos se conservan.
- **Portable:** descomprime la versión nueva y mueve a ella la carpeta `KeepToMyShelf Data` de la antigua, junto al `.exe` nuevo.

Una versión nueva puede actualizar el formato de tus datos la primera vez que los abre, después de guardar una copia de cada base de datos. **Una versión anterior no puede abrir los datos que una más nueva ha actualizado**, así que no vuelvas a una versión anterior sin una copia de seguridad hecha con ella.

## Problemas

- **La versión portable dice que no puede escribir en su carpeta:** muévela a una carpeta en la que puedas escribir, como Documentos o una memoria USB (no `Archivos de programa`).
- **Cualquier otro problema:** abre una [incidencia](https://github.com/Avelinares5803/KeepToMyShelf/issues) contando qué hiciste y qué pasó.

## Documentación

- [docs/ARCHITECTURE.es.md](docs/ARCHITECTURE.es.md): cómo está organizada la app y por qué.
- [docs/DEVELOPMENT.es.md](docs/DEVELOPMENT.es.md): puesta en marcha, scripts, convenciones y cómo generar el instalador.
- [docs/TESTING.es.md](docs/TESTING.es.md): estrategia de pruebas.
- [docs/GIT-WORKFLOW.es.md](docs/GIT-WORKFLOW.es.md) y [docs/RELEASING.es.md](docs/RELEASING.es.md): ramas, pull requests y publicación de versiones.
- [CHANGELOG.md](CHANGELOG.md): los cambios de cada versión.
- [docs/ROADMAP.md](docs/ROADMAP.md): estado del proyecto y decisiones acordadas; las decisiones de arquitectura están en [docs/adr/](docs/adr/) y la especificación original en [docs/SPECIFICATION.md](docs/SPECIFICATION.md).
- [CLAUDE.md](CLAUDE.md): cómo se trabaja con Claude Code en este proyecto.

## Desarrollo con IA

El proyecto se ha desarrollado con la ayuda de [Claude Code](https://claude.com/claude-code), un asistente de programación con IA de Anthropic. El responsable del proyecto escribió la especificación, decide el alcance y el diseño de cada entrega, aprueba el plan antes de que se implemente, y revisa y fusiona cada pull request. El asistente propone los planes, implementa el código, las pruebas y la documentación, y ejecuta las comprobaciones.

La forma de trabajar está escrita en [CLAUDE.md](CLAUDE.md): un plan aprobado antes de cada tarea, una rama y una PR por entrega, comprobaciones obligatorias antes de cada push y decisiones documentadas en el [ROADMAP](docs/ROADMAP.md) y en los [ADR](docs/adr/). Los commits hechos con el asistente lo indican con la línea `Co-Authored-By`.

## Licencia

[MIT](LICENSE)
