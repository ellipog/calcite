---
title: 开 Minecraft 服务器与好友联机
description: 在自己的电脑上开 Minecraft 服务器和好友联机。同一 Wi-Fi 或通过端口映射从互联网加入，以及好友进不来时该检查什么。
---

# 开 Minecraft 服务器与好友联机

你可以在自己的电脑上运行 Minecraft 服务器，和好友一起玩。安装方法见[快速开始](start.md)。对于运行在自己电脑上的服务器，在这台电脑上用 `localhost` 即可加入。其他人需要知道它的地址，并且要能通过防火墙和路由器。所有人都需要使用服务端启动时显示的版本的 Minecraft: Java Edition。如果 `server-port` 不是 25565，请在以下步骤中改用你的端口，并把它加在地址后面，例如 `192.168.1.20:25570`。

## 同一网络 {#on-the-same-network}

1. 查看电脑的地址。安装程序会显示它。也可以在 Windows 上运行 `ipconfig` 并查找“IPv4 地址”，或在 Linux 上运行 `hostname -I`。地址通常以 `192.168.` 开头。
2. 在防火墙中放行服务端。Windows 会在首次启动时询问，请允许专用网络。在 Linux 上，如果启用了防火墙，请运行对应的命令：

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. 好友在 Minecraft 中打开“多人游戏”、“添加服务器”，填入该地址。

## 通过互联网 {#over-the-internet}

路由器需要将 Minecraft 的连接转交给运行服务端的电脑，这称为端口转发。各路由器的设置界面不同，但步骤相同：

1. 在路由器设置中，为这台电脑分配固定的内网地址，通常称为 DHCP 保留或静态地址分配。
2. 添加端口转发规则：TCP，端口 25565，转发到该地址的相同端口。
3. 在网上搜索“我的 IP”查到公网地址（带点的 IPv4 地址），发给好友。好友在“多人游戏”中添加它。

请让好友来测试。许多路由器不允许从自己的网络内部通过自己的公网地址加入。

如果路由器自身的互联网地址与查到的公网地址不同，说明运营商让多个用户共用一个地址，端口转发无法生效。可以向运营商申请公网地址，用 Tailscale 等专用网络应用将大家连接起来，或租用服务器。

## 向互联网开放之前 {#before-you-open-it-to-the-internet}

- 开启白名单，只允许名单中的人加入：在服务端控制台输入 `whitelist on` 和 `whitelist add <玩家名>`。
- 保持 `online-mode=true`，由 Mojang 验证玩家身份。
- 只转发服务端的端口。
- 备份世界：停止服务端并复制其文件夹。

## 好友无法加入时 {#when-a-friend-cant-join}

| Minecraft 提示 | 检查 |
| --- | --- |
| Connection refused | 服务端是否在运行，端口是否正确？如果 `server-port` 不是 25565，地址末尾要加上端口，例如 `203.0.113.5:25570`。 |
| Connection timed out | 防火墙或端口转发没有放行，或者地址已经改变。 |
| You are not white-listed on this server! | 在控制台输入 `whitelist add <玩家名>`。 |
| Incompatible client 或 Outdated client | 好友需要使用服务端对应的 Minecraft 版本。 |
