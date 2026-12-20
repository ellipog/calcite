<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a> · <a href="README.nb.md">Norsk</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

Un servidor de Minecraft Java Edition 26.4.1 escrito desde cero en [Calx](https://calxlang.com).

## Estado actual

**Fase 7: soporte para plugins en desarrollo.** Los plugins nativos de Calx y los de WebAssembly que se ejecutan en un entorno aislado comparten la API `calcite_v1`. Ya pueden guardar datos, programar tareas, enviar mensajes y modificar los inventarios de los jugadores. Seguimos trabajando en los eventos del juego, la recarga en caliente y el catálogo de plugins.

**Las fases 0 a 6 han superado sus pruebas de aceptación.** Puedes entrar con el cliente vanilla en modo online y usar el chat firmado. El [banco de pruebas](../../rig/README.md) compara sesiones grabadas con vanilla, incluida la IA de las criaturas, la redstone, los fluidos, el combate, los objetos y los comandos.

**Paralelismo.** La generación del mundo, la iluminación, la E/S de chunks, la codificación de paquetes, la compresión y el guardado se ejecutan fuera del hilo de simulación. El servidor todavía simula el mundo como una sola región. La simulación de varias regiones en paralelo está en desarrollo.

## Rendimiento

Estas [mediciones](../../bench/README.md) se hicieron en un i9-13900K. Para comparar la generación del mundo se usó Minecraft 26.3.

- **La generación de mundo coincide con vanilla.** El Overworld, el Nether y el End superan las suites de generación en la cuadrícula de semillas del banco de pruebas. Con Terralith y Terratonic, cada uno de los 264 chunks muestreados contiene lo que corresponde a vanilla; los únicos bloques que difieren son los determinados por el orden en que se decoran los chunks, algo que el propio vanilla tampoco fija.
- **Los mundos son intercambiables** entre vanilla y Calcite en ambos sentidos, y la generación de mundo, iluminación y E/S de chunks producen resultados idénticos con un hilo o varios a partir del mismo registro de entrada.
- **Generación:** en el [benchmark de generación de mundo](../../bench/README.md#worldgen-benchmark) (Minecraft 26.3 en Linux, mediana de 3 pasadas rotadas), con Terralith y Terratonic y configurado igual que el benchmark de C2ME, Calcite pregenera 239.5 chunks por segundo a través de todo el servidor en un hilo, 1,398.0 en 8 y 1,771.6 en 32. En la misma máquina, C2ME alcanza 57.2, 442.8 y 848.7; Paper 60.9, 369.3 y 398.7; y vanilla 40.4, 86.5 y 90.2. Sin los datapacks, Calcite genera 484.9 chunks por segundo en un hilo y 3,824.4 en 32 (frente a 82.8 y 1,265.4 de C2ME, 90.1 y 796.9 de Paper, y 63.1 y 253.0 de vanilla).
- **Un cliente real:** el cliente oficial de Mojang entrando a un mundo nuevo con distancia de visión 32 recibe los 3,725 chunks en 3.2 s. Volando a 25 veces la velocidad de vanilla (269 bloques por segundo), mantiene el 98.4% de su vista de media y nunca baja del 93.6%.
- **Memoria:** el servidor consume 176 MiB en reposo, 791 MiB con un jugador quieto a distancia de visión 32, y como máximo 1,365 MiB mientras ese jugador vuela a 25×.
- **Iluminación:** es de 1.4 a 1.6 veces más rápida que el motor de vanilla en las cargas de terreno del banco de pruebas, con exactamente la misma luz hasta el último nibble.

Los números de tarea de la documentación y los commits, como CAL-163 para Calcite y CLX-580 para Calx, son internos. Los errores y las peticiones van a las [issues de GitHub](https://github.com/ellipog/calcite/issues). Los hitos de cada fase están en el [plan de desarrollo](../PLAN.md).

## Descarga

Todavía no hay una versión estable. Cada noche se compila el último commit cuyas pruebas han pasado para Windows, Linux y macOS (x86-64 y ARM64): [calcitemc.com/download](https://calcitemc.com/download) o [GitHub Releases](https://github.com/ellipog/calcite/releases). Son compilaciones de desarrollo, así que haz una copia de seguridad de tus mundos antes de abrirlos con una. En Linux, el servidor necesita glibc y libcurl con certificados CA, que las imágenes mínimas de contenedor suelen omitir ([qué instalar](../guide/start.md#download-a-nightly)). [Primeros pasos](../guide/start.md) explica cómo iniciarlo o compilarlo por tu cuenta.

## Documentación

- [Ejecutar Calcite](../guide/README.md): compilar e iniciar un servidor, configuración, proxies, consola, grabación y migración de mundos
- [Docker y paneles de alojamiento](es/docs/guide/docker.md): la imagen, Docker Compose y los eggs de Pterodactyl y Pelican
- [Plan de desarrollo](../PLAN.md): fases, tareas e hitos de validación
- [Registro de decisiones](../decisions.md): todo lo que está decidido y por qué
- [Pregeneración de chunks](../pregen.md): `/pregen`, estilo Chunky integrado
- [Crea tu primer plugin en Calx](es/docs/plugins/first-plugin.md) · [Empaqueta un plugin](es/docs/plugins/packaging.md) · [Referencia de la API](../plugins/api/README.md)
- [Código fuente](../../src/README.md): los módulos de Calcite en Calx y sus pruebas
- [Banco oráculo](../../rig/README.md): cómo se verifica Calcite frente a vanilla bit a bit
- [Benchmarks](../../bench/README.md): tiempos del servidor con 100 jugadores por commit; generación de mundo con y sin Terralith y Terratonic frente a vanilla, Paper y C2ME; entrada y vuelo con el cliente oficial de Mojang junto con memoria del servidor; y el motor de iluminación frente a vanilla
- [Generador de datos y tablas](../../oracle/datagen/README.md): las tablas que lee el generador de código de Calcite, extraídas del JAR
- [Sitio web](../../site/README.md): el sitio público y la guía de marca, generados a partir de los archivos anteriores

## Licencia

Calcite es código abierto bajo la [Licencia MIT](../../LICENSE).

La API de plugins y los plugins de ejemplo también son MIT, así que los plugins pueden usar cualquier licencia. Calx, el lenguaje en el que está escrito Calcite, también es MIT. [NOTICE](../../NOTICE) enumera todo lo que está bajo otras licencias, y [CONTRIBUTING](../../CONTRIBUTING.md) explica cómo contribuir.

Calcite no contiene código ni recursos de Mojang. Lee los datos de vanilla del JAR oficial del cliente de Mojang: desde la copia local del juego si está instalada, o descargando únicamente la parte del JAR que contiene los datos la primera vez que se inicia.
