---
title: Jak używać Distant Horizons na serwerze
description: Wysyłaj odległy teren graczom z Distant Horizons lub Voxy. Ridgeline na Calcite, wtyczka na Paper albo sam mod na Fabric i NeoForge.
---

# Jak używać Distant Horizons na serwerze

Distant Horizons działa na każdym serwerze, ale sam pokazuje tylko miejsca, w których gracz już był. Z pomocą serwera pokazuje też teren, którego gracz jeszcze nie odwiedził:

| Serwer | Co na nim zainstalować | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric i NeoForge](#fabric-and-neoforge) | Sam Distant Horizons | Każda wersja, dla której jest mod, także 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Do 26.2, stan na 27 grudnia 2026 |

Gracze bez moda mogą dołączyć do wszystkich trzech.

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/pl/plugins/ridgeline) wysyła teren do Distant Horizons 3.4.1 i 3.5.0 oraz do [Voxy](#voxy).

1. Wpisz to w konsoli:

   ```text
   plugin install ridgeline
   ```

2. Wpisz `restart`. W dzienniku pojawi się `Wczytano wtyczkę ridgeline`.
3. Jeśli [ukrywasz rudy przed X-ray](stop-xray.md), ustaw `anti_xray = 1` w `plugins/ridgeline/config.toml`, zanim połączą się gracze, i jeszcze raz wpisz `restart`. Ridgeline wysyła teren taki, jaki jest, więc `hide-ores` go nie obejmuje.

### Co robią gracze {#what-players-do}

1. Instalują [Distant Horizons](https://modrinth.com/mod/distanthorizons) dla Minecraft 26.4.1, na Fabric lub NeoForge.
2. Włączają w ustawieniach moda generowanie odległego terenu (Distant Generation).
3. Dołączają do serwera. Teren wypełnia się od środka.

### Ustawienia {#settings}

Są w `plugins/ridgeline/config.toml`. Po ich zmianie zrestartuj serwer.

| Nazwa | Domyślnie | Działanie |
| --- | --- | --- |
| `radius` | 64 | Jak daleko wysyłać teren, w chunkach, do 512. 64 chunki to 1024 bloki |
| `generation` | 1 | Generuje teren, którego nikt nie odwiedził. Przy `0` wysyłany jest tylko teren już wczytany lub zapisany w pamięci podręcznej |
| `generation_radius` | 0 | Generuje nowy teren tylko w promieniu tylu chunków od środka. `0` oznacza wszędzie |
| `anti_xray` | 0 | Przy `1` wysyła tylko wierzch terenu, bez jaskiń i zakopanych rud |
| `requests_per_second` | 2 | Liczba fragmentów po 4 na 4 chunki na gracza i sekundę |
| `slices_per_tick` | 24 | Ile terenu Ridgeline odczytuje w jednym ticku |

**Świat zajmuje coraz więcej miejsca na dysku**, gdy powstaje teren dla graczy, którzy widzą daleko. Aby to ograniczyć, [wygeneruj wcześniej wybrany obszar](../pregen.md), a potem ustaw `generation_radius` na jego promień w chunkach. Chunk ma 16 bloków szerokości.

### Jak przyspieszyć wczytywanie {#load-it-faster}

Distant Horizons domyślnie przyjmuje z serwera 500 KB na sekundę. Gracze mogą zwiększyć `playerBandwidthLimit` w ustawieniach moda. Na serwerze zwiększ razem z tym `requests_per_second` i `slices_per_tick`. Jeśli `mspt` pokazuje wolne ticki, zmniejsz te dwie wartości.

### Voxy {#voxy}

Gracze potrzebują [Voxy](https://modrinth.com/mod/voxy) i [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 lub nowszego. 27 grudnia 2026 wydania Voxy kończyły się na Minecraft 26.3, więc dla 26.4.1 potrzebna jest kompilacja rozwojowa.

## Fabric i NeoForge {#fabric-and-neoforge}

1. Umieść [Distant Horizons](https://modrinth.com/mod/distanthorizons) w folderze `mods` serwera, w tej samej wersji, którą mają gracze.
2. Zostaw Distant Generation włączone w ustawieniach Distant Horizons na serwerze. Bez tego serwer niczego nie wysyła.
3. Gracze też instalują mod i włączają Distant Generation.

## Paper {#paper}

1. Umieść [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) w folderze `plugins` i zrestartuj serwer.
2. Jeśli twoje światy nie nazywają się `world`, `world_nether` i `world_the_end`, dodaj ich nazwy w ustawieniach wtyczki.
3. Wpisz `dhs pregen`, aby wcześniej przygotować odległy teren.

Ustaw `generate_new_chunks: false`, jeśli świat ma się nie powiększać.
