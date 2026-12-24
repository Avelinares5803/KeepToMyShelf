# Changelog

All notable changes to KeepToMyShelf, in Spanish and English. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/).

Todos los cambios importantes de KeepToMyShelf, en español y en inglés. El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), y el proyecto sigue el [versionado semántico](https://semver.org/lang/es/).

## [Unreleased]

## [2.2.0] - 2026-12-24

### Español

#### Añadido

- En los formularios de edición, un menú de tres puntos permite mostrar en el Explorador las portadas, imágenes, documentos y fondos importados que gestiona la aplicación.

#### Cambiado

- Si la copia optimizada ocupa lo mismo o más, las opciones optimizadas guardan el original exacto y lo indican en la ventana de importación.

### English

#### Added

- In edit forms, a three-dot menu can show managed covers, images, documents and imported backgrounds in the file explorer.

#### Changed

- When the optimized copy takes the same space or more, optimized choices keep the exact original and explain this in the import window.

## [2.1.0] - 2026-12-23

### Español

#### Añadido

- En la ficha, botones y flechas del teclado permiten recorrer los resultados actuales de la biblioteca o colección, incluidos sus filtros, en un ciclo.

#### Cambiado

- El visor de imágenes ahora las abre ajustadas y centradas en la ventana, con opción de verlas a tamaño real. Los iconos de cerrar y navegar quedan centrados.

### English

#### Added

- Buttons and keyboard arrows in an item's details now cycle through the current library or collection results, including their filters.

#### Changed

- The image viewer now opens images fitted and centered in the window, with an option to view them at actual size. The close and navigation icons are centered.

## [2.0.3] - 2026-12-23

### Español

#### Cambiado

- Renombradas las etiquetas «Año de finalización», «Fecha de finalización» y «Finalización», con sus equivalentes en inglés. Los CSV anteriores con «Fin» o «End» siguen importándose.

### English

#### Changed

- Renamed the labels to “Completion year”, “Completion date” and “Completion”, with their Spanish equivalents. Earlier CSV files using “Fin” or “End” are still imported.

## [2.0.2] - 2026-12-23

### Español

#### Cambiado

- Actualizados los componentes de la app: Electron 45.7.0 (que incluye Chromium y Node.js), TanStack Virtual 3.15.1 e i18next 27.2.13. No cambian las funciones ni el formato de los datos.

### English

#### Changed

- Updated the app's components: Electron 45.7.0 (which includes Chromium and Node.js), TanStack Virtual 3.15.1 and i18next 27.2.13. Features and the data format do not change.

## [2.0.1] - 2026-12-16

### Español

#### Cambiado

- Actualizados los componentes internos de la app, con sus correcciones de errores y de seguridad: Electron 45.6.1 (que incluye Chromium y Node.js) y sharp 0.35.6, que procesa las imágenes. No cambian las funciones ni el formato de los datos.

### English

#### Changed

- Updated the app's internal components, with their bug and security fixes: Electron 45.6.1 (which includes Chromium and Node.js) and sharp 0.35.6, which processes the images. Features and the data format do not change.

## [2.0.0] - 2026-12-03

### Español

#### Antes de actualizar

- **Las copias de seguridad y los archivos JSON de la 2.0 no se pueden abrir en la 1.4**, que avisa de que son de una versión más nueva. La 2.0 sí abre las copias y los JSON de las versiones 1.x.
- Cada perfil se actualiza la primera vez que se abre con la 2.0, después de guardar una copia automática de su base de datos.

#### Añadido

- **Anime**, un cuarto tipo con su propia biblioteca y su tarjeta en la pantalla de modos. Además de lo que tienen las series, tiene formato de emisión (serie de TV, película, OVA, ONA o especial), las temporadas que abarca cada entrada («Temporada 2» o «Temporadas 2 a 3»), openings y endings con sus intérpretes, estudios de animación, obra original y sus autores, y actores de voz.
- **Tres catálogos nuevos:** géneros de anime y demografías, con sus listas iniciales (que se añaden también a los perfiles que ya existen), y obras originales.
- **Filtros del anime:** «Formato de emisión», «Temporada» e «Intérpretes».
- **El anime en tus datos:** se exporta y se importa en JSON y en CSV, con su propia plantilla, y tiene su apartado en las estadísticas. Un CSV de películas o de series sin la columna «Temporadas» se puede importar como anime, para pasar al anime lo que estaba guardado como serie.

#### Cambiado

- «Capítulos» pasa a llamarse **«Episodios»** en las series. Los CSV de versiones anteriores, con la columna «Capítulos», se siguen importando.

### English

#### Before updating

- **Backups and JSON files from 2.0 cannot be opened in 1.4**, which reports that they come from a newer version. Version 2.0 does open backups and JSON files from the 1.x versions.
- Each profile is updated the first time it is opened with 2.0, after an automatic copy of its database is saved.

#### Added

- **Anime**, a fourth kind with its own library and its card on the mode screen. Besides what series have, it has a release format (TV series, movie, OVA, ONA or special), the seasons each entry covers ("Season 2" or "Seasons 2 to 3"), openings and endings with their performers, animation studios, source work and its creators, and voice actors.
- **Three new catalogs:** anime genres and demographics, with their default lists (which are also added to existing profiles), and source works.
- **Anime filters:** "Release format", "Season" and "Performers".
- **Anime in your data:** it is exported and imported in JSON and CSV, with its own template, and has its section in the statistics. A CSV file of movies or series without the "Seasons" column can be imported as anime, to move to anime what was saved as a series.

#### Changed

- In Spanish, «Capítulos» (episodes) is now called **«Episodios»** in series, as in English. CSV files from earlier versions, with the «Capítulos» column, can still be imported.

## [1.4.1] - 2026-11-30

### Español

#### Corregido

- Al volver de un elemento a la biblioteca o a una colección sin desplazarse, la cuadrícula ya no sube una fila cada vez.

### English

#### Fixed

- Coming back from an item to the library or a collection without scrolling no longer moves the grid up one row each time.

## [1.4.0] - 2026-11-29

### Español

#### Añadido

- **Filtrar desde las estadísticas:** con un tipo elegido en «Mostrar», al pulsar una fila (un estado, una valoración, un año, un género o una plataforma) o una cifra (favoritos, rejugados o revisionados, físico o digital) se abre la biblioteca con los elementos que cuenta.
- **Filtros nuevos:** «Sin estado», «Como mucho» en la valoración (junto con «Al menos» da una valoración exacta) y «Año de fin».

#### Cambiado

- En los **filtros avanzados**, los valores de los catálogos y de las colecciones se eligen en una lista en la que se puede escribir para buscar, por nombre o por otro nombre.
- La **barra de herramientas de la biblioteca** (buscador, filtros, orden y tamaño de las portadas) se queda arriba al desplazarse, también en las colecciones.

### English

#### Added

- **Filter from the statistics:** with a kind chosen in "Show", clicking a row (a status, a rating, a year, a genre or a platform) or a figure (favorites, replayed or rewatched, physical or digital) opens the library with the items it counts.
- **New filters:** "No status", "At most" for the rating (together with "At least" it gives an exact rating) and "End year".

#### Changed

- In the **advanced filters**, the values of catalogs and collections are chosen from a list you can type in to search, by name or by another name.
- The **library toolbar** (search, filters, sort and cover size) stays at the top while scrolling, also in collections.

## [1.3.0] - 2026-11-27

### Español

#### Añadido

- **Copias programadas:** al abrir un perfil, la app guarda una copia de seguridad en segundo plano si toca y hay cambios desde la última. En Ajustes, cada perfil elige nunca, cada día, cada semana (por defecto) o cada mes. Se conservan las 10 últimas de cada perfil, y se eliminan con él.
- **Exportar la biblioteca**, desde Ajustes: todos los datos en un archivo JSON (elementos, catálogos y colecciones, con la papelera) o los videojuegos, las películas o las series en un CSV para hojas de cálculo. No incluye imágenes ni documentos.
- **Importar una biblioteca exportada en JSON**, desde Ajustes, de este perfil o de otro. Primero muestra qué se añadirá y pide confirmación, y antes de importar guarda una copia automática. Solo añade lo que falta: los elementos y las colecciones que ya existen no se modifican.
- **Importar un CSV** de videojuegos, películas o series, desde Ajustes, con las columnas de la exportación (en español o en inglés y en cualquier orden; solo «Título» es obligatoria). Si alguna fila tiene errores, se indican por fila y columna y no se importa nada. Las filas cuyo título ya existe se muestran, y por defecto se omiten.
- **Estadísticas**, junto a «Catálogos» en la pantalla de modos: totales, estados, valoraciones, horas jugadas, terminados por año, géneros y plataformas, de toda la biblioteca o de un tipo. No cuentan los elementos de la papelera.

### English

#### Added

- **Scheduled backups:** when a profile is opened, the app saves a backup in the background if one is due and something has changed since the last one. In Settings, each profile chooses never, every day, every week (by default) or every month. The last 10 of each profile are kept, and they are deleted with it.
- **Export the library**, in Settings: all the data in a JSON file (items, catalogs and collections, with the trash), or the video games, movies or series in a CSV file for spreadsheets. Images and documents are not included.
- **Import a library exported to JSON**, in Settings, from this profile or another one. It first shows what will be added and asks for confirmation, and an automatic backup is saved before importing. It only adds what is missing: items and collections that already exist are not changed.
- **Import a CSV file** of video games, movies or series, in Settings, with the columns of the export (in English or Spanish and in any order; only "Title" is required). If any row has errors, they are listed by row and column and nothing is imported. Rows whose title already exists are shown, and left out by default.
- **Statistics**, next to "Catalogs" on the mode screen: totals, statuses, ratings, hours played, completed by year, genres and platforms, of the whole library or of one kind. The trash is not counted.

## [1.2.0] - 2026-11-24

### Español

#### Añadido

- **Fusionar valores duplicados** de un catálogo, con «Fusionar con…»: los elementos, las fechas de lanzamiento y los otros nombres de un valor pasan al que se conserva. Los catálogos sugieren los posibles duplicados, y nunca se fusiona nada sin confirmarlo.
- **Copiar catálogos de otro perfil**, desde «Catálogos»: se eligen el perfil y los catálogos, y se añaden los valores que faltan, con sus otros nombres. Los que ya existen no cambian, y el otro perfil tampoco.

#### Cambiado

- El **formulario del elemento muestra todos los errores a la vez**, cada uno junto a su campo, y va al primero al guardar.
- El campo «Música» pasa a llamarse **«Compositores»**.

### English

#### Added

- **Merge duplicate values** of a catalog, with "Merge with…": the items, release dates and other names of a value pass to the one that is kept. The catalogs suggest possible duplicates, and nothing is ever merged without confirmation.
- **Copy catalogs from another profile**, in "Catalogs": choose the profile and the catalogs, and the missing values are added, with their other names. Those that already exist do not change, and neither does the other profile.

#### Changed

- The **item form shows every error at once**, each next to its field, and goes to the first one when saving.
- The "Music" field is now called **"Composers"**.

## [1.1.1] - 2026-11-23

### Español

Publica los cambios de la 1.1.0, que no llegó a publicarse. La aplicación no cambia.

#### Corregido

- La prueba automática de la versión portable, que impidió publicar la 1.1.0.

### English

Publishes the changes of 1.1.0, which was never published. The app does not change.

#### Fixed

- The automated test of the portable version, which kept 1.1.0 from being published.

## [1.1.0] - 2026-11-22

No publicada: el workflow de la release falló en la prueba de la versión portable. Sus cambios se publican con la 1.1.1. / Not published: the release workflow failed in the test of the portable version. Its changes are published with 1.1.1.

### Español

#### Añadido

- **Filtros numéricos:** año de lanzamiento (o de estreno), horas jugadas y temporadas. En los filtros simples, con «Desde» y «Hasta»; en los avanzados, con «al menos», «como mucho» y «sin indicar».
- **Filtro «Colecciones»** en las bibliotecas, en los filtros simples y en los avanzados («es» y «no es»).
- **Ordenar una colección por la fecha de adición**, es decir, por cuándo se añadió cada elemento a ella.
- **Usar como portada de una colección la de uno de sus elementos**, sin volver a importar la imagen.
- **Tamaño de las portadas:** un deslizador en las bibliotecas y las colecciones elige entre 3 y 10 columnas. Se guarda en el perfil.
- **Arrastrar y soltar** imágenes y PDF desde el Explorador en la portada, la galería y los documentos del formulario del elemento. Los archivos de ubicaciones de red y las imágenes arrastradas desde un navegador se rechazan con un aviso.

#### Cambiado

- Los **números de los títulos y los nombres** se ordenan por su valor: «Final Fantasy 2» va antes que «Final Fantasy 10». Afecta a las bibliotecas, las colecciones, los catálogos, los filtros y los perfiles.
- El orden «Fecha de adición» de las bibliotecas pasa a llamarse **«Fecha de alta»**. «Fecha de adición» es ahora el nuevo orden de las colecciones.
- Las **bibliotecas y las colecciones aprovechan más el ancho** de las ventanas grandes, con margen a los lados.

### English

#### Added

- **Number filters:** release (or premiere) year, hours played and seasons. In the simple filters, with "From" and "To"; in the advanced filters, with "at least", "at most" and "not set".
- **"Collections" filter** in the libraries, in both the simple and the advanced filters ("is" and "is not").
- **Sort a collection by date added**, that is, by when each item was added to it.
- **Use the cover of one of its items as a collection's cover**, without importing the image again.
- **Cover size:** a slider in the libraries and collections chooses between 3 and 10 columns. It is saved in the profile.
- **Drag and drop** images and PDFs from the File Explorer onto the cover, gallery and documents of the item form. Files from network locations and images dragged from a web browser are refused with a notice.

#### Changed

- **Numbers in titles and names** are sorted by value: "Final Fantasy 2" comes before "Final Fantasy 10". This applies to libraries, collections, catalogs, filters and profiles.
- The "Date added" sort of the libraries is now called **"Date added to library"**. "Date added" is now the new sort of the collections.
- **Libraries and collections use more of the width** of large windows, with some margin at the sides.

## [1.0.0] - 2026-11-18

### Español

Primera versión publicada.

#### Añadido

- **Perfiles** independientes, cada uno con su biblioteca, sus catálogos, sus colecciones y sus preferencias. Antes de eliminar un perfil se guarda una copia de seguridad automática.
- **Tres bibliotecas**, videojuegos, películas y series, con una cuadrícula de portadas que conservan su proporción y alineadas como libros en una estantería. Funciona con bibliotecas de miles de elementos.
- **Fichas** con títulos alternativos, descripción, fechas de lanzamiento por región, plataformas, géneros, sagas, empresas, personas y su papel, países de origen, valoración con medias estrellas, estado, «Rejugado» o «Revisionada», fechas de inicio y fin con precisión de día, mes o año, horas jugadas, temporadas y capítulos, formato físico o digital, favorito, etiquetas y notas.
- **Catálogos editables** (plataformas, géneros, sagas, empresas, personas, etiquetas, regiones y países) con alias, listas iniciales en el idioma del perfil y sin referencias rotas.
- **Portada, galería de imágenes y documentos PDF** en cada elemento. Las imágenes se pueden optimizar (WebP), conservando o no el original; se generan miniaturas y no se guardan duplicados. Los PDF se abren con el visor del sistema.
- **Búsqueda** por título sin distinguir mayúsculas ni tildes, **filtros simples**, **filtros avanzados** con grupos Y/O y **ordenación** por título, fecha de adición, valoración, fecha de lanzamiento y fechas de uso.
- **Colecciones** que mezclan videojuegos, películas y series, con portada propia.
- **Modo «Seleccionar»** para enviar varios elementos a la papelera, eliminar varias colecciones o quitar varios elementos de una colección.
- **Papelera** con restauración, eliminación definitiva y «Vaciar papelera».
- **Español e inglés**, que cambian al momento, y **tema claro y oscuro**.
- **Fondos:** seis diseños incluidos y fondos importados, comunes a todos los perfiles, con desenfoque y atenuación ajustables.
- **Copias de seguridad** de un perfil en un `.zip`, y restauración como perfil nuevo o sobre el perfil abierto, con comprobación completa de la copia.
- La ventana se abre **como se cerró** (tamaño, posición, maximizada o en pantalla completa). **Pantalla completa** con F11 o con un botón.
- **Instalador** para Windows 10 y 11, por usuario y sin permisos de administrador, y **versión portable** en `.zip`, que guarda los datos junto al `.exe`.

### English

First published version.

#### Added

- Separate **profiles**, each with its own library, catalogs, collections and preferences. A backup is saved automatically before a profile is deleted.
- **Three libraries**, video games, movies and TV series, with a grid of covers that keep their proportions, lined up like books on a shelf. It works with libraries of thousands of items.
- **Item records** with alternate titles, description, release dates by region, platforms, genres, series, companies, people and their roles, countries of origin, rating with half stars, status, "Replayed" or "Rewatched", start and end dates to the day, month or year, hours played, seasons and episodes, physical or digital format, favorite, tags and notes.
- **Editable catalogs** (platforms, genres, series, companies, people, tags, regions and countries) with aliases, default lists in the profile's language and no broken references.
- **Cover, image gallery and PDF documents** for each item. Images can be optimized (WebP), keeping the original or not; thumbnails are generated and duplicates are never stored. PDFs open in the system viewer.
- **Search** by title, ignoring case and accents, **simple filters**, **advanced filters** with AND/OR groups, and **sorting** by title, date added, rating, release date and dates of use.
- **Collections** that mix video games, movies and TV series, with their own cover.
- **"Select" mode** to move several items to the trash, delete several collections or remove several items from a collection.
- **Trash** with restore, permanent deletion and "Empty trash".
- **Spanish and English**, switched instantly, and **light and dark themes**.
- **Backgrounds:** six built-in designs and imported backgrounds, common to every profile, with adjustable blur and dimming.
- **Backups** of a profile to a `.zip`, restored as a new profile or over the open one, with a full check of the backup.
- The window **opens as it was closed** (size, position, maximized or full screen). **Full screen** with F11 or a button.
- **Installer** for Windows 10 and 11, per user and with no administrator rights, and a **portable version** in a `.zip` that keeps its data next to the `.exe`.

[Unreleased]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.0.3...v2.1.0
[2.0.3]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.0.2...v2.0.3
[2.0.2]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.0.1...v2.0.2
[2.0.1]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.4.1...v2.0.0
[1.4.1]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Avelinares5803/KeepToMyShelf/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Avelinares5803/KeepToMyShelf/releases/tag/v1.0.0
