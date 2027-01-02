---
title: API hosta dla wtyczek
description: Co potrafią wtyczki do Calcite, od nowych bloków i światów po własne AI mobów i walkę, oraz z jakiego API i SDK korzystają.
---

# API hosta dla wtyczek

Wtyczka Calcite to natywna biblioteka napisana w języku Calx lub moduł WebAssembly. Oba rodzaje wtyczek wywołują funkcje serwera przez ten sam płaski interfejs binarny (ABI) o nazwie `calcite_v1`. Jego definicję znajdziesz w pliku [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). Na podstawie tego pliku powstaje [dokumentacja API](../../docs/plugins/api/README.md) z wykazem wszystkich funkcji, zdarzeń, dostawców, kodów statusu i układów danych. Z poradników dowiesz się, jak z nich korzystać.

## Co potrafią wtyczki {#what-plugins-can-do}

- **Dodawać nowe rzeczy do gry:** własne [bloki, przedmioty, moby, płyny i receptury](../../docs/plugins/registries.md).
- **Tworzyć światy:** [nowe światy](../../docs/plugins/worlds-and-blocks.md) w trakcie gry oraz [ich teren](../../docs/plugins/worldgen.md), cały lub tylko jeden etap jego generowania.
- **Zmieniać działanie gry:** [zastępować lub dostosowywać](../../docs/plugins/providers.md) walkę, AI mobów, wyszukiwanie ścieżek, pojawianie się mobów, zachowanie bloków, płyny, łupy, handel i uprawnienia.
- **Reagować na to, co się dzieje:** [zdarzenia](../../docs/plugins/events.md) powiadamiają wtyczkę, a wiele z nich można zmienić lub anulować.
- **Pokazywać coś tylko wybranym graczom:** [hologramy, paski bossów i fałszywe bloki](../../docs/plugins/virtual-objects.md), których nie ma w świecie.
- **Komunikować się z modami graczy:** przez [własne dane i surowe pakiety](../../docs/plugins/raw-packets.md).
- **Udostępniać strony internetowe:** [pod adresem, przez który dołączają gracze](../../docs/plugins/web-pages.md).
- **Przeładowywać się w trakcie gry:** [nowa wersja przejmuje działanie](../../docs/plugins/reloading.md), a zapisane dane wtyczki zostają.

