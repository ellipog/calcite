---
title: Servidor de Minecraft para jogar com amigos
description: Hospede um servidor de Minecraft no seu próprio computador para jogar com amigos, no mesmo Wi-Fi ou pela internet abrindo uma porta, e o que conferir quando eles não conseguem entrar.
---

# Servidor de Minecraft para jogar com amigos

Você pode rodar um servidor de Minecraft no seu próprio computador e jogar nele com amigos. [Primeiros passos](start.md) explica como instalar. Em um servidor no seu próprio computador, você entra por esse computador com `localhost`. Os outros precisam do endereço dele e de passagem pelo firewall e pelo roteador. Todos precisam do Minecraft: Java Edition na versão que o servidor mostra ao iniciar. Se o seu servidor tiver um `server-port` diferente de 25565, use esse nestes passos e coloque-o depois do endereço, como em `192.168.1.20:25570`.

## Na mesma rede {#on-the-same-network}

1. Descubra o endereço do computador. O instalador mostra. Se não, rode `ipconfig` no Windows e procure Endereço IPv4, ou `hostname -I` no Linux. Ele costuma começar com `192.168.`
2. Libere o servidor no firewall. O Windows pergunta na primeira vez que ele inicia: permita redes privadas. No Linux, se houver um firewall ativo, use a linha do seu:

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. No Minecraft, seu amigo abre Multijogador, Adicionar servidor, e coloca esse endereço.

## Pela internet {#over-the-internet}

Seu roteador precisa repassar as conexões do Minecraft para o computador onde o servidor roda, o que se chama redirecionamento de portas. As configurações mudam de um roteador para outro, mas os passos são os mesmos:

1. Nas configurações do roteador, dê ao computador um endereço fixo na sua rede, geralmente chamado de reserva DHCP.
2. Adicione uma regra de redirecionamento de portas: TCP, porta 25565, para esse endereço e a mesma porta.
3. Pesquise "qual é o meu IP" na web para achar seu endereço público (o IPv4, com pontos) e mande para seus amigos. Eles o adicionam em Multijogador.

Peça para um amigo testar. Muitos roteadores não deixam entrar pelo seu próprio endereço público de dentro da sua rede.

Se o endereço de internet do próprio roteador não for o público que você achou, seu provedor divide um endereço entre vários clientes, e o redirecionamento não tem como funcionar. Peça um endereço público ao provedor, conecte todos com um aplicativo de rede privada como o Tailscale, ou alugue um servidor.

## Antes de abrir para a internet {#before-you-open-it-to-the-internet}

- Ligue a whitelist para que só entre quem estiver na sua lista: digite `whitelist on` e `whitelist add <nome>` no console do servidor.
- Deixe `online-mode=true`. Com isso, a Mojang confere se os jogadores são quem dizem ser.
- Redirecione só a porta do servidor.
- Faça backup do mundo: pare o servidor e copie a pasta dele.

## Quando um amigo não consegue entrar {#when-a-friend-cant-join}

| O Minecraft diz | Confira |
| --- | --- |
| Connection refused | O servidor está rodando, e a porta está certa? Com um `server-port` diferente de 25565, o endereço termina nele, como em `203.0.113.5:25570`. |
| Connection timed out | O firewall ou o redirecionamento de portas não está deixando passar, ou o endereço mudou. |
| You are not white-listed on this server! | Digite `whitelist add <nome>` no console. |
| Incompatible client ou Outdated client | Ele precisa da versão do Minecraft para a qual o servidor foi feito. |
