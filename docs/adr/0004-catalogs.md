# ADR 0004: Catálogos y relaciones

- **Estado:** aceptada e implementada (F5-A a F5-E; fusión de valores en la v1.2-B, copia entre perfiles en la v1.2-C, intérpretes de canciones en la v2.0-B1b y su exportación en la v2.0-B2)
- **Fecha:** 2026-10-26 (países de origen añadidos el 2026-10-30; intérpretes, el 2026-12-02)

## Contexto

Los elementos se relacionan con valores reutilizables: plataformas, géneros, sagas, empresas, personas, etiquetas y regiones (para las fechas de lanzamiento). Un mismo valor se usa en muchos elementos, y renombrarlo o eliminarlo no debe dejar referencias rotas.

## Decisión

### Nueve catálogos en una sola tabla

`catalog_entry` guarda los valores de los nueve catálogos: `platform`, `game_genre`, `screen_genre`, `tag`, `region`, `company`, `person`, `franchise` y `country` (países de origen, añadido en la migración 0003). Todos se comportan igual, lo que permite un solo servicio, una sola pantalla de gestión y un solo mecanismo de filtros. Si algún catálogo necesita más datos (por ejemplo, la foto de una persona), se añadirá una tabla complementaria, igual que `series_details`.

- **Unicidad por texto exacto** dentro de cada catálogo: «Hipo», «Hipó» e «HIPO» pueden convivir. Un mismo nombre puede existir en catálogos distintos («Nintendo» como empresa y como saga).
- **La búsqueda ignora mayúsculas y tildes** (`name_key`), también en los alias.
- **Alias («otros nombres»)** en `catalog_entry_alias`, para nombres regionales u otros nombres: Mega Drive ↔ Genesis, Pocket Monsters ↔ Pokémon.
- Los géneros de películas y series pueden limitarse a películas o a series (`scope`; `NULL` = ambos).
- **Cada perfil tiene sus propios catálogos**, porque están en su `library.db`.

### Papeles por tipo de elemento

`item_entry` relaciona un elemento con un valor en un papel (`role`). Qué catálogo alimenta cada papel depende del tipo (`src/core/catalogs/catalogs.ts`):

| Papel                                                                     | Videojuegos             | Películas y series                                 |
| ------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------- |
| Sagas (`franchise`)                                                       | Sagas                   | Sagas                                              |
| Mis plataformas (`owned_on`) / Plataformas de lanzamiento (`released_on`) | Plataformas             | —                                                  |
| Géneros (`genre`)                                                         | Géneros de videojuegos  | Géneros de películas y series (respetando `scope`) |
| Desarrolladoras, distribuidoras                                           | Empresas                | —                                                  |
| Productoras                                                               | —                       | Empresas                                           |
| Directores, actores                                                       | —                       | Personas (los actores en el orden elegido)         |
| Compositores                                                              | Personas                | Personas                                           |
| Países de origen (`origin_country`)                                       | Países                  | Países                                             |
| Etiquetas                                                                 | Etiquetas (lista común) | Etiquetas (lista común)                            |

Las fechas de lanzamiento o estreno van en `item_release` (región + fecha parcial). Puede haber varias por elemento, sin región o repitiendo región (relanzamientos).

Los **países de origen** tienen su propio catálogo, separado de las regiones: las regiones de lanzamiento son mercados (Europa, Norteamérica, Mundial…), mientras que el origen es siempre un país. Por eso «Japón» puede estar en las dos listas como valores independientes.

### Guardar un elemento

- Cada papel recibe una lista ordenada de referencias: un valor existente o un nombre nuevo. Al editar, las listas y las fechas se sustituyen enteras.
- Los nombres nuevos se crean en la misma transacción que el elemento. Si ya existe un valor con exactamente ese nombre (creado entretanto en otra ventana), se reutiliza.
- Un valor repetido en el mismo papel se guarda una vez; en papeles distintos, una vez por papel.
- Se rechazan, como red de seguridad (el formulario no los ofrece): papeles que no corresponden al tipo, valores de otro catálogo y géneros limitados al otro tipo.

### Reglas de integridad

