---
title: Jak zablokować X-ray na serwerze Minecraft
description: Ukryj rudy przed klientami i paczkami zasobów z X-ray na Calcite, Paper, Fabric i NeoForge i nie pozwól graczom szukać diamentów za pomocą ziarna świata.
---

# Jak zablokować X-ray na serwerze Minecraft

Serwer wysyła każdemu graczowi wszystkie bloki wokół niego, także zakopane rudy. Klient lub paczka zasobów z X-ray pomija kamień, więc widać same rudy. Aby to zablokować, serwer musi przestać wysyłać rudy, których nikt nie może zobaczyć:

| Serwer | Co ukrywa rudy | Konfiguracja |
| --- | --- | --- |
| [Calcite](#calcite) | Wbudowana funkcja, domyślnie wyłączona | Jedno ustawienie |
| [Paper](#paper) | Wbudowana funkcja, domyślnie wyłączona | Tryb i lista bloków dla każdego wymiaru |
| [Fabric i NeoForge](#fabric-and-neoforge) | Mod AntiXray | Te same tryby co w Paper |
| Vanilla | Nic | |

W żadnym z tych przypadków gracze niczego nie instalują, a ci, którzy grają uczciwie, niczego nie zauważą.

## Calcite {#calcite}

1. Otwórz `calcite.properties` obok serwera i ustaw:

   ```properties
   hide-ores=true
   ```

2. Wpisz `restart` w konsoli. W dzienniku pojawi się wtedy `Anti-Xray: włączone. Dodatkowe bloki: brak`.

Rudy, skrzynie i generatory mobów, które ze wszystkich sześciu stron otaczają pełne bloki, serwer wysyła teraz jako kamień, który je otacza. Gdy ktoś zniszczy blok obok, serwer jeszcze w tym samym ticku wysyła prawdziwy blok.

### Jak ukryć więcej {#hide-more}

Wszystkie te ustawienia wymagają `hide-ores=true`:

| Ustawienie | Co dodaje | Ile kosztuje |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Małe żyły fałszywej rudy głęboko w skale, więc X-ray nie pokazuje, które są prawdziwe | Trochę przepustowości |
| `hide-ores-decoys=full` | Wysyła każdą dostatecznie głęboko położoną skałę jako rudę, więc X-ray pokazuje ścianę rudy | Pod ziemią około dwa razy więcej przepustowości |
| `hide-ores-raycast=true` | Ukrywa rudy i skrzynie także na ciemnych ścianach jaskiń, dopóki gracz nie może ich zobaczyć | Najwięcej czasu procesora z tych ustawień, w osobnych wątkach |
| `hide-ores-extra-blocks=vault,trial_spawner` | Ukrywa dodatkowe bloki o podanych identyfikatorach | Prawie nic |

Przy `hide-ores-raycast` ruda w ciemnej jaskini może pojawić się z chwilowym opóźnieniem. Przy obu rodzajach fałszywej rudy `restart` wysyła graczom ich chunki od nowa.

Wpisz `mspt`, aby zobaczyć, jaką część każdego ticka zajmuje ta ochrona. Wszystkie szczegóły znajdziesz w sekcji [Ochrona przed X-ray](configuration.md#anti-xray).

### Co nadal widać {#what-still-shows}

- Bez `hide-ores-raycast` rudy na ścianach jaskiń.
- [Distant Horizons](distant-horizons.md) i Voxy dostają teren inną drogą. Jeśli używasz Ridgeline, ustaw `anti_xray = 1` w `plugins/ridgeline/config.toml`, zanim połączą się gracze, i wpisz `restart`.

## Jak sprawić, by ziarno nie zdradzało rud {#keep-the-seed-from-giving-ores-away}

Każdy, kto zna ziarno świata, może bez X-ray sprawdzić, gdzie są w nim diamenty i twierdze. Niektóre mody do klienta ustalają ziarno na podstawie tego, co widzą.

Na Calcite ustaw to w `calcite.properties`, zanim utworzysz świat:

```properties
seed-protection=true
```

O rozmieszczeniu rud, struktur i łupów decyduje wtedy tajny klucz zamiast ziarna. Teren i biomy pozostają takie, jakie były. W świecie, który już masz, dotyczy to tylko nowych chunków. Rób kopię zapasową `data/calcite/worldgen_secret.dat` razem ze światem i pomijaj ten plik, gdy udostępniasz świat. Zobacz [Ochrona przed wykorzystaniem ziarna świata](configuration.md#seed-cracking).

Na Paper ustaw `feature-seeds` w konfiguracji świata, a ziarna struktur w `spigot.yml`. Według Paper nie jest to pełne rozwiązanie.

## Paper {#paper}

1. Otwórz `config/paper-world-defaults.yml` i w sekcji `anticheat`, `anti-xray` ustaw:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Skopiuj listy bloków dla świata podstawowego, Netheru i Endu z [poradnika Paper](https://docs.papermc.io/paper/anti-xray/).
3. Zrestartuj serwer. `/reload` nie wprowadza tej zmiany.

| Tryb | Co widać z X-ray |
| --- | --- |
| `1` | Kamień w miejscu rud zakrytych z każdej strony. Najmniej obciąża komputery graczy |
| `2` | Losowe rudy wszędzie |
| `3` | Losowe rudy, jeden rodzaj na każdą warstwę chunka. Zużywa mniej przepustowości niż `2` |

Rudy powyżej `max-block-height` nie są ukrywane, a rudy przy powietrzu widać w każdym trybie, chyba że w trybie 2 lub 3 dodasz `air` do `hidden-blocks`. Paper ostrzega, że dodanie `air` może obniżyć FPS u graczy.

## Fabric i NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) to port ochrony przed X-ray z Paper, z tymi samymi trzema trybami. Ma wersje dla Minecraft 26.4.1. Umieść go w folderze `mods` serwera. Strona moda objaśnia ustawienia i zaleca tryb 3.

## Jak znaleźć graczy, którzy nadal to robią {#find-players-who-still-do-it}

Licz łupkowe złoża diamentu wydobyte przez każdego gracza. Działa to na każdym serwerze Java Edition:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

Liczba jest obok każdej nazwy na liście graczy i zaczyna się od 0 w chwili dodania licznika. Jeśli ktoś w takim samym czasie znajduje znacznie więcej niż wszyscy inni, warto go poobserwować. Przejdź w tryb widza i sprawdź, czy jego tunele prowadzą prosto do rud.
