---
title: Jak zrestartować serwer Minecraft bez wyrzucania graczy
description: Uruchom ponownie lub zaktualizuj serwer Minecraft bez rozłączania graczy. Poleceniem restart w Calcite albo przez proxy lub /transfer na serwerach Paper, Fabric i Vanilla.
---

# Jak zrestartować serwer Minecraft bez wyrzucania graczy

Serwery Vanilla, Paper, Fabric i NeoForge rozłączają wszystkich, gdy się zatrzymują. Można tego uniknąć na trzy sposoby:

| Sposób | Działa z | Co widzą gracze |
| --- | --- | --- |
| [Restart w Calcite](#restart-calcite) | Calcite w systemach Linux i macOS | Krótką przerwę. Zostają w świecie |
| [Proxy i drugi serwer](#use-a-proxy-and-a-second-server) | Paper i Calcite oraz Fabric lub Forge z odpowiednim modem | Trafiają na drugi serwer, a potem wracają |
| [`/transfer` i drugi serwer](#use-transfer-and-a-second-server) | Każdy serwer Java Edition od Minecraft 1.20.5 | Łączą się z drugim serwerem, a potem znów z pierwszym |

## Restart Calcite {#restart-calcite}

Wpisz to w konsoli serwera albo użyj w grze `/restart` jako operator z uprawnieniami poziomu 4:

```text
restart
```

Nowy proces serwera uruchamia się, gdy stary jeszcze działa. Kiedy nowy jest gotowy, stary zapisuje świat i przekazuje mu połączenia graczy. Nikt nie zostaje rozłączony ani nie widzi ekranu ładowania. Przy dwóch graczach w małym świecie przerwa [trwała 0,14 sekundy](../hosting.md#how-long-it-takes). Trwa dłużej, gdy jest więcej do zapisania.

Gracze mogą zauważyć, że:

- otwarta skrzynia lub inne okno się zamyka;
- jedzenie lub naciąganie łuku trzeba zacząć od nowa.

Jeśli nowy proces nie może się uruchomić, stary działa dalej i nikt nie traci połączenia, a konsola podaje przyczynę.

### Aktualizacja bez wyrzucania graczy {#update-without-kicking-anyone}

`update` instaluje najnowszą kompilację Calcite i uruchamia ją w ten sam sposób:

```text
update
```

Z nową wersją Minecrafta jest inaczej. `upgrade` przenosi na nią serwer, a gracze też potrzebują tej wersji, więc muszą dołączyć ponownie.

### Restart o stałej porze {#restart-at-a-set-time}

Jeśli Calcite jest [zainstalowany jako usługa w systemie Linux](start.md#install-it-with-one-command), uruchom `crontab -e` i dodaj ten wiersz, aby restartować serwer codziennie o 5 rano:

```text
0 5 * * * ~/calcite/manage console restart
```

Jeśli serwer zainstalowano jako root, użyj `sudo crontab -e` i `/usr/local/bin/calcite console restart`. W Dockerze, dla kontenera o nazwie `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

W panelu Pterodactyl lub Pelican utwórz harmonogram, który wysyła polecenie `restart`.

Te sposoby najpierw zatrzymują serwer, więc rozłączają wszystkich: `~/calcite/manage restart`, `systemctl restart`, `docker restart` i przycisk restartu w panelu.

### Powiadomienie dla graczy {#tell-players-about-it}

Gracze nie dostają informacji o restarcie, chyba że ustawisz to w `calcite.properties`:

```properties
restart-messages=true
```

Zobaczą wtedy nad paskiem szybkiego dostępu „Trwa ponowne uruchamianie… Zaraz wracamy”, a potem „Wróciliśmy! (ponowne uruchomienie zajęło 312 ms)”. [Oba teksty można zmienić](../hosting.md#hot-restart-settings).

### Kiedy gracze i tak muszą dołączyć ponownie {#when-players-still-have-to-join-again}

- W systemie Windows `restart` zatrzymuje serwer i uruchamia go od nowa.
- Kto podczas restartu dopiero się loguje, musi spróbować jeszcze raz.
- Kilka ustawień i wtyczek wymaga wcześniejszego zatrzymania serwera, na przykład `record-inputs` albo wtyczka, która przechowuje świat. Zobacz [Restarty z zatrzymaniem serwera](../hosting.md#restarts-that-stop-first).

Po dodaniu wtyczki z nowymi blokami lub przedmiotami albo paczki danych, która zmienia biomy, gracze przez chwilę widzą ekran ładowania, ale pozostają połączeni.

## Proxy i drugi serwer {#use-a-proxy-and-a-second-server}

Gracze łączą się z proxy, a ono może przenosić ich między serwerami. Potrzebujesz drugiego serwera, który działa, gdy pierwszy się restartuje. Wystarczy pusty świat.

1. Postaw [Velocity](https://docs.papermc.io/velocity/getting-started/) przed swoim serwerem. Jego dokumentacja mówi, [z jakimi serwerami działa](https://docs.papermc.io/velocity/server-compatibility/) i jakich modów wymagają Fabric i Forge. W przypadku Calcite zobacz [Serwer za proxy](proxies.md).
2. Wpisz oba serwery do `velocity.toml`. Gdy ktoś dołącza lub zostaje wyrzucony z serwera, Velocity próbuje kolejno serwerów z listy `try`:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Przed restartem wpisz `send all lobby` w konsoli Velocity. Kto w chwili zatrzymania będzie jeszcze na `survival`, też trafi na `lobby`.
4. Zrestartuj serwer. Gdy znów będzie działać, wpisz `send all survival`.

## `/transfer` i drugi serwer {#use-transfer-and-a-second-server}

Bez proxy można wysłać graczy na inny serwer poleceniem `/transfer`. Muszą mieć dostęp do obu adresów.

1. Ustaw `accepts-transfers=true` w `server.properties` na obu serwerach i zrestartuj je raz.
2. Przed restartem wpisz to w konsoli pierwszego serwera, z adresem i portem drugiego:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Zrestartuj pierwszy serwer. Gdy znów będzie działać, odeślij wszystkich z konsoli drugiego serwera:

   ```text
   transfer play.example.com 25565 @a
   ```

## Zmiany, które nie wymagają restartu {#changes-that-dont-need-a-restart}

| Co zmieniasz | Wpisz zamiast tego |
| --- | --- |
| Receptury, tabele łupów, funkcje lub postępy z paczki danych | `reload`, a na Paper `minecraft:reload` |
| `whitelist.json` | `whitelist reload` |
| Wtyczkę Calcite | `plugin update <id>` lub [`plugin reload <id>`](../plugins/reloading.md). Serwer powie, jeśli restart jest jednak potrzebny |
