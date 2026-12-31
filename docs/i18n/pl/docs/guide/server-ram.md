---
title: Ile RAM-u potrzebuje serwer Minecraft?
description: Ile pamięci zużywa serwer Minecraft na Calcite i Vanilla (pomiary dla 1 do 20 graczy), ile zaleca Paper i co zużywa jej najwięcej.
---

# Ile RAM-u potrzebuje serwer Minecraft?

Najbardziej zależy to od tego, jak duża część świata jest wczytana, czyli jak daleko widzą gracze i jak daleko są od siebie.

## Calcite {#calcite}

Calcite nie jest programem w Javie, więc nie ustawiasz mu ilości pamięci. Zajmuje tyle, ile potrzebuje, i zwalnia pamięć, gdy gracze wychodzą.

Calcite 1.0.0 w Linuksie z 4 wątkami procesora, w nowym świecie z zasięgiem widzenia 10:

| Gracze online | Zużycie pamięci | Działał z limitem |
| --- | --- | --- |
| 1 | 300 MiB | 512 MiB |
| 20 w jednym miejscu | 320 MiB | 512 MiB |
| 5, daleko od siebie | od 800 do 900 MiB | 1 GiB |
| 10, daleko od siebie | od 1,2 do 1,3 GiB | 2 GiB |
| 20, daleko od siebie | od 1,9 do 2,2 GiB | 3 GiB. Przy 2 GiB zabrakło mu pamięci |

Gdy nikogo nie było online, serwer zużywał 105 MiB.

Graczami były chodzące boty. Te, które były daleko od siebie, rozmieszczono na przestrzeni 6000 bloków nowego terenu, więc każdy miał wczytaną własną część świata i z nikim jej nie dzielił. Nie było żadnych wtyczek, a procesorem był i9-13900K. Przy wszystkich 32 wątkach tego procesora 20 graczy daleko od siebie zajęło od 2,2 do 2,6 GiB.

- **Zostaw zapas pamięci na restart.** Nowy serwer uruchamia się, zanim stary się zatrzyma, więc przez kilka sekund działają dwa. Przy 10 graczach daleko od siebie na 32 wątkach zużycie pamięci wzrosło podczas restartu z 1,6 do 2,3 GiB.
- **Sprawdź, ile serwer zużywa teraz**, poleceniem `tps` w konsoli.

### Mniejsze zużycie, gdy nikogo nie ma online {#use-less-while-nobody-is-online}

W systemach Linux i macOS ustaw to w `calcite.properties`:

```properties
deep-sleep=true
```

Serwer wyłącza się, gdy przez minutę nikogo nie ma online, i uruchamia się ponownie, gdy ktoś dołącza. Uśpiony w Linuksie zużywa mniej niż 1 MB. Świat w tym czasie stoi w miejscu. Zobacz [Głębokie uśpienie](../hosting.md#deep-sleep).

## Paper i inne serwery w Javie {#paper-and-other-java-servers}

Ilość pamięci dla serwera w Javie ustawiasz przez `-Xms` i `-Xmx`, oba z tą samą wartością:

```sh
java -Xms6G -Xmx6G -jar paper.jar --nogui
```

W trakcie działania serwer zapełnia całą tę pamięć, nie oddaje jej, gdy gracze wychodzą, a do tego potrzebuje jeszcze więcej. Serwer Mojang dla 26.4.1, z tymi samymi botami na tych samych 4 wątkach:

| Gracze online | `-Xmx` | Zużycie pamięci |
| --- | --- | --- |
| 1 | `1G` | 1,4 GiB |
| 20 w jednym miejscu | `1G` | 1,4 GiB |
| 5, daleko od siebie | `1G` | 1,6 GiB |

[Dokumentacja Paper](https://docs.papermc.io/paper/aikars-flags/) zaleca co najmniej 6 do 10 GB, niezależnie od tego, jak mało jest graczy. W przypadku paczki modów sprawdź, co podaje jej strona.

- **Nie oddawaj mu wszystkiego.** Paper zaleca `-Xmx` o 1000 do 1500 MB mniejsze niż pamięć, którą daje ci hosting, czyli `-Xmx6500M` na serwerze z 8 GB.
- **Więcej nie zawsze znaczy lepiej.** Gdy serwer ma już tyle, ile potrzebuje, dodatkowa pamięć nie pomaga na lagi.

## Co zużywa najwięcej {#what-uses-the-most}

- **Zasięg widzenia.** Przy 10 każdy gracz ma wokół siebie 473 chunki. Przy 16 jest ich 1057. Najpierw zmniejsz `view-distance` w `server.properties`.
- **Gracze daleko od siebie.** Każdy potrzebuje własnej części świata. 20 graczy w jednym miejscu zajęło mniej więcej tyle pamięci co jeden.
- **Mody i wtyczki.** Sprawdź, ile pamięci według opisu potrzebuje każdy z nich.

Jeśli serwer ma lagi, ale ma jeszcze wolną pamięć, dołożenie kolejnej nie pomoże. Zajrzyj zamiast tego do [profilera](profiling.md).
