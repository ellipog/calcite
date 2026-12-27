---
title: Jak uruchomić serwer Create z wtyczkami
description: Create i wtyczki na jednym serwerze Minecraft. Create Onward na Calcite dla 26.4.1 albo Arclight lub NeoForge dla 1.21.1.
---

# Jak uruchomić serwer Create z wtyczkami

Create to mod dla NeoForge, a NeoForge nie wczytuje wtyczek dla Paper, Spigot i Bukkit. Jedno i drugie naraz można mieć na trzy sposoby:

| Sposób | Minecraft | Wtyczki | Co instalują gracze |
| --- | --- | --- | --- |
| [Calcite z Create Onward](#calcite-with-create-onward) | 26.4.1 | Własne wtyczki Calcite | Fabric i Create Onward |
| [Arclight z Create](#arclight-with-create) | 1.21.1 | Bukkit i Spigot | NeoForge i Create |
| [NeoForge z Create i mody zamiast wtyczek](#mods-in-place-of-plugins) | 1.21.1 | Brak | NeoForge i Create |

Jeśli masz już świat z Create albo chcesz używać dodatków do Create, zostań przy NeoForge. Dodatki to mody, więc nie działają na Calcite.

## Calcite z Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/pl/plugins/create) to nieoficjalny port Create 6.0.9. Na Calcite jest wtyczką i działa obok innych. Ma maszyny obrotowe, taśmociągi, płyny, ruchome maszyny, pociągi, paczki, schematy i redstone z Create. Zespół Create go nie tworzy ani nie wspiera, więc problemy zgłaszaj [do Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Przygotowanie serwera {#set-up-the-server}

1. [Zainstaluj Calcite](start.md) w systemie Linux, Windows lub na Macu z układem Apple i uruchom go.
2. Wpisz to w jego konsoli:

   ```text
   plugin install create
   ```

3. Zainstaluj pozostałe wtyczki, które chcesz mieć. `plugin browse` pokazuje, co jest w [sklepie z wtyczkami](https://calcitemc.com/pl/plugins):

   ```text
   plugin install calcentials
   ```

4. Wpisz `restart`, a potem `plugin list`, aby sprawdzić, czy działają.

### Co instalują gracze {#what-players-install}

1. [Fabric Loader](https://fabricmc.net/use/) dla Minecraft 26.4.1.
2. Mod: pobierz `create-onward-26.4.1-6.0.9-3.jar` z [najnowszego wydania](https://github.com/ellipog/create-onward/releases/latest) i umieść go w folderze `mods`. Nie wymaga Fabric API.
3. Uruchom grę. Za pierwszym razem mod pobiera z GitHuba tekstury, modele i dźwięki Create, około 35 MB, ponieważ nie wolno ich rozpowszechniać w pliku moda.

Gracze bez moda nie mogą dołączyć. Widzą wtedy, jakiego moda potrzebują.

### Wtyczki, które do niego pasują {#plugins-to-go-with-it}

Te trzy wczytały się razem z Create Onward 1.0.1 na Calcite 1.0.0:

| Wtyczka | Co dodaje | Polecenie instalacji |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/pl/plugins/calcentials) | Domy, warpy, spawn, prośby o teleportację, zestawy i ekonomię | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/pl/plugins/caledit) | Najważniejsze funkcje WorldEdit: wand, set, replace, copy, paste, undo i schematy | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/pl/plugins/universal_graves) | Grób, który po śmierci przechowuje twoje przedmioty i XP | `plugin install universal_graves` |

Wtyczki dla Paper, Spigot lub Bukkit nie działają na Calcite.

### Warto wiedzieć {#good-to-know}

- Ustawienia są w `plugins/create/config.toml`. To te same, które mod ma w `config/create/server.json`.
- Nie otwieraj świata utworzonego z Create dla NeoForge. Zawartość maszyn może przepaść.
- W świecie, który już masz, złoże cynku pojawia się tylko w chunkach utworzonych po zainstalowaniu Create Onward.
- Maszyny nie ruszają miejsc chronionych przez inną wtyczkę, na przykład zajętej działki.
- Po poleceniu `restart` gracze w systemach Linux i macOS pozostają połączeni, a jeśli jadą pociągiem, także na swoim miejscu. Zobacz [Jak zrestartować serwer Minecraft bez wyrzucania graczy](restart-without-kicking.md).
- Zrób kopię zapasową świata, zanim usuniesz wtyczkę. Bez wtyczki bloki i przedmioty z Create znikają.

## Arclight z Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) to osobny projekt, który dodaje obsługę wtyczek Bukkit do serwerów NeoForge, Forge i Fabric. Jego najnowsze stabilne wydanie dla Minecraft 1.21.1 to 1.0.1, a [Create](https://modrinth.com/mod/create) ma wersję dla 1.21.1 na NeoForge.

1. Pobierz plik NeoForge dla 1.21.1 z [wydań Arclight](https://github.com/IzzelAliz/Arclight/releases) i uruchom go raz.
2. Umieść Create w `mods`, a wtyczki w `plugins`, i zrestartuj serwer.

Nie sprawdzaliśmy na nim Create. Najpierw wypróbuj wtyczki na kopii świata, bo nie powstawały z myślą o blokach z Create.

## Mody zamiast wtyczek {#mods-in-place-of-plugins}

Wiele wtyczek ma mod, który robi to samo. Te mają wersję dla NeoForge 1.21.1, a gracze nie muszą ich instalować:

| Do czego | Mod |
| --- | --- |
| Uprawnienia | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Edycja świata | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Ochrona działek | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Dla Minecraft 26.4.1 na Fabric Create Onward ma też plik dla serwera, `create-onward-26.4.1-6.0.9-3-server.jar`, w [najnowszym wydaniu](https://github.com/ellipog/create-onward/releases/latest).
