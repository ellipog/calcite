---
title: Probar un plugin
description: Comprueba los avisos y registros de un plugin, y prueba su comportamiento en ambos entornos de ejecución y durante la reproducción.
---

# Probar un plugin

Empieza con [Tu primer plugin nativo en Calx](first-plugin.md). Usa su directorio temporal y el programa `src/try_hello.calx`, no el directorio `plugins` de un servidor en marcha.

Un generador de mundo también se puede [dibujar y comprobar](../guide/maps.md#check-a-generator) sin un programa de prueba.

## Comprobar avisos y registros {#check-notices-and-logs}

Llama a `PluginHost.start` con la configuración del plugin de prueba. Recoge los avisos justo después del arranque y después de cada llamada que pruebes. Haz fallar la prueba si aparece `Notice.Refused` o `Notice.Faulted`. Comprueba que `Notice.Loaded` indica el plugin y la versión esperados y que `Notice.Log` contiene el identificador y el mensaje esperados. Para `hello`, espera `0.1.0` y `Hello from Calx!`. Compara esos campos, no la línea formateada de la consola ni una marca de tiempo. Detén el host al final.

Una [instancia live](live-instance.md#testing) necesita un servidor con mundos, así que pruébala con comandos en un servidor de pruebas.

## Grabar y reproducir {#record-and-replay}

Para probar la reproducción, inicia el host con `PluginHost.before_packs_with_inputs` y un `Link` de grabación. Ejecuta las mismas entradas en un host nuevo con un `Link` de reproducción creado a partir de la grabación. Vuelve a comprobar los resultados y avisos y verifica que la reproducción consumió las decisiones grabadas. Si el comportamiento depende de un límite de tiempo, inyecta un reloj en lugar de esperar a que la máquina vaya lenta.

## Ejecutar la misma prueba en ambos entornos {#run-the-same-test-in-both-runtimes}

Desde la raíz del repositorio de Calcite, ejecuta la prueba de reproducción del reloj. El ejecutor compila por separado los plugins de prueba nativos y WASM y usa un proceso hijo para cada entorno. Así, Windows puede liberar la biblioteca nativa antes de limpiar los archivos.

Descarga primero el JAR fijado del servidor vanilla.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Pon `wasm-ld` en `PATH` y prepara Wasmtime como se indica en [Compilar un plugin WASM](wasm.md). Comprueba que la prueba ejecutó ambos entornos: busca `native ok` y `wasm ok` y asegúrate de que no se omitió Wasmtime. El código de `src/test/plugin_clock_replay.calx` muestra cómo comprobar qué plugin se cargó, ejecutar sus llamadas y comparar los resultados del reloj grabados y reproducidos.
