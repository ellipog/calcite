<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite to serwer Minecraft: Java Edition 26.4.1 z pełną zgodnością z wersją vanilla, napisany od podstaw w języku [Calx](https://calxlang.com). Gracze dołączają za pomocą zwykłego klienta gry, a rozgrywka jest taka sama jak na oficjalnym serwerze Mojang przy jednoczesnym odczycie i zapisie tych samych światów, paczek danych i pliku `server.properties`.

[Pobierz](https://calcitemc.com/pl/download) · [Dokumentacja](https://calcitemc.com/pl/docs) · [Sklep z wtyczkami](https://calcitemc.com/pl/plugins) · [Statystyki](https://calcitemc.com/pl/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · Polski · [Русский](README.ru.md)

## Funkcje

- **Tryb przetrwania.** Moby, walka, redstone, uprawy, handel, zaklinanie, najazdy, Nether, End i bossowie działają jak w Vanilla.
- **Światy.** To samo ziarno daje taki sam teren jak w Vanilla. Świat można [przenieść z serwera Vanilla do Calcite i z powrotem](https://calcitemc.com/pl/docs/vanilla#moving-a-world). Najpierw zrób jego kopię zapasową.
- **Polecenia i paczki danych.** Calcite obsługuje polecenia Vanilla oraz paczki danych z funkcjami, recepturami, tabelami łupów i regułami generowania świata.
- **Konta i czat.** Działa tryb online z kontami Mojang, podpisywanie wiadomości na czacie i obsługa serwerów proxy Velocity.
- **Restarty.** W systemach Linux i macOS gracze pozostają połączeni podczas restartu serwera i przejścia na nową wersję.
- **Awarie.** W systemach Linux i macOS serwer sam uruchamia się ponownie, a gracze wracają do świata [po mniej więcej sekundzie](https://calcitemc.com/pl/docs/hosting#what-a-crash-costs-a-player) bez ponownego łączenia się.
- **Wtyczki.** Własne API Calcite obsługuje wtyczki natywne i wtyczki WebAssembly działające w piaskownicy. Wtyczki mogą dodawać bloki, przedmioty i światy oraz [zastępować teren, AI mobów, walkę i nie tylko](pl/docs/plugins/providers.md). Możesz je przeładować podczas pracy serwera, a wtyczka stworzona dla Calcite 1.0 działa dalej w każdej wersji 1.x.
- **Hosting.** Dostępne są wersje na Windows, Linux i macOS, obraz Dockera, szablony instalacji (eggs) dla paneli Pterodactyl i Pelican, generowanie chunków z wyprzedzeniem oraz profiler.

## Ograniczenia

- **Jeden wątek aktualizuje wszystkie byty w każdym ticku**, tak jak w Vanilla. Inne wątki generują, oświetlają, wczytują i zapisują chunki oraz kodują i kompresują pakiety. Gdy serwer ma do dyspozycji co najmniej trzy procesory, a gracze są daleko od siebie, inne wątki obsługują też naturalne pojawianie się mobów, losowe ticki, deszcz i śnieg. Przy ustawieniu [`parallel-regions=false`](https://calcitemc.com/pl/docs/configuration#multithreading) również to wykonuje jeden wątek.
- **Wtyczki i mody do innych serwerów nie działają w Calcite bez zmian.** Dotyczy to m.in. wtyczek do Bukkit, Spigot i Paper oraz modów do Fabric, Forge i NeoForge. Powstaje [konwerter](../../tools/jar2calcite.calx) wtyczek do Bukkit i Paper. Na razie działa z nim niewiele wtyczek, a z opcją `--inspect` pokazuje, czego jeszcze brakuje danej wtyczce.
- **W systemie Windows** po restarcie wszyscy gracze muszą połączyć się ponownie. Po awarii serwer pozostaje wyłączony, dopóki go nie uruchomisz.

## Jak uruchomić serwer

Jedno polecenie pobiera i sprawdza najnowszą wersję nocną, a następnie konfiguruje serwer na podstawie odpowiedzi na kilka pytań, m.in. o akceptację umowy licencyjnej Minecrafta.

W systemie Windows uruchom polecenie w PowerShellu.

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

W systemie Linux użyj terminala.

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Instalator używa wersji nocnych, chyba że wybierzesz stabilne wydania. Wersja nocna powstaje co noc z najnowszych zmian. Stabilne wydanie jest dla ciebie, jeśli od najnowszych funkcji wolisz wersję, która od pewnego czasu dostaje tylko poprawki. Zainstalujesz je pierwszym z tych poleceń w systemie Windows, a drugim w Linuksie:

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Później możesz [przełączyć serwer między nimi](https://calcitemc.com/pl/docs/start#nightlies-and-stable-releases).

W poradniku [Serwer Minecraft dla znajomych](pl/docs/guide/friends.md) znajdziesz instrukcje dołączania do serwera. Jeśli wolisz zainstalować serwer ręcznie, wykonaj poniższe kroki.

Ustawiając `eula=true` w tych poleceniach, akceptujesz [umowę licencyjną Minecrafta](https://aka.ms/MinecraftEULA).

**Linux i macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

Na komputerze z systemem Linux i procesorem ARM64 pobierz plik `calcite-linux-arm64.tar.gz`, a na Macu z układem Apple plik `calcite-macos-arm64.tar.gz`. W minimalnej instalacji Linuksa może być konieczne wcześniejsze zainstalowanie [biblioteki libcurl i certyfikatów CA](https://calcitemc.com/pl/docs/start#download-a-nightly).

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

Powyższe polecenia pobierają najnowszą wersję nocną. Aby dostać najnowsze stabilne wydanie, pobierz plik z `https://calcitemc.com/download/archive/release/` zamiast z `https://calcitemc.com/download/archive/` lub użyj obrazu Dockera `ghcr.io/ellipog/calcite:latest`.

Przy pierwszym uruchomieniu serwer pobiera od Mojang kilka megabajtów danych gry i tworzy nowy świat. Gdy zobaczysz poniższy komunikat, możesz już połączyć się z serwerem pod adresem `localhost`.

```text
   calcite   Minecraft 26.4.1 · ready in 1567.1 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

Na [stronie pobierania](https://calcitemc.com/pl/download) znajdziesz wszystkie wersje, w tym wersję dla procesorów bez AVX2. Możesz tam też dodać swoje ustawienia, białą listę i listę operatorów bezpośrednio do archiwum. Poradnik [Pierwsze kroki](pl/docs/guide/start.md) opisuje każdy etap instalacji i wyjaśnia, jak skompilować Calcite z kodu źródłowego.

Raz na godzinę serwer informuje calcitemc.com, że działa. Wysyła przy tym [wyłącznie losowy identyfikator](https://calcitemc.com/pl/docs/configuration#heartbeat). Aby wyłączyć tę funkcję, ustaw `heartbeat=false` w pliku `calcite.properties`.

## Testy wydajności

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Wykres słupkowy liczby chunków terenu Vanilla generowanych na sekundę przy 32 wątkach. Dokładne wyniki znajdują się w tabeli poniżej." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

Liczba chunków terenu Vanilla generowanych na sekundę w zależności od liczby wątków

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Serwer | 1 wątek | 8 wątków | 32 wątki |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3721** | **5539** |
| Pumpkin | 129 | 519 | 1346 |
| C2ME | 83 | 665 | 1265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Pomiary wykonano na komputerze z procesorem i9-13900K i systemem Linux. Tabela pokazuje medianę z 3 prób. Calcite działał na wersji 26.4.1, Pumpkin na 26.4, a pozostałe na 26.3. W testach na 1 i 8 wątkach ograniczenie obejmowało cały proces serwera Pumpkin. Na pozostałych serwerach dotyczyło tylko wątków generujących świat.

Inne wyniki z tego samego komputera

| Pomiar | Wynik |
| --- | --- |
| Klient Mojang dołącza do nowego świata z odległością renderowania ustawioną na 32 chunki (Minecraft 26.4) | Klient wczytuje wszystkie 3725 chunków w 3,2 s |
| Ten sam klient leci z prędkością 269 bloków na sekundę, czyli 25 razy szybciej niż zwykle | Średnio wczytane jest 98,4% chunków w zasięgu widzenia, a w najgorszym przypadku 93,6% |
| Zużycie pamięci serwera bez graczy, z jednym nieruchomym graczem i maksymalne podczas lotu tego gracza | Odpowiednio 176 MiB, 791 MiB i 1365 MiB |
| Obliczanie oświetlenia terenu w porównaniu z silnikiem Vanilla (Minecraft 26.4.1) | 4,6 razy szybciej przy identycznym oświetleniu |

Nie porównywaliśmy jeszcze czasu trwania ticka z wynikami innych serwerów. Na [stronie testów wydajności](../../bench/README.md) (po angielsku) znajdziesz pełne wyniki i instrukcje uruchamiania poszczególnych testów.

## Wtyczki

Wtyczkę piszesz w języku Calx. Ten sam kod możesz skompilować do biblioteki natywnej lub modułu WebAssembly działającego w piaskownicy. Poniższa wtyczka zmienia wiadomość wyświetlaną po dołączeniu gracza.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Zacznij od poradnika [Twoja pierwsza wtyczka](pl/docs/plugins/first-plugin.md) lub przejrzyj [przykładowe wtyczki](pl/plugins/samples/README.md).

## Jak sprawdzamy zgodność z Vanilla

[Zestaw testowy](../../rig/README.md) przekazuje serwerom Vanilla i Calcite te same dane wejściowe, a następnie porównuje wyniki bit po bicie: teren, oświetlenie, pakiety, moby, redstone, płyny, walkę, przedmioty, paczki danych i polecenia w ponad tysiącu sesji rozgrywki i zestawów kontrolnych. Przy każdym pull requeście uruchamiamy te testy, na których wyniki mogą wpłynąć proponowane zmiany.

Calcite zapewnia pełną zgodność z Vanilla wszędzie tam, gdzie różnica byłaby zauważalna dla gracza lub wpłynęłaby na działanie farmy albo paczki danych. Żadna z zamierzonych różnic nie zmienia redstone’u, walki ani AI mobów; każde miejsce, w którym Calcite celowo się różni — na przykład poprawki błędów i luk — znajduje się [na liście](../../rig/differences/README.md), a wszystko inne jest błędem.

## Dokumentacja

**Prowadzenie serwera** · [Pierwsze kroki](pl/docs/guide/start.md) · [Serwer Minecraft dla znajomych](pl/docs/guide/friends.md) · [Przejście z serwera vanilla lub Paper](pl/docs/guide/vanilla.md) · [Konfiguracja](pl/docs/guide/configuration.md) · [Serwer Minecraft w Dockerze](pl/docs/guide/docker.md) · [Szablon (egg) dla paneli Pterodactyl i Pelican](pl/docs/guide/pterodactyl.md) · [Restarty, awarie i hosting](pl/docs/hosting.md) · [Jak naprawić lagi na serwerze](pl/docs/guide/lag.md) · [Profilowanie lagów na serwerze](pl/docs/guide/profiling.md) · [Jak wstępnie wygenerować chunki](pl/docs/pregen.md) · [Serwer za proxy](pl/docs/guide/proxies.md) · [Konsola](pl/docs/guide/console.md) · [Nagrywanie i odtwarzanie](pl/docs/guide/recording.md) · [Mapy światów i generatorów](pl/docs/guide/maps.md)

**Tworzenie wtyczek** · [Twoja pierwsza wtyczka](pl/docs/plugins/first-plugin.md) · [API wtyczek i wszystkie poradniki](pl/plugins/api/HOST_API.md) · [Dokumentacja API](pl/docs/plugins/api/README.md) · [Pakowanie wtyczek](pl/docs/plugins/packaging.md) · [WebAssembly](pl/docs/plugins/wasm.md) · [Testowanie](pl/docs/plugins/testing.md) · [Przykłady](pl/plugins/samples/README.md)

**Rozwijanie Calcite** (po angielsku) · [Jak wnieść swój wkład](../../CONTRIBUTING.md) · [Kod źródłowy](../../src/README.md) · [Zestaw testowy](../../rig/README.md) · [Testy wydajności](../../bench/README.md) · [Generator danych](../../oracle/datagen/README.md) · [Strona internetowa](../../site/README.md) · [Plan rozwoju](../PLAN.md) · [Rejestr decyzji](../decisions.md)

## Pomoc i współpraca

Błędy i propozycje nowych funkcji zgłaszaj w [GitHub Issues](https://github.com/ellipog/calcite/issues). Pytania zadawaj na [Discordzie](https://calcitemc.com/discord). W pliku [CONTRIBUTING](../../CONTRIBUTING.md) znajdziesz instrukcje przesyłania zmian. Oznaczenia takie jak CAL-163 i CLX-580 w dokumentacji i commitach to wewnętrzne numery zadań.

## Licencja

Calcite to projekt z otwartym kodem źródłowym na [licencji MIT](../../LICENSE). Plik [NOTICE](../../NOTICE) wymienia elementy objęte innymi licencjami. Wtyczka może mieć dowolną licencję.

Calcite nie zawiera kodu ani zasobów firmy Mojang. Dane Vanilla odczytuje z pliku JAR klienta Mojang. Korzysta z lokalnie zainstalowanej kopii gry lub pobiera tylko potrzebną część pliku JAR.

To nie jest oficjalny produkt Minecrafta. Projekt nie jest powiązany z firmami Mojang ani Microsoft i nie uzyskał ich aprobaty.
