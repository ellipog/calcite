---
title: Cómo dejar entrar versiones anteriores de Minecraft en tu servidor
description: Deja que jugadores con Minecraft 1.8 y posteriores entren en un mismo servidor, con Refract en Calcite, o con ViaVersion, ViaBackwards y ViaRewind en Paper, Velocity y Fabric.
---

# Cómo dejar entrar versiones anteriores de Minecraft en tu servidor

Un servidor de Minecraft solo acepta jugadores con su misma versión. Un plugin que traduce entre versiones deja entrar a los demás, y los jugadores no instalan nada:

| Servidor | Qué instalar | Quién puede entrar |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | De 1.8 a 26.4.1 |
| [Paper y Velocity](#paper-and-velocity) | ViaVersion y ViaBackwards, y ViaRewind para las más antiguas | 1.7 y posteriores |
| [Fabric](#fabric) | ViaFabric, ViaBackwards y ViaRewind | 1.7 y posteriores |

## Calcite {#calcite}

[Refract](https://calcitemc.com/es/plugins/refract) funciona en Linux y en Windows x64. No tiene versión para macOS.

1. Escribe esto en la consola:

   ```text
   plugin install refract
   ```

2. Escribe `restart`. El registro dice `Plugin refract`.

Los jugadores entran con la dirección de siempre. No hay proxy ni puerto adicional.

### El chat en 1.19.2 y anteriores {#chat-for-1192-and-older}

Con `online-mode=true`, los jugadores con 1.19.2 y anteriores pueden entrar y jugar, pero no chatear, porque su juego no puede firmar los mensajes como pide 26.4. Para permitírselo, pon esto en `calcite.properties` y reinicia:

```properties
unsigned-chat-for-older-versions=true
```

Los demás siguen firmando sus mensajes. Los de los jugadores con versiones anteriores van sin firmar, así que no se pueden denunciar a Mojang ni ocultar en la pantalla de interacciones sociales del juego. Cualquiera puede entrar con una versión anterior, así que, con esto activado, firmar es decisión de cada jugador. Hay más detalles en [Chat sin firmar](configuration.md#unsigned-chat).

### Qué ven los jugadores con versiones anteriores {#what-players-on-older-versions-see}

Lo que un juego no conoce se muestra como lo más parecido que tiene. Refract ofrece a los jugadores, una sola vez, un pequeño paquete de recursos con el que los bloques, objetos y sonidos más nuevos se ven y suenan como deben. Quien lo rechaza puede jugar igualmente.

| Versión | Con el paquete |
| --- | --- |
| De 1.17 a 26.3 | Casi todo se ve como debe |
| De 1.9 a 1.16.5 | La mayoría de los bloques y objetos se ven como deben. Los jugadores ven 256 de los 384 bloques de altura del mundo |
| 1.8 | La mayoría de los bloques, objetos y mobs más nuevos se ven como uno más antiguo, y no hay mano secundaria. Los jugadores activan el paquete ellos mismos |

La página de Refract tiene [todas las versiones](https://github.com/TrygveDev/refract#compatibility), con cuánto de 26.4.1 muestra cada una.

### Conviene saber {#good-to-know}

- Muchos jugadores con versiones anteriores consumen tiempo de tick. En la prueba del propio Refract en una máquina pequeña, ocupó de 10 a 11 ms de cada tick con 20 jugadores en versiones distintas, y 53 ms con 50. Un tick tiene 50 ms.
- Las ballestas se cargan demasiado rápido de 1.8 a 1.13.2, lo que importa en PvP.
- En Linux, los jugadores con versiones anteriores siguen conectados durante un `restart`. En Windows todos tienen que volver a entrar.

## Paper y Velocity {#paper-and-velocity}

| Plugin | Deja entrar |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versiones más nuevas que la de tu servidor |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versiones más antiguas que la de tu servidor. Necesita ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 y 1.8. Necesita los otros dos |

1. Descarga los que necesites. El 27 de diciembre de 2026, los de 26.4.1 eran compilaciones beta. El proyecto recomienda la beta más reciente, y el mismo tipo de compilación para los tres.
2. Ponlos en `plugins` y reinicia el servidor.

Con ViaBackwards, los jugadores con versiones anteriores a 1.17 no pueden ver ni usar los bloques por debajo de y 0 ni por encima de y 255.

## Fabric {#fabric}

Pon [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards) y, para 1.7 y 1.8, [ViaRewind](https://modrinth.com/mod/viarewind) en la carpeta `mods` del servidor, con [Fabric API](https://modrinth.com/mod/fabric-api). El 27 de diciembre de 2026, ViaFabric para 26.4.1 era una compilación alfa.

Esto solo sirve si tus otros mods no añaden bloques ni objetos. Si los añaden, los jugadores también necesitan esos mods, y la versión de Minecraft para la que se hicieron.
