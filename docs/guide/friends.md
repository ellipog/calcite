---
title: Hosting a server for friends
description: Host a Minecraft server on your own computer and let friends join, on the same Wi-Fi or over the internet with port forwarding, and what to check when they can't.
---

# Hosting a server for friends

You can run a Minecraft server on your own computer and play on it with friends. [Getting started](start.md) says how to install it. You join from the same computer at `localhost`. Others need its address, and a way through the firewall and the router. Everyone needs Minecraft: Java Edition in the version the server's start shows. If your server has another `server-port` than 25565, use that one in the steps here, and put it after the address, as in `192.168.1.20:25570`.

## On the same network

1. Find the computer's address. The installer shows it. Otherwise, run `ipconfig` on Windows and look for IPv4 Address, or `hostname -I` on Linux. It often starts with `192.168.`
2. Let the server through the firewall. Windows asks the first time it starts: allow private networks. On Linux, if a firewall is on, use the line for yours:

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. In Minecraft, your friend opens Multiplayer, Add Server, and gives it that address.

## Over the internet

Your router has to pass Minecraft's connections on to the computer the server runs on, which is called port forwarding. Every router's settings look different, but the steps are the same:

1. In the router's settings, give the computer a fixed address on your network, often called a DHCP reservation.
2. Add a port forwarding rule: TCP, port 25565, to that address and the same port.
3. Look up your public address by searching the web for "what is my IP" (the IPv4 one, with dots), and send it to your friends. They add it in Multiplayer.

Ask a friend to try it. Many routers don't let you join by your own public address from inside your network.

If the router's own internet address isn't the public one you looked up, your provider shares one address between customers, and forwarding can't work. Ask the provider for a public address, connect everyone with a private network app such as Tailscale, or rent a server.

## Before you open it to the internet

- Turn the whitelist on, so only people you list can join: type `whitelist on` and `whitelist add <name>` in the server's console.
- Leave `online-mode=true`. It has Mojang check that players are who they say they are.
- Forward only the server's port.
- Back the world up: stop the server and copy its folder.

## When a friend can't join

| Minecraft says | Check |
| --- | --- |
| Connection refused | Is the server running, and is the port right? With another `server-port` than 25565, the address ends in it, as in `203.0.113.5:25570`. |
| Connection timed out | The firewall or the port forwarding isn't letting it in, or the address has changed. |
| You are not white-listed on this server! | Type `whitelist add <name>` in the console. |
| Incompatible client, or Outdated client | They need the Minecraft version the server is for. |