[Create Onward](https://calcitemc.com/pl/plugins/create) z maszynami, pociągami i konstrukcjami z Create oraz [Sunstone](https://calcitemc.com/pl/plugins/sunstone), mapa 3D na żywo w przeglądarce, to właśnie wtyczki.

## SDK {#the-sdk}

Wtyczki napisane w języku Calx korzystają z SDK dostępnego w katalogu [`plugins/sdk/`](../../../../../plugins/sdk/). Większości wtyczek wystarczą trzy moduły.

| Moduł | Zawartość |
| --- | --- |
| `calcite` | Moduł generowany na podstawie schematu. Zawiera stałe, takie jak `LOG_LEVEL_INFO` i `CAP_FILES`, rekordy, takie jak `PlayerInfo`, osobny typ dla każdego rodzaju uchwytu (np. `Player`) i typ kontekstu dla każdego zakresu. Metody kontekstu odpowiadają funkcjom, które można wywołać w danym zakresie. |
| `calcite.attrs` | Atrybuty `@plugin`, `@on`, `@command`, `@every`, `@override` i inne. Generują kod eksportujący funkcje wtyczki i rejestrują jej poszczególne składniki podczas wczytywania. |
| `calcite.kit` | Napisane ręcznie typy i funkcje pomocnicze, z których korzystają atrybuty i wtyczki. Należą do nich `Text`, `Event`, `tell` i `reply` oraz narzędzia do obsługi zapisanych rekordów, zadań, wiadomości i asynchronicznych operacji wejścia i wyjścia. |

Moduły takie jak `calcite.items`, `calcite.item_types`, `calcite.item_models` i `calcite.equipment` służą do tworzenia i modyfikowania przedmiotów. Więcej na ten temat znajdziesz w rozdziałach [Ekwipunki](../../docs/plugins/inventories.md) i [Zdarzenia](../../docs/plugins/events.md). Moduł `calcite.abi` zawiera niskopoziomowe funkcje wywoływane przez pozostałe moduły.

Wszystkie składniki wtyczki wymieniasz w jednej strukturze `@plugin`. Z każdej funkcji oznaczonej atrybutem powstaje składnik o nazwie zapisanej w konwencji UpperCamelCase. Na przykład z funkcji `count` powstaje składnik `Count`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

Jeśli pominiesz składnik w strukturze, nigdy się nie uruchomi. Kompilator zgłosi błąd przy jego atrybucie, chyba że wskażesz składnik w innym miejscu, tak jak przy planowaniu zadania.

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

Z rozdziału [Twoja pierwsza natywna wtyczka w języku Calx](../../docs/plugins/first-plugin.md) dowiesz się, jak skompilować i wczytać wtyczkę.

## Konteksty i zakresy {#contexts-and-scopes}

Host tworzy kontekst dla każdego wywołania. Każda funkcja przyjmuje go jako pierwszy argument. SDK przekazuje procedurze obsługi kontekst jednego z sześciu typów. Każdy typ udostępnia tylko metody dozwolone w swoim zakresie, więc kompilator wykrywa próby wywołania funkcji poza tym zakresem.

| Zakres | Kontekst | Co się w nim wykonuje |
| --- | --- | --- |
| region | `RegionCtx` | Obsługa zdarzeń, poleceń graczy, wiadomości do graczy oraz zadań dotyczących gracza lub chunka w odpowiednim regionie. Widoki danych z tego regionu pozostają ważne do zakończenia procedury obsługi. |
| global | `GlobalCtx` | Wczytywanie i usuwanie wtyczki z pamięci, cykliczne wywołania `@every`, wiadomości do instancji globalnej i polecenia z konsoli. |
| worldgen | `WorldgenCtx` | Wywołania dostawcy odpowiedzialnego za generowanie świata. Obejmują etapy generowania chunków na wątkach roboczych, ustalanie punktu odrodzenia i wyszukiwanie struktur. |
| net | `NetCtx` | Obsługa połączenia sieciowego, w tym zapytań o stan serwera, logowania, konfiguracji, surowych pakietów i niestandardowych danych. |
| live | `LiveCtx` | Wywołania [instancji live](../../docs/plugins/live-instance.md) w wątku serwera. Są dostępne dla wtyczek natywnych z uprawnieniem `live`. Zmiany wprowadzane przez funkcje `live_*` od razu widać na całym serwerze. |
| storage | `StorageCtx` | Wywołania dostawcy odpowiedzialnego za przechowywanie świata w osobnym wątku roboczym. Więcej na ten temat znajdziesz w rozdziale [Przechowywanie światów](../../../../plugins/STORAGE.md). |

Kontekst jest ważny tylko podczas wykonywania procedury obsługi. Uchwyty takie jak `Player` czy `Task` możesz przechowywać i przesyłać między regionami. Jeśli gracz opuścił serwer lub byt przestał istnieć, próba użycia jego uchwytu zwróci `stale_handle`.

## Błędy {#errors}

Gdy wywołanie się nie powiedzie, otrzymasz błąd `AbiError`. Pole `code` zawiera ujemny kod statusu, a `name()` zwraca nazwę tego statusu, np. `not_found`. Funkcja `last_error` zwraca opis przyczyny, który możesz zapisać w dzienniku. Przy każdym wywołaniu mogą wystąpić poniższe błędy.

| Status | Przyczyna |
| --- | --- |
| `unsupported` | Host nie udostępnia tej funkcji lub brakuje mu wymaganej przez nią możliwości API. |
| `missing_capability` | Wtyczka nie otrzymała uprawnienia wymaganego przez funkcję. |
| `wrong_phase` | Funkcja działa tylko podczas wczytywania wtyczki, a ten etap już się zakończył. |
| `stale_context` | Wtyczka zachowała kontekst po zakończeniu procedury obsługi. |
| `budget_exceeded` | Wtyczka przekroczyła budżet czasu na tick lub zapisała za dużo danych w dzienniku w ramach jednego wywołania. |

Na każdej stronie poradnika znajdziesz kody statusu zwracane przez opisane tam wywołania. Pełny wykaz zawiera [dokumentacja API](../../docs/plugins/api/README.md#statuses).

## Możliwości hosta i uprawnienia wtyczek {#features-and-capabilities}

Możliwości hosta sprawdzisz za pomocą `has_feature`, podając na przykład `FEATURE_ASYNC_IO`. Uprawnienia określają, co wolno wtyczce. Za pomocą `has_capability` sprawdzisz, czy wtyczka ma dane uprawnienie. W pliku `plugin.toml` wtyczka wymienia uprawnienia, których potrzebuje.

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Domyślnie wtyczka otrzymuje uprawnienia, o które prosi, z wyjątkiem `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` i uprawnień wymienionych w sekcji `deny` w pliku `plugins/capabilities.toml`. Właściciel musi jawnie nadać wszystkie te sześć uprawnień nawet zaufanym wtyczkom. Dla nich `deny` ma pierwszeństwo przed `grant`.

Po ustawieniu `require-trusted-plugins=true` w pliku `calcite.properties` wtyczka otrzymuje na żądanie tylko 9 z 41 uprawnień, w tym `files`. Pozostałe 32, takie jak `providers`, `console` czy `net_http`, operator musi dodatkowo przyznać w pliku `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

W tym trybie wtyczkom o identyfikatorach z listy `trusted-plugins` nie trzeba osobno przyznawać uprawnień, chyba że zawsze wymagają one wyraźnej zgody. W [dokumentacji API](../../docs/plugins/api/README.md#capabilities) sprawdzisz, które uprawnienia wtyczki otrzymują na żądanie. Szczegółowe zasady opisuje rozdział [Uprawnienia wtyczek i budżety czasu](../../docs/plugins/capabilities-and-budgets.md). Gdy tryb ścisły jest wyłączony, serwer przy starcie zapisuje w dzienniku, które z tych uprawnień wtyczka otrzymała bez wyraźnej zgody operatora.

## Wersje {#versions}

Obecna wersja ABI to 1.193. Wtyczkę skompilowaną dla `calcite_v1` można wczytać w każdej wersji Calcite, która korzysta z ABI w wersji 1.x. Serwer sprawdza tylko główny numer wersji w polu `api_version`. Sklep z wtyczkami odrzuca jednak wtyczki WASM, które wywołują funkcje wprowadzone później, niż wskazuje ich `api_version`. Podaj więc wersję, w której pojawiła się najnowsza z używanych funkcji. Kolejne wersje podrzędne jedynie dodają funkcje, zdarzenia i dostawców. W dokumentacji API znajdziesz wersję, od której każdy z tych elementów jest dostępny. Na starszym serwerze nowsza funkcja zwraca `unsupported`. Zanim z niej skorzystasz, sprawdź jej dostępność za pomocą `has_feature` lub `abi_version`. Serwer ustala identyfikatory na podstawie nazw podczas wczytywania wtyczki. Dzięki temu, że kompilator nie zapisuje ich na stałe w kodzie, wtyczki działają także po aktualizacji Minecrafta.

Od Calcite 1.0 API wtyczek jest już tylko rozszerzane, więc wtyczka stworzona dla 1.0 działa dalej w każdym Calcite 1.x. Wtyczka, która wskazuje wersję Minecrafta w `mc_version` lub numery protokołu w `protocol`, nadal wymaga serwera z tą wersją lub tymi protokołami.

## Stan implementacji {#status}

Te strony opisują ABI w wersji 1.193, a host obsługuje wszystkie jego funkcje i zdarzenia. Wtyczka nie może jeszcze przejąć [receptur ani tego, co jest wysyłane do każdego gracza](../../docs/plugins/providers.md#providers). Próba przejęcia jednego z nich kończy się błędem `unsupported`.

## Rozdziały poradnika {#pages}

1. [Twoja pierwsza natywna wtyczka w języku Calx](../../docs/plugins/first-plugin.md)
2. [Wywoływanie funkcji hosta](../../docs/plugins/calling-the-host.md)
3. [Zdarzenia](../../docs/plugins/events.md)
4. [Gracze](../../docs/plugins/players.md)
5. [Byty](../../docs/plugins/entities.md)
6. [Światy i bloki](../../docs/plugins/worlds-and-blocks.md)
7. [Ekwipunki](../../docs/plugins/inventories.md)
8. [Obiekty wirtualne](../../docs/plugins/virtual-objects.md)
9. [Polecenia i uprawnienia](../../docs/plugins/commands-and-permissions.md)
10. [Dane i konfiguracja](../../docs/plugins/data-and-config.md)
11. [Zadania i wiadomości](../../docs/plugins/tasks-and-messages.md)
12. [Usługi](../../docs/plugins/services.md)
13. [Rejestry](../../docs/plugins/registries.md)
14. [Dostawcy](../../docs/plugins/providers.md)
15. [Generowanie świata](../../docs/plugins/worldgen.md)
16. [Surowe pakiety i klienci z modami](../../docs/plugins/raw-packets.md)
17. [Instancje live](../../docs/plugins/live-instance.md)
18. [Asynchroniczne operacje wejścia i wyjścia](../../docs/plugins/async-io.md)
19. [Paczki zasobów](../../docs/plugins/resource-packs.md)
20. [Strony internetowe](../../docs/plugins/web-pages.md)
21. [Pakowanie wtyczki natywnej](../../docs/plugins/packaging.md)
22. [Budowanie wtyczki WASM](../../docs/plugins/wasm.md)
23. [Ponowne wczytywanie wtyczek](../../docs/plugins/reloading.md)
24. [Uprawnienia wtyczek i budżety czasu](../../docs/plugins/capabilities-and-budgets.md)
25. [Testowanie wtyczki](../../docs/plugins/testing.md)
26. [API sklepu z wtyczkami](../../docs/plugins/store-api.md)
27. [Przenoszenie moda z platformy Fabric](../../docs/plugins/porting-fabric.md)
28. [Przenoszenie moda z platformy NeoForge lub Forge](../../docs/plugins/porting-neoforge.md)
