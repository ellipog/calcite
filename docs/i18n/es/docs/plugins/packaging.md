---
title: Empaquetar un plugin nativo
description: Cómo crear, comprobar e instalar un archivo .calcite a partir de una biblioteca nativa de Calx y su manifiesto.
---

# Empaquetar un plugin nativo

Fuera de `plugins/`, coloca en una misma carpeta el plugin de Calx ya compilado para Linux x86-64 (`libhello.so`) y su `plugin.toml` en UTF-8. Este es el manifiesto del ejemplo. Conserva el ID, la versión, la versión de la API, las dependencias y las capacidades de tu plugin.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versiones en el directorio de plugins {#plugin-directory-versions}

Para publicar en el directorio, usa `version = "1.2.3"` en `plugin.toml`, no `version = "v1.2.3"`. El analizador del manifiesto ignora la `v` inicial al comparar versiones, pero el esquema del directorio exige que `approval.version` empiece por un dígito.

La aprobación requiere que coincidan exactamente el ID del plugin, la cadena de versión del manifiesto (incluido el sufijo `+build`, si lo hay) y el SHA-256 del archivo `.calcite`. Si el manifiesto indica `v1.2.3`, corrígelo antes de empaquetar. Si el archivo ya estaba aprobado, vuelve a empaquetarlo y solicita una nueva aprobación. No quites la `v` solo de la entrada del directorio.

## Ficha en el directorio {#directory-listing}

Una versión para el directorio también necesita una tabla `[directory]` en `plugin.toml`. El cargador no la lee. El directorio crea la entrada pública de la versión a partir de esta tabla y del resto del archivo, nunca a partir de lo que se envíe junto a la subida. Te añade como creador, con el ID de tu cuenta de GitHub, tu nombre de usuario y el nombre de tu perfil de la tienda. Una entrada conserva los nombres con los que se publicó. Si cambias el tuyo, solo las versiones posteriores llevan el nuevo, y un nombre de usuario nuevo solo cuando vuelvas a iniciar sesión en la tienda.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` (obligatorio): texto de 256 caracteres como máximo.
- `category` (obligatorio): uno de `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` y `other`.
- `tags`: 5 como máximo, cada una de 1 a 24 caracteres entre `a` y `z`, `0` y `9` y `-`, sin repetir.
- `homepage`, `source`, `issues`: enlaces `https://` de 256 bytes como máximo, a un nombre de dominio como `example.org` con una ruta opcional, sin puerto, usuario, consulta ni fragmento.
- `license`: la licencia de la versión, como expresión de licencia SPDX de 256 bytes como máximo, por ejemplo `MIT` o `Apache-2.0 OR MIT`. La licencia original de un port sigue en `license_or_permission`.
- `notes`: qué cambió en esta versión, 2000 caracteres como máximo. Puede ocupar varias líneas.
- `description_file`: un archivo Markdown en la carpeta `assets/` del archivo `.calcite`, como `assets/description.md`, que describe el plugin en su página del directorio. Es UTF-8, tiene 20000 caracteres como máximo y sigue las mismas reglas de caracteres que el resto del texto, salvo por los tabuladores y los saltos de línea. El directorio lo comprueba al subirlo y lo muestra junto a la entrada, pero no forma parte de la entrada firmada.
- `translations_file`: un archivo JSON UTF-8 opcional en `assets/`, como `assets/translations.json`. Studio puede exportarlo con la tabla de la ficha. Usa las claves `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` o `pl`; por ejemplo, `{"es":{"summary":"Guarda tus hogares"}}`. Cada idioma puede sustituir `name`, `summary` y la descripción Markdown (`description`) por separado. Si falta un campo en un idioma, se muestra el texto predeterminado cuando está en el idioma de quien lee. Si no, se muestra el texto en inglés de `en` o, a falta de `en`, el predeterminado. Un navegador con traductor integrado, como Chrome o Edge en un ordenador, puede traducir los resúmenes, las descripciones y las notas de la versión que no estén en el idioma de quien lee. Tu propia traducción siempre tiene prioridad. El directorio valida y revisa las traducciones con el paquete y las publica fuera de la entrada firmada.
- `commands`: cómo se usan los comandos del plugin, para su página del directorio: 16 como máximo, sin repetir, cada uno de 128 caracteres como máximo y empezando por `/` y el nombre del comando, como `/home set <name>`.
- `trailer`: un enlace `https://` a una página con un vídeo del plugin, con ruta, con las mismas reglas que `homepage`. La página del directorio enlaza a él y no lo reproduce. Como la descripción, `commands` y `trailer` no forman parte de la entrada firmada.
- `[[directory.compatibility]]` (al menos una fila): una versión de Minecraft y un protocolo que admite la versión, y la versión de Calcite en la que funciona. Si `plugin.toml` fija `mc_version` o `protocol`, todas las filas deben coincidir. `players` es `no_client_install` o una tabla `[directory.compatibility.players]` que nombra el mod que instalan los jugadores: `mod`, `mod_version`, `loader`, `loader_version` y una tabla `dependencies` opcional con nombres de mods y versiones. La entrada da a cada fila las dependencias obligatorias de `[dependencies]`.

Un port de un mod añade una tabla `[directory.port]` con `upstream`, `project_page` (una página `https://` con ruta, no una descarga `.jar` o `.zip`), `authors`, `maintainers` y `license_or_permission`, y cada fila de un port indica `players`.

El texto de la tabla y el `name` del manifiesto no pueden contener caracteres de control, invisibles o que cambien la dirección del texto. La tabla no indica editor, estado del port, vía de envío, insignia ni contenido multimedia: el directorio toma el editor de la cuenta que sube la versión y fija el resto por su cuenta.

## Crear e inspeccionar el archivo {#create-and-inspect-the-archive}

Coloca los archivos en una carpeta `package/` nueva, con la misma estructura que tendrán en el archivo, y empaquétala con la opción `--pack-plugin` del binario de Calcite, que escribe `package.calcite` junto a la carpeta y termina. Si falla `mkdir`, detente y elige otra carpeta nueva.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

La lista debe contener solo estas dos rutas, sin el prefijo `package/`:

```text
plugin.toml
native/linux-x64.so
```

## Elegir la plataforma {#choose-the-target}

Calcite busca la ruta exacta para el sistema operativo y la CPU del servidor. Para incluir varias plataformas, copia la biblioteca compilada para cada una en su ruta dentro de `package/native/` antes de empaquetar. Cambiar el nombre de una biblioteca no cambia la plataforma para la que se compiló.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Forma y nombres aceptados {#accepted-form-and-names}

`--pack-plugin` empaqueta `plugin.toml`, `plugin.wasm`, `pack.mcmeta` y las carpetas `native/`, `src/`, `data/` y `assets/`, omitiendo los nombres que empiezan por `.`, como `.gitkeep`, `.DS_Store` o `.git/`. Se detiene ante un enlace u otro archivo especial que no se haya omitido, ante un archivo de `native/` que no sea un `.so`, `.dll` o `.dylib` directamente en ella y ante un `plugin.toml` que no esté en UTF-8. No cambies la carpeta hasta que termine el empaquetado: un archivo sustituido por un enlace mientras tanto puede empaquetarse como el archivo al que lleva el enlace.

Calcite solo carga un paquete si todas sus rutas cumplen estas reglas:

- Cada parte entre `/` contiene solo letras ASCII, dígitos, `.`, `_` y `-`, y no empieza ni termina con `.`.
- Ninguna parte es un nombre de dispositivo de Windows (`CON`, `PRN`, `AUX`, `NUL`, de `COM0` a `COM9`, de `LPT0` a `LPT9`), con o sin extensión.
- Cada parte tiene como máximo 100 bytes y cada ruta 200.
- No hay dos rutas ni dos carpetas que solo se diferencien en mayúsculas y minúsculas, y ningún archivo tiene el nombre de una carpeta, sin distinguir mayúsculas y minúsculas.

El directorio de plugins solo acepta archivos con la forma que escribe `--pack-plugin`. Rechaza un archivo creado con otra herramienta zip, aunque contenga los mismos archivos. Allí, la `version` de `plugin.toml` puede tener como máximo 128 bytes. Acepta como máximo 8192 archivos, 128 MiB (134217728 bytes) tanto empaquetado como sin comprimir, y un `plugin.toml` y un `pack.mcmeta` de como máximo 16 KiB (16384 bytes) cada uno. `--pack-plugin` empaqueta hasta 65534 archivos, 128 MiB (134217728 bytes) por archivo, un `plugin.toml` y un `pack.mcmeta` de como máximo 1 MiB (1048576 bytes) cada uno y 512 MiB tanto empaquetado como sin comprimir, y muestra un aviso por cada uno de estos límites del directorio que el paquete supere.

## Instalar y comprobar la confianza {#install-and-check-trust}

Un plugin de la tienda se instala con `/plugin install` ([Instalar plugins](../guide/installing-plugins.md)). Para probar un paquete propio, con el servidor detenido, copia solo `package.calcite` a `plugins/hello.calcite` en la carpeta del servidor. No lo descomprimas. Deja fuera de `plugins/` las bibliotecas sueltas, las carpetas de código fuente y los paquetes anteriores con el mismo ID para evitar duplicados.

Inicia el servidor. Por defecto, un paquete que no figura en la lista ejecuta `plugin.wasm` si lo incluye y, si no, su biblioteca nativa. Con `require-trusted-plugins=true`, añade el ID del manifiesto a `trusted-plugins` para permitir la biblioteca nativa o selecciona su versión WASM con `wasm-plugins`. `trusted-source-plugins` solo autoriza compilaciones locales con `--safe-only` desde el código fuente. Consulta [calcite.properties](../guide/configuration.md#plugins).

El código nativo se ejecuta sin aislamiento y puede ejecutarse en cuanto se abre la biblioteca. Por defecto, un plugin recibe las capacidades que solicita salvo `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` y las que figuran en `deny` en `plugins/capabilities.toml`. Con `require-trusted-plugins=true`, `trusted-plugins` concede todas las capacidades solicitadas salvo `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` y `protect_mining`. Confía en el ID, no en un archivo concreto. Verifica cada binario nativo antes de instalarlo, también cuando reemplace a otro.

## Rangos de jugadores {#player-ranks}

Los plugins nativos y WASM pueden usar `player_join` o `tick_start` global. Los cambios de las llamadas exitosas se aplican en orden antes del tick. Usa el identificador del evento o de `server_players`. Solo el último plugin que fijó cada valor puede quitarlo.

- Con `virtual`, `player_set_prefix(player, "[Mod] ")` adorna el nombre del remitente en el chat firmado y en la lista y muestra una etiqueta aparte sobre el nombre. No cambia el texto firmado ni las reglas del equipo. Usa `""` para quitarlo. `player_set_suffix(player, " *")` hace lo mismo detrás del nombre, y en la etiqueta va después del prefijo.
- Con `world_write`, crea equipos persistentes con `team_create("blue")` y `team_format("blue", 9, "[B] ", "!")`. `player_set_team(player, "blue")` sustituye al equipo anterior. Usa `""` para salir y `team_remove("blue")` para borrar el equipo. Colores: de 0 a 15 o -1 para restablecer.
- Solicita `session_op` para `player_set_op_level`. `player_admin` no basta. Con `require-trusted-plugins=true`, un plugin llamado `ranks` también necesita `grant = ["session_op"]` en `[plugins.ranks]` de `plugins/capabilities.toml`. `player_set_op_level(player, 0)` suspende los permisos de operador. Los niveles 1 a 4 dan autoridad real sobre los comandos, incluidos los que pueden hacer cambios persistentes. `player_clear_op_level(player)`, la desconexión o la descarga restauran el nivel actual de `ops.json`. El nivel temporal no se guarda.

## Publicar mediante MCP {#publish-through-mcp}

[API de la tienda de plugins](store-api.md) explica cómo conectar un agente, publicar desde GitHub Actions y consultar la tienda.

Emite una clave de creador desde una cuenta con sesión iniciada en el directorio. Los clientes HTTP la envían como token Bearer a `POST /mcp`. Para stdio, compila el agente con `calx build src/directory/agent.calx -o build/directory-agent`. Configura la URL completa, la ruta absoluta de la clave y la ruta absoluta de un directorio de paquetes dedicado y de confianza. Usa HTTPS salvo en conexiones de bucle local.

Crea un borrador privado con `create_project` y consulta su revisión actual con `get_project` antes de editarlo o subir un archivo. Usa `upload_release` con un archivo en Base64 o `upload_file` en stdio con el nombre de un archivo `.calcite`. Un archivo enviado por MCP puede ocupar como máximo 50 MiB (52428800 bytes). Si es más grande, súbelo desde Creator Studio. El borrador no reserva el ID del plugin ni modifica la ficha firmada.

Usa `update_project` para editar el nombre, el resumen, la descripción en Markdown, la categoría, las etiquetas, los enlaces y las traducciones (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Hasta que se apruebe una versión, también puedes cambiar `kind` de `plugin` a `port` o al revés. `delete_project` elimina tu borrador y retira los envíos del proyecto que están en revisión. Cuando ya hay una versión aprobada, solo elimina el borrador. `withdraw_release` retira un envío en revisión por su `sha256`, y puedes volver a enviar el mismo archivo. Sus datos quedan como borrador si no tienes uno y no hay ninguna versión aprobada. En Creator Studio, haz lo mismo con **Retirar**, junto a la versión, y, hasta que se apruebe una versión, con **Quitar proyecto**. `take_out_of_store` saca de la tienda una versión publicada por su `sha256`, o todo el plugin si no lo indicas, junto con tus envíos de él en revisión. Si `confirm` no es `true`, no cambia nada y dice qué versiones sacaría, qué plugins las necesitan y qué versión ofrecería entonces la tienda. En Creator Studio, usa **Sacar de la tienda**, junto a la versión o en la parte superior del proyecto. Los servidores que lo tienen pueden seguir usándolo. No se puede deshacer ni usar el mismo número de versión para otro archivo, pero más adelante puedes publicar una versión superior. El tipo y la categoría de una versión salen de su archivo, así que, si los cambias, envía un archivo con el nuevo `plugin.toml`. Consulta el estado de revisión y los comentarios con `list_releases`, `get_release` y `list_events`. Solo un administrador de la tienda puede aprobar o publicar una versión.

Tras la aprobación de la primera versión, usa `list_media` para consultar los hashes de los archivos y su estado de revisión. Con `upload_media` puedes enviar un icono (`icon`), una imagen de galería (`gallery`) o un tráiler (`trailer`). Indica una `url` HTTPS pública y directa (sin redirecciones) o una cadena `base64`. Las imágenes de galería necesitan un texto `alt`. Estos archivos también se revisan, salvo que un administrador de la tienda haya verificado tu cuenta: las versiones y los archivos de una cuenta verificada se aprueban y publican al subirlos. El pixel art enviado como PNG se amplía por números enteros, así que se mantiene nítido. Un icono o tráiler nuevo reemplaza al anterior tras su aprobación. Para reemplazar una imagen de galería, sube la nueva y elimina la anterior con `delete_media`. Si la galería está llena, elimina una imagen primero. Usa `order_media` con los hashes para reordenar la galería y `focus_media` para ajustar el recorte del banner.
