# ADR 0012: Exportar la biblioteca

- **Estado:** aceptada; implementada en la v1.3-B y ampliada con el anime en la v2.0-B2 (JSON versión 2 y CSV del anime).
- **Fecha:** 2026-11-25

## Contexto

Las copias de seguridad (ver el [ADR 0009](0009-backups.md)) guardan un perfil entero, pero solo las entiende la app. Hace falta sacar los datos en formatos abiertos: uno fiel, que la v1.3-C pueda importar, y otro para hojas de cálculo, que la v1.3-D también leerá.

## Decisión

### Dos formatos

- **JSON:** la biblioteca completa, con la papelera.
- **CSV:** los elementos de un tipo, sin la papelera.

Ninguno lleva imágenes, documentos ni preferencias: para eso está la copia de seguridad, y la interfaz lo dice.

### JSON

`format: "keeptomyshelf-library"`, `formatVersion` (2 desde la app 2.0), `appVersion`, `exportedAt` y `profile.name`, además de `catalogs`, `items` y `collections`. Los tipos están en `shared/exports.ts`. UTF-8 sin BOM.

- **Sin ids internos**, que no significan nada en otro perfil. Los elementos y las colecciones se identifican por su UUID, y los valores de catálogo, por su catálogo y su nombre exacto, que es único. El catálogo de una relación se deduce del tipo y del papel (`catalogForRole`); el de un lanzamiento es siempre `region`.
- **Todos los valores de catálogo**, también los no usados, con sus alias y su ámbito.
- **Los elementos de la papelera llevan `deletedAt`.** Quien comparta el archivo comparte también la papelera; la interfaz lo avisa.
- **El número de «Sin nombre» se incluye**, pero al importar puede estar ocupado.
- **Las fechas** son las de la base de datos: `2021`, `2021-03`, `2021-03-14` y, en las de uso, `unknown`. La valoración va de 1 a 10 (medias estrellas).
- `formatVersion` solo sube si una app anterior no podría leer el archivo.
- **Versión 2 (v2.0-B2):** la versión 1 no admitía el tipo `anime`, así que la 1.4 rechazaría como «no válido» un archivo con anime. Con la versión 2, dice «de una versión más nueva» (`import.too_new`). Todos los elementos llevan `releaseFormat` (`tv`, `movie`, `ova`, `ona`, `special` o `null`), `seasonFrom` y `seasonTo` (una sola temporada tiene `seasonTo` nulo) y `songs: { opening, ending }`, cada canción con `title` y `performers` (nombres de «Personas», en su orden). Fuera del anime van vacíos. La app sigue leyendo los archivos de la versión 1 ([ADR 0013](0013-import.md)).

### CSV

- **Columnas fijas por tipo**, en `core/export/csv-columns.ts`, con sus etiquetas y sus valores en los dos idiomas; se usa el del perfil. Una prueba comprueba que coinciden con los textos de la interfaz.
- **UTF-8 con BOM y CRLF**, para que Excel muestre bien las tildes.
- **Separador elegible**, `;` o `,`; por defecto, el habitual del idioma. Excel usa la configuración regional de Windows, que la app no puede saber con seguridad. La línea `sep=;` se descartó porque puede hacer que Excel ignore el UTF-8.
- **La valoración, en estrellas**, con coma decimal si el separador es `;` y con punto si es `,`. En un Excel español, «4.5» puede convertirse en una fecha.
- **Varios valores en una celda:** `|`, con `\|` y `\\` como escapes. Los lanzamientos son `Región: fecha`; como una fecha no contiene `: `, el último separa la región.
- **Un elemento sin título** deja la celda vacía: «Sin nombre 3» se importaría como un título real.
- **Anime (v2.0-B2):** las columnas de las series sin «Temporadas», más «Formato de emisión», «Temporada inicial» y «Temporada final», y «Openings» y «Endings» tras «Compositores». Las temporadas van en **dos columnas y no como `2-3`**, porque Excel en español convierte `2-3` en una fecha («02-mar»). Las canciones se escriben como en la ficha: `Gurenge — LiSA | Homura — LiSA, Aimer`. Las separan `|`; `—` (raya) separa el título de los intérpretes, y `,` separa a los intérpretes. Una canción sin intérpretes es solo su título. Escapes: `\|`, `\\` y `\—` en el título y en los nombres, y además `\,` en los nombres.
- **Otros nombres de columna** (`otherLabels`), que la importación acepta además del propio: «Capítulos» (los CSV de la 1.x) y, en el anime, los nombres de las películas y series («Revisionada», «Fechas de estreno», «Reparto»), para poder importar como anime un CSV de esos tipos. Una prueba comprueba que no chocan con otra columna del tipo.
- **Fórmulas:** si una celda empieza por `=`, `+`, `-`, `@` (también en ancho completo), tabulador o retorno de carro, se le antepone `'`. También si empieza por apóstrofos seguidos de uno de ellos: así, quitar un apóstrofo devuelve siempre el original.

### Lectura y escritura

- **Una consulta por tabla**, en una sola transacción, y sin pasar por `ItemService`, que haría varias por elemento. Con 10 000 elementos, exportar entero (interfaz incluida) tarda menos de 0,2 s.
- **Se escribe en `<destino>.<uuid>.partial` y se renombra.** Si falla, se borra y llega `export.write_failed`; el archivo anterior queda intacto.
- El proceso principal abre «Guardar como». La interfaz solo recibe el nombre del archivo y el número de elementos, nunca la ruta.
- **No usa el `BackupLock`:** la lectura es síncrona y no toca los archivos del perfil.

## Consecuencias

- Cambiar el JSON de forma incompatible, o las columnas del CSV, afecta a la importación de archivos ya guardados.
- **Una hoja de cálculo puede alterar el CSV** al guardarlo: convierte fechas como `2021-03` y limita cada celda a 32 767 caracteres (las notas admiten 50 000). El formato fiel es el JSON.
- **La protección contra fórmulas supone que el archivo se abre con su separador.** Con el otro, un texto podría partirse y una parte quedar al principio de una celda.
- Un cierre inesperado en plena escritura puede dejar un `.partial` en la carpeta elegida: la app no la conoce al arrancar, así que no lo limpia.