- **Renombrar** un valor lo cambia en todos los elementos, porque las relaciones apuntan al identificador. Un nombre que ya existe exactamente en el catálogo se rechaza (`catalog.duplicate_name`). Los duplicados se pueden [fusionar](#fusionar-valores-v12-b).
- **Eliminar** un valor lo quita de sus elementos, sin tocar los elementos. Las fechas de una región eliminada se conservan sin región (`ON DELETE SET NULL`), y las canciones de una persona eliminada se conservan sin ese intérprete.
- El número de usos de cada valor incluye los elementos de la papelera.
- «Eliminar valores sin uso» respeta las regiones usadas por fechas de lanzamiento y las personas que interpretan alguna canción.
- Sin límites de cantidad. Topes de cordura: 200 caracteres por nombre y 50 alias por valor.

### Listas iniciales

- Plataformas, géneros de videojuegos, géneros de películas y series (los tres con alias), regiones y países (con alias). Están en `src/main/infrastructure/db/default-catalogs.ts`, fuera de la migración.
- Se copian **una sola vez** en cada perfil, en su idioma: al crearlo o, para los perfiles anteriores, al abrirlo por primera vez (marca en `library_meta`). Después son valores normales: se pueden renombrar o eliminar, y no se traducen ni se vuelven a crear.
- Añadir valores a una lista existente no los lleva a los perfiles que ya la recibieron. Un catálogo nuevo, en cambio, tiene su propia marca y llega una vez a todos los perfiles (así se hizo con los países).
- Empresas, personas, sagas y etiquetas empiezan vacías.

### Interfaz

- **Pantalla «Catálogos»**, accesible desde la selección de modo y desde cada biblioteca. Cada catálogo muestra un buscador (también por alias), el número de usos y las acciones de añadir, renombrar, editar alias y ámbito, eliminar (avisando de cuántos elementos lo usan) y «Eliminar valores sin uso».
- **Catálogos compartidos** (sagas, empresas, personas y etiquetas): en «Catálogos», un selector Videojuegos / Películas / Series / Todos muestra los valores que usa algún elemento de ese tipo. Empieza en el tipo de la biblioteca desde la que se abre, o en «Todos» desde la selección de modo. Los valores sin uso solo aparecen en «Todos», que es donde se pueden eliminar en bloque. En el formulario se sugieren todos. Los filtros no llevan este selector (decidido el 2026-11-04, ver [ADR 0006](0006-search-and-filters.md)): cada biblioteca es de un solo tipo, así que cualquier otra opción daría cero resultados.
- **Formulario:** campos con autocompletado (también por alias, mostrando el alias que coincide). Las sugerencias nunca se eligen solas: se eligen con clic o con las flechas y Enter. Mientras no exista un valor exactamente igual a lo escrito, aparece «Crear "…"», que también hay que elegir; Enter sin sugerencia marcada solo añade un valor exactamente igual a lo escrito, así que nunca se crea un valor sin querer. Los valores nuevos se marcan como «nuevo» y se crean al guardar el elemento, en la misma transacción: si se cancela, no queda nada suelto. El reparto se ordena con botones ← →; en los demás papeles se guarda el orden en que se añaden.
- **Orden del formulario y de la ficha:**
  - Identificación: título, títulos alternativos, descripción, sagas.
  - Mi seguimiento: estado, valoración, fechas de uso, horas, formato, «Mis plataformas», favorito, notas.
  - Ficha. Videojuegos: «Plataformas de lanzamiento», géneros, distribuidoras, desarrolladoras, compositores, fechas de lanzamiento. Películas y series: (temporadas y capítulos en series), géneros, productoras, dirección, reparto, compositores, fechas de estreno.
  - Etiquetas.

### Fusionar valores (v1.2-B)

`catalogs:merge` fusiona un valor (`sourceId`) en otro del mismo catálogo (`targetId`), que se conserva. El servicio lo hace en una sola transacción y sin migración:

- **Relaciones:** `UPDATE OR IGNORE item_entry` las pasa al conservado. Si el elemento ya tenía el conservado en ese papel, la clave primaria impide moverla: se queda la del conservado, con su posición, y la otra se borra en cascada con el valor fusionado.
- **Fechas de lanzamiento:** pasan a la región conservada. Hay que moverlas antes de borrar, porque `ON DELETE SET NULL` las dejaría sin región. Las que quedarían idénticas se guardan una vez.
- **Alias:** el nombre del fusionado y sus alias se añaden al conservado, salvo los que solo se diferencian en mayúsculas o tildes de uno que ya está. Si no caben en el tope de 50, se rechaza todo (`catalog.merge_too_many_aliases`), en lugar de perder nombres en silencio.
- **Ámbito:** si difiere, pasa a `NULL` (ambos), para que ningún elemento quede con un género que no es de su tipo.

Las sugerencias (`findDuplicates`, en `core/catalogs/merge.ts`) se calculan en la interfaz con la lista ya cargada y solo abren la confirmación: nunca se fusiona nada solo. Las listas iniciales no producen ninguna.

### Intérpretes de canciones (v2.0-B1b)

Los openings y endings del anime (`item_song`, migración 0007) tienen intérpretes del catálogo «Personas» en `item_song_performer`, con su orden. Es el primer uso de un valor de catálogo fuera de `item_entry` y de `item_release`, así que lo que recorre los usos de un valor tiene en cuenta esta tabla:

- **Guardar:** los intérpretes se resuelven como cualquier referencia (un valor existente o un nombre nuevo, que se crea como persona). Un valor de otro catálogo se rechaza (`item.wrong_catalog`); la base de datos no lo comprueba, igual que con los papeles.
- **Usos:** una canción cuenta como uso de la persona en el elemento de la canción (en el anime), una sola vez por elemento aunque cante varias canciones o tenga también un papel.
- **Eliminar:** `ON DELETE CASCADE` quita al intérprete de la canción, que se conserva.
- **«Eliminar valores sin uso»:** no borra a quien solo interpreta canciones.
- **Fusionar:** `UPDATE OR IGNORE item_song_performer` pasa los intérpretes al valor conservado. Si la canción ya lo tenía, se queda una vez, en la posición del conservado, como con los papeles.
- **Filtro «Intérpretes»** (solo en el anime): un tipo de origen propio, `performer`, en `filter-fields.ts`, porque no es un papel de `item_entry`. Encuentra los animes en los que la persona canta alguna canción.
- **Exportar e importar** (v2.0-B2): los intérpretes van por su nombre, como los demás valores ([ADR 0012](0012-export.md)). Al importar, un intérprete que el perfil no tiene se crea como persona, aunque solo cante.

### Copiar de otro perfil (v1.2-C)

`catalogs:preview-copy` cuenta los valores de cada catálogo de otro perfil que son nuevos y los que ya existen, y `catalogs:copy` copia los catálogos elegidos al perfil abierto, sin migración:

- **El origen solo se lee.** El proceso principal abre su `library.db` con `readonly` (`readLibraryCatalogs`) y la cierra enseguida. La interfaz envía el UUID del perfil, nunca rutas. SQLite puede dejar `library.db-wal` y `library.db-shm` junto a la base, que desaparecen la próxima vez que el perfil se abre y se cierra.
- **El esquema debe ser el actual.** Si es anterior, se pide abrir ese perfil una vez (`catalog.copy_source_outdated`); si es posterior, actualizar la app. Migrar el origen escribiría en otro perfil.
- **Se copian** el nombre, los alias y el ámbito, sin relaciones con elementos. Un valor cuyo nombre exacto ya existe se omite y el existente no cambia.
- **Los nombres parecidos se copian** (mayúsculas, tildes o un alias de otro valor): las sugerencias de duplicados los muestran después.
- **Todo o nada:** una sola transacción, que recalcula qué es nuevo sin fiarse de la vista previa.
- **Los doce catálogos**, también los tres del anime (v2.0): la lista sale de `CATALOGS`. Un perfil de la 1.x se abre una vez en la 2.0 (y se migra) antes de poder copiar de él.

Entre perfiles de distinto idioma, las listas iniciales se duplican traducidas («Rol» y «RPG»), y las sugerencias no siempre lo detectan. Por eso ningún catálogo empieza marcado.

## Consecuencias

- Una única implementación para todos los catálogos (nueve al principio, doce desde la v2.0).
- La coherencia entre papel y catálogo (por ejemplo, que `developer` apunte a una empresa) se comprueba en el código, no con claves foráneas.
