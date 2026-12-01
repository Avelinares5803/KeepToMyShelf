# ADR 0002: Esquema de base de datos y migraciones

- **Estado:** aceptada
- **Fecha:** 2026-10-21

## Contexto

Cada perfil tiene su propia base de datos SQLite (`library.db`). El esquema evolucionará fase a fase y, una vez publicada la app, los usuarios tendrán datos reales que no se pueden perder al actualizar.

## Decisión

### Migraciones

- Cada cambio de esquema es un archivo SQL numerado en `src/main/infrastructure/db/migrations/<base>/` (`0001_items.sql`, `0002_...`), registrado en orden en el `index.ts` de esa carpeta.
- La versión actual se guarda en la propia base de datos (`PRAGMA user_version`).
- Al abrir una base, se aplican en orden las migraciones pendientes. **Cada migración se ejecuta en una transacción junto con el cambio de versión**: o se aplica entera o no se aplica nada.
- Los archivos SQL **no** deben contener `BEGIN`/`COMMIT`.
- **Las claves foráneas se desactivan mientras se migra** y se comprueban (`PRAGMA foreign_key_check`) antes de confirmar cada migración; si queda alguna referencia rota, la migración se deshace. Así se puede rehacer una tabla a la que apuntan otras (crear una copia, pasar las filas, borrar la original y renombrar la copia), que es la única forma de cambiar un `CHECK` en SQLite, sin que el borrado elimine en cascada las filas que apuntan a ella.
- Solo hacia delante: no hay migraciones «hacia atrás». Si la base procede de una versión más nueva de la app, se rechaza (`DatabaseTooNewError`) para no dañarla.
- **Una migración publicada nunca se modifica ni se reordena.** Cualquier corrección se hace con una migración nueva.
- Cada fase añade su propia migración con las tablas que necesita, en lugar de crear todo el esquema de una vez.

### Rehacer una tabla (desde la migración 0007)

Es la forma de cambiar un `CHECK`, por ejemplo para añadir un tipo de elemento, un catálogo o un papel. La 0003 rehízo `catalog_entry` e `item_entry`; la 0007 rehízo además `item`, a la que apuntan casi todas las tablas. El procedimiento, dentro de la misma migración:

1. Crear `<tabla>_new` con el esquema nuevo completo: columnas, `CHECK`, `REFERENCES` y comentarios.
2. Copiar las filas con `INSERT INTO <tabla>_new (columnas…) SELECT columnas… FROM <tabla>`, **nombrando las columnas** y con el `id` incluido, para conservar los ids. Las columnas nuevas quedan con su valor por defecto. Las columnas añadidas con `ALTER TABLE ADD COLUMN` (como `item.cover_media_id`) están al final de la tabla original; nombrarlas evita depender de ese orden.
3. `DROP TABLE <tabla>` y `ALTER TABLE <tabla>_new RENAME TO <tabla>`. Como las claves foráneas están desactivadas, el borrado no elimina en cascada las filas que apuntan a ella. Las tablas hijas la nombran por su nombre, así que, tras el renombrado, vuelven a apuntar a la nueva sin tocarlas.
4. **Volver a crear sus índices y disparadores**, que desaparecen con el `DROP`, copiando su definición de la migración que los creó. En la 0007: `item_placeholder_unique`, `item_library` e `item_cover` (0001 y 0005), y `item_cover_insert` e `item_cover_update` (0005).

Su prueba parte de una base en la versión anterior con todas las tablas rellenas y comprueba que:

- las filas y los ids de todas las tablas son iguales antes y después;
- `sqlite_master` tiene los mismos objetos que antes más los nuevos, y ninguno `_new`;
- los disparadores siguen actuando;
- las tablas hijas siguen apuntando a la tabla rehecha, tanto al borrar en cascada como al rechazar referencias rotas;
- `foreign_key_check` e `integrity_check` salen limpios.

Ver `tests/integration/db/library-migration-v7.test.ts`.

### Copias de seguridad

- Antes de migrar una base que ya tiene datos (versión > 0), se crea una copia con `VACUUM INTO` en `backups/<nombre>-v<versión>-<fecha>.db`, junto a la base de datos.
- Si la copia falla, no se migra.
- **Retención** (desde la F11-A): se conservan las 5 copias más recientes de cada base de datos, ordenadas por la fecha de su nombre. Ver el [ADR 0009](0009-backups.md).

### Integridad

- Todas las conexiones activan `foreign_keys`, `journal_mode = WAL`, `synchronous = NORMAL` y `busy_timeout = 5000`.
- Las tablas son `STRICT`: SQLite rechaza valores del tipo equivocado (por ejemplo, texto en una columna numérica).
- Las reglas básicas se duplican como `CHECK` en la base de datos (defensa en profundidad), aunque la validación principal está en `src/core`.

### Esquema 0001

- `item`: tabla común para videojuegos, películas y series.
  - Título real **o** número provisional, nunca ambos.
  - Valoración de 1 (media estrella) a 10 (cinco estrellas); `NULL` significa sin valorar.
  - Fechas de uso como fecha parcial ISO o `'unknown'`.
  - Horas jugadas solo en videojuegos.
  - `deleted_at` para la papelera.
- `series_details`: temporadas y capítulos.
- `item_alt_title`: títulos alternativos.
- Los números provisionales son únicos por tipo, incluidos los elementos en la papelera.

### Esquema 0007 (anime, v2.0)

- `item` admite el tipo `anime`, y tres columnas que solo puede tener el anime:
  - `release_format`: `tv`, `movie`, `ova`, `ona` o `special`.
  - `season_from` y `season_to`: el rango de temporadas que abarca la entrada, desde la 1. Una sola temporada se guarda solo en `season_from`, así que `season_to`, si existe, es mayor.
- Los episodios del anime van en `series_details`, como los de las series.
- `catalog_entry` admite los catálogos `anime_genre`, `anime_demographic` y `source_work`.
- `item_entry` admite los papeles `studio`, `source_work`, `original_creator` y `demographic`. Los géneros del anime usan el papel `genre`.
- `item_song` guarda los openings y endings (`type`), con título y orden.
- `item_song_performer` enlaza cada canción con sus intérpretes del catálogo «Personas». La aplicación comprueba que sean de ese catálogo. Borrar a una persona la quita de la canción, que se conserva.

## Consecuencias

- Las migraciones son transparentes y fáciles de revisar en las pull requests.
- Los cambios que requieran reconstruir una tabla (SQLite no permite todos los `ALTER TABLE`) siguen el procedimiento de «Rehacer una tabla», con las claves foráneas desactivadas por el migrador.
