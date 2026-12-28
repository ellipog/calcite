---
title: Servidor de Minecraft para jugar con amigos
description: Aloja un servidor de Minecraft en tu propio ordenador para jugar con amigos, en la misma wifi o por internet abriendo un puerto, y qué comprobar cuando no pueden entrar.
---

# Servidor de Minecraft para jugar con amigos

Puedes tener un servidor de Minecraft en tu propio ordenador y jugar en él con amigos. [Primeros pasos](start.md) explica cómo instalarlo. A un servidor en tu propio ordenador se entra desde ese ordenador con `localhost`. Los demás necesitan su dirección y paso por el firewall y el router. Todos necesitan Minecraft: Java Edition en la versión que muestra el servidor al iniciarse. Si tu servidor tiene un `server-port` distinto de 25565, usa ese en estos pasos y ponlo detrás de la dirección, como en `192.168.1.20:25570`.

## En la misma red {#on-the-same-network}

1. Busca la dirección del ordenador. El instalador la muestra. Si no, ejecuta `ipconfig` en Windows y busca Dirección IPv4, o `hostname -I` en Linux. Suele empezar por `192.168.`
2. Deja pasar el servidor por el firewall. Windows pregunta la primera vez que se inicia: permite las redes privadas. En Linux, si hay un firewall activo, usa la línea del tuyo:

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. En Minecraft, tu amigo abre Multijugador, Añadir servidor, y pone esa dirección.

## Por internet {#over-the-internet}

Tu router tiene que pasar las conexiones de Minecraft al ordenador donde funciona el servidor, lo que se llama redirección de puertos. Los ajustes de cada router son distintos, pero los pasos son los mismos:

1. En los ajustes del router, da al ordenador una dirección fija en tu red, a menudo llamada reserva DHCP.
2. Añade una regla de redirección de puertos: TCP, puerto 25565, a esa dirección y al mismo puerto.
3. Busca en la web «cuál es mi IP» para saber tu dirección pública (la IPv4, con puntos) y envíasela a tus amigos. Ellos la añaden en Multijugador.

Pide a un amigo que lo pruebe. Muchos routers no dejan entrar con tu propia dirección pública desde dentro de tu red.

Si la dirección de internet del propio router no es la pública que has buscado, tu proveedor comparte una dirección entre varios clientes y la redirección no puede funcionar. Pide al proveedor una dirección pública, conecta a todos con una aplicación de red privada como Tailscale, o alquila un servidor.

## Antes de abrirlo a internet {#before-you-open-it-to-the-internet}

- Activa la whitelist para que solo entre quien tú pongas en la lista: escribe `whitelist on` y `whitelist add <nombre>` en la consola del servidor.
- Deja `online-mode=true`. Así Mojang comprueba que los jugadores son quienes dicen ser.
- Redirige solo el puerto del servidor.
- Haz copias del mundo: detén el servidor y copia su carpeta.

## Cuando un amigo no puede entrar {#when-a-friend-cant-join}

| Minecraft dice | Comprueba |
| --- | --- |
| Connection refused | ¿Está el servidor en marcha y es correcto el puerto? Con un `server-port` distinto de 25565, la dirección termina en él, como en `203.0.113.5:25570`. |
| Connection timed out | El firewall o la redirección de puertos no lo dejan pasar, o la dirección ha cambiado. |
| You are not white-listed on this server! | Escribe `whitelist add <nombre>` en la consola. |
| Incompatible client u Outdated client | Necesita la versión de Minecraft para la que es el servidor. |
