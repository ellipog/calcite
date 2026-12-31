---
title: Jak wpuścić na serwer starsze wersje Minecrafta
description: Wpuść na jeden serwer graczy z Minecraft 1.8 i nowszym. Refract na Calcite albo ViaVersion, ViaBackwards i ViaRewind na Paper, Velocity i Fabric.
---

# Jak wpuścić na serwer starsze wersje Minecrafta

Serwer Minecraft wpuszcza tylko graczy z tą samą wersją gry. Wtyczka, która tłumaczy między wersjami, wpuszcza też pozostałych, a gracze niczego nie instalują:

| Serwer | Co zainstalować | Kto może dołączyć |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | Od 1.8 do 26.4.1 |
| [Paper i Velocity](#paper-and-velocity) | ViaVersion i ViaBackwards, a dla najstarszych wersji także ViaRewind | 1.7 i nowsze |
| [Fabric](#fabric) | ViaFabric, ViaBackwards i ViaRewind | 1.7 i nowsze |

## Calcite {#calcite}

[Refract](https://calcitemc.com/pl/plugins/refract) działa w systemach Linux i Windows x64. Nie ma wersji dla macOS.

1. Wpisz to w konsoli:

   ```text
   plugin install refract
   ```

2. Wpisz `restart`. W dzienniku pojawi się `Wczytano wtyczkę refract`.

Gracze dołączają pod tym samym adresem co zawsze. Nie ma proxy ani dodatkowego portu.

### Czat dla 1.19.2 i starszych {#chat-for-1192-and-older}

Przy `online-mode=true` gracze z wersją 1.19.2 i starszymi mogą dołączyć i grać, ale nie mogą pisać na czacie, bo ich gra nie umie podpisywać wiadomości tak, jak wymaga tego 26.4. Aby im na to pozwolić, ustaw to w `calcite.properties` i zrestartuj serwer:

```properties
unsigned-chat-for-older-versions=true
```

Wszyscy inni nadal podpisują swoje wiadomości. Wiadomości graczy ze starszymi wersjami nie są podpisane, więc nie można ich zgłosić do Mojang ani ukryć na ekranie interakcji społecznych w grze. Każdy może dołączyć ze starszą wersją, więc po włączeniu tego ustawienia to gracz decyduje, czy podpisuje wiadomości. Więcej jest w sekcji [Niepodpisany czat](configuration.md#unsigned-chat).

### Co widzą gracze ze starszymi wersjami {#what-players-on-older-versions-see}

Jeśli gra czegoś nie zna, pokazuje najbardziej podobną rzecz, jaką ma. Refract jeden raz proponuje graczom małą paczkę zasobów, dzięki której nowsze bloki, przedmioty i dźwięki wyglądają i brzmią tak, jak powinny. Kto odmówi, nadal może grać.

| Wersja | Z paczką |
| --- | --- |
| Od 1.17 do 26.3 | Prawie wszystko wygląda tak, jak powinno |
| Od 1.9 do 1.16.5 | Większość bloków i przedmiotów wygląda tak, jak powinna. Gracze widzą 256 z 384 bloków wysokości świata |
| 1.8 | Większość nowszych bloków, przedmiotów i mobów wygląda jak starsze i nie ma drugiej ręki. Gracze sami włączają paczkę |

Na stronie Refract jest [każda wersja](https://github.com/TrygveDev/refract#compatibility) z informacją, ile z 26.4.1 pokazuje.

### Warto wiedzieć {#good-to-know}

- Duża liczba graczy ze starszymi wersjami wydłuża ticki. We własnym teście Refract na małej maszynie było to od 10 do 11 ms każdego ticka przy 20 graczach z różnymi wersjami i 53 ms przy 50. Tick ma 50 ms.
- Kusze ładują się za szybko w wersjach od 1.8 do 1.13.2, co ma znaczenie w PvP.
- W systemie Linux gracze ze starszymi wersjami pozostają połączeni podczas `restart`. W systemie Windows wszyscy muszą dołączyć ponownie.

## Paper i Velocity {#paper-and-velocity}

| Wtyczka | Co wpuszcza |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Wersje nowsze niż twój serwer |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Wersje starsze niż twój serwer. Wymaga ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 i 1.8. Wymaga obu pozostałych |

1. Pobierz te, których potrzebujesz. 27 grudnia 2026 wtyczki dla 26.4.1 były kompilacjami beta. Projekt zaleca najnowszą betę i ten sam rodzaj kompilacji dla wszystkich trzech.
2. Umieść je w `plugins` i zrestartuj serwer.

Z ViaBackwards gracze z wersjami starszymi niż 1.17 nie widzą bloków poniżej y 0 ani powyżej y 255 i nie mogą ich używać.

## Fabric {#fabric}

Umieść [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards), a dla 1.7 i 1.8 także [ViaRewind](https://modrinth.com/mod/viarewind) w folderze `mods` serwera, razem z [Fabric API](https://modrinth.com/mod/fabric-api). 27 grudnia 2026 ViaFabric dla 26.4.1 był kompilacją alfa.

Pomaga to tylko wtedy, gdy twoje pozostałe mody nie dodają bloków ani przedmiotów. Takie mody muszą mieć też gracze, razem z wersją Minecrafta, dla której te mody powstały.
