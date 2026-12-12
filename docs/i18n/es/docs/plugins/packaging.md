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

## Crear e inspeccionar el archivo {#create-and-inspect-the-archive}

Ejecuta estos comandos con `zip` y `unzip` de Info-ZIP. Usa una carpeta `package/` nueva cada vez, ya que al actualizar un ZIP pueden quedar binarios antiguos. Si falla `mkdir`, detente y elige otra carpeta nueva.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
(cd package && zip hello.calcite plugin.toml native/linux-x64.so) &&
unzip -t package/hello.calcite &&
unzip -Z1 package/hello.calcite &&
unzip -p package/hello.calcite plugin.toml
```

Comprueba que la prueba de integridad no dé errores y que el manifiesto que aparece en pantalla coincida con el original. La lista debe contener solo estas dos rutas, sin el prefijo `package/`:

```text
plugin.toml
native/linux-x64.so
```

## Elegir la plataforma {#choose-the-target}

Calcite busca la ruta exacta para el sistema operativo y la CPU del servidor. Para incluir varias plataformas, copia la biblioteca compilada para cada una en su ruta y enumera todos los archivos en el comando `zip`. Cambiar el nombre de una biblioteca no cambia la plataforma para la que se compiló.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Instalar y comprobar la confianza {#install-and-check-trust}

Con el servidor detenido, copia solo `package/hello.calcite` a `plugins/hello.calcite` en la carpeta del servidor. No lo descomprimas. Deja fuera de `plugins/` las bibliotecas sueltas, las carpetas de código fuente y los paquetes anteriores con el mismo ID para evitar duplicados.

Si Calcite rechaza la biblioteca precompilada, busca el ID del manifiesto en [calcite.properties](../guide/configuration.md). `trusted-source-plugins` permite compilar localmente con `--safe-only` si la compilación desde el código fuente está activada. No autoriza bibliotecas precompiladas, ni siquiera con `--dev`.

El código nativo puede ejecutarse al abrir la biblioteca. `trusted-plugins` concede todas las capacidades solicitadas y confía en el ID, no en un archivo concreto. Solo si confías en este binario, añade su ID a la lista separada por comas (`trusted-plugins=hello` si estaba vacía). Verifica cada nueva copia antes de reiniciar. Comprueba en el registro de inicio que `hello` se haya cargado con el entorno de ejecución nativo.
