---
title: Serwer za proxy
description: Skonfiguruj Calcite za serwerem proxy Velocity z przekazywaniem danych graczy w trybie modern.
---

# Serwer za proxy

Podobnie jak Paper, Calcite obsługuje przekazywanie danych graczy w trybie modern przez serwer proxy [Velocity](https://papermc.io/software/velocity). Proxy sprawdza konto każdego gracza i przekazuje do Calcite dane potwierdzające jego tożsamość. Podpisuje je tajnym kluczem znanym obu stronom.

## Konfiguracja {#set-it-up}

W pliku `velocity.toml` serwera Velocity ustaw tryb przekazywania danych.

```toml
player-info-forwarding-mode = "modern"
```

W pliku `calcite.properties` włącz przekazywanie danych. W drugim wierszu po znaku równości wklej zawartość pliku `forwarding.secret` z Velocity.

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Następnie dodaj serwer do sekcji `[servers]` w konfiguracji Velocity tak jak każdy inny serwer. Zezwól na dostęp do portu Calcite wyłącznie z serwera proxy. Po włączeniu przekazywania danych gracze mogą dołączyć do Calcite tylko przez to proxy.

Gracze nie mogą pobierać paczek zasobów wtyczek przez proxy. Jeśli twoje wtyczki udostępniają takie paczki, ustaw `plugin-resource-pack-url` na adres dostępny dla graczy. Więcej informacji znajdziesz w sekcji [Paczki zasobów wtyczek](configuration.md#plugin-resource-packs).

To samo dotyczy stron internetowych wtyczek. Ustaw `plugin-web-url` na adres dostępny dla przeglądarek. Zobacz [Strony internetowe wtyczek](configuration.md#plugin-web-pages).

## Jak działa przekazywanie danych {#what-it-does}

- Gdy klient gracza wyśle pakiet powitalny, Calcite prosi proxy o dane gracza na kanale `velocity:player_info` w wersji 4 i sprawdza podpis za pomocą wspólnego klucza.
- Calcite przypisuje graczowi adres, UUID, nazwę i skórkę przekazane przez proxy. Ten sam adres trafia do dziennika serwera.
- Proxy już sprawdziło konto, więc Calcite pomija ustawienie `online-mode` i nie zapisuje w dzienniku związanego z nim ostrzeżenia.
- Calcite pomija ustawienia `login-throttle` i `pending-connections-per-address`, bo wszyscy gracze łączą się z adresu proxy.
- Velocity rozłącza gracza, który nie odzywa się przez 30 sekund, bez względu na `resource-pack-load-seconds`. Jeśli gracze z wersją 1.12.2 i starszymi są wyrzucani podczas wczytywania paczki zasobów, zwiększ też `read-timeout` w `velocity.toml`.

Gracz, który spróbuje połączyć się z serwerem bezpośrednio, z pominięciem proxy, zobaczy komunikat „Do tego serwera możesz dołączyć tylko przez jego serwer proxy Velocity”. Po angielsku brzmi on `This server only lets players in through its Velocity proxy`. Jeśli dane podpisano innym kluczem lub nie da się ich odczytać, Calcite odrzuca połączenie i zapisuje przyczynę w dzienniku.

Jeśli ustawisz `velocity-forwarding=true` bez podania `velocity-secret`, serwer przerwie uruchamianie i zapisze przyczynę w dzienniku.

## Starsze wersje gry {#older-versions}

Dzięki wtyczce tłumaczącej protokół do serwera mogą dołączyć także gracze korzystający ze starszych wersji gry. Gdy serwer działa za Velocity, ich tożsamość trzeba potwierdzić tak samo jak w przypadku pozostałych graczy. Calcite sam pobiera dane gracza od proxy i sprawdza ich podpis za pomocą tajnego klucza. Wtyczka zmienia tylko format pakietów.

Tak jak tryb modern w Velocity, ta metoda wymaga Minecrafta w wersji 1.13 lub nowszej. W starszych wersjach brakuje pakietu do wysłania takiego zapytania. W angielskiej wersji gry gracz zobaczy komunikat `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`, a serwer odnotuje to w dzienniku. Tryby `legacy` i `bungeeguard` w Velocity działają z tymi wersjami gry, ale Calcite ich nie obsługuje. Tryb `legacy` w ogóle nie potwierdza tożsamości, a `bungeeguard` przesyła jedynie token. Dane gracza przekazywane przez proxy pozostają bez podpisu.
