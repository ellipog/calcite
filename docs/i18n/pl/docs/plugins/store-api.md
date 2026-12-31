---
title: API sklepu z wtyczkami
description: Przeszukuj i odczytuj sklep z wtyczkami, pobieraj wtyczki i publikuj własne ze skryptu, bota, innej strony lub agenta AI.
---

# API sklepu z wtyczkami

[Sklep z wtyczkami](https://calcitemc.com/pl/plugins) ma API HTTP, które odpowiada w formacie JSON. Do odczytu nie potrzeba konta ani klucza. Do publikowania potrzebny jest klucz twórcy.

## Odczytywanie sklepu {#read-the-store}

| Żądanie | Odpowiedź |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | Najnowsze wydanie każdej wtyczki, według identyfikatora, [podzielone na strony](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | Wydania jednej wtyczki, od najnowszego |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Wtyczki pasujące do [wyszukiwania](#search) |
| `GET https://calcitemc.com/api/v1/featured` | Półki ze strony głównej sklepu z identyfikatorami wtyczek oraz trwające wydarzenie, jeśli jest |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | Profil twórcy, który ma wtyczkę w sklepie |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | Podpisane zapisy o przekazaniu wtyczki nowemu właścicielowi |
| `GET https://plugins.calcitemc.com/index.json` | Podpisana lista wszystkich wydań, z której instalują serwery |
| `GET https://plugins.calcitemc.com/keys.json` | Klucze publiczne, którymi podpisano tę listę |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | Plik wydania |

Inne strony internetowe mogą pobierać to wszystko z przeglądarki, z wyjątkiem plików wydań.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### Co zawiera wpis {#what-a-listing-has}

`listings`, `releases` i wyniki wyszukiwania to listy takich wpisów:

| Pole | Co zawiera |
|---|---|
| `id` | Identyfikator wtyczki |
| `entry.name`, `entry.summary` | Nazwa i jednowierszowe podsumowanie |
| `entry.category`, `entry.tags` | Kategoria i tagi. Mogą pojawić się nowe kategorie, więc nieznaną traktuj jak `other`. |
| `entry.approval.version` | Wersja wydania |
| `entry.approval.sha256`, `entry.approval.size` | Skrót SHA-256 pliku i jego rozmiar w bajtach |
| `entry.api_version` | Wymagana wersja API wtyczek |
| `entry.compatibility` | Wersje Minecrafta, z którymi działa |
| `entry.capabilities` | [Uprawnienia](capabilities-and-budgets.md#capabilities), o które prosi |
| `entry.targets` | Systemy, dla których jest skompilowana |
| `publisher` | Konto twórcy jako `provider` i `account_id` |
| `published` | Czas publikacji wydania w sekundach uniksowych, według wersji |
| `icon`, `gallery`, `video` | Obrazy i zwiastun, każdy z polem `url`. `icon` i `video` mają wartość null, gdy ich nie ma. |
| `description` | Treść strony w formacie Markdown. Zawiera ją tylko `/listings/<id>`, w pozostałych miejscach ma wartość null. |
| `translations` | Nazwa i podsumowanie w innych językach, według kodu języka |
| `downloads` | Łączna liczba pobrań wszystkich wydań |
| `trend` | Jak szybko rośnie liczba pobrań, tylko do sortowania |

`entry` pomija to, czego wtyczka nie ma, na przykład `tags`. Mogą pojawić się nowe pola, więc ignoruj te, których nie znasz. `as_of` obok listy to czas ostatniego podpisania `index.json` w sekundach uniksowych.

### Strony {#pages}

`/listings` zwraca 100 wtyczek naraz, a z parametrem `limit` do 1000. Gdy `next` nie ma wartości null, wyślij ją jako `after`, aby otrzymać następną stronę:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Wyszukiwanie {#search}

Wtyczka pasuje, gdy każde słowo występuje w jej nazwie, identyfikatorze, nazwie twórcy, podsumowaniu lub tagach. W przypadku portu moda liczą się też jego pierwotni autorzy. Najpierw pojawia się wtyczka, której nazwa lub identyfikator to dokładnie podany tekst, potem trafienia w nazwie, identyfikatorze lub twórcy, a na końcu wtyczki znalezione po podsumowaniu lub tagach. W każdej grupie najpierw są najczęściej pobierane. Bez `q` otrzymasz najczęściej pobierane wtyczki.

Wyszukiwanie zwraca do 50 wtyczek, a z parametrem `limit` mniej. Nie ma stron: `more` ma wartość `true`, gdy było ich więcej, więc zawęź wyszukiwanie. Tekst może mieć 200 bajtów.

### Pobieranie wydania {#download-a-release}

Wstaw `entry.approval.sha256` do adresu pliku, a po pobraniu sprawdź nim plik:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

Plik nigdy się nie zmienia, więc zachowaj go zamiast pobierać ponownie. Każde pełne pobranie jest liczone w `downloads`, ale z tego samego adresu IP tylko raz na 30 dni dla danego wydania. `HEAD` podaje rozmiar i nie jest liczone. Aby zainstalować wtyczkę na serwerze, użyj [`/plugin install`](../guide/installing-plugins.md). To polecenie sprawdza też podpisy.

### Błędy {#errors}

Błąd ma kod stanu i treść taką jak `{"error": "not_found", "message": "There's nothing at this address"}`. W kodzie sprawdzaj `error`. `message` jest dla ludzi, a jego język zależy od `Accept-Language`.

| Stan | `error` | Znaczenie |
|---|---|---|
| 400 | `bad_request` | Parametr jest nieprawidłowy |
| 401 | `signed_out` | Adres wymaga konta |
| 404 | `not_found` | Nie ma takiej wtyczki, twórcy, pliku ani adresu |
| 405 | `wrong_method` | Adres przyjmuje inną metodę, podaną w `Allow` |
| 503 | `busy`, `unavailable` | Spróbuj ponownie później. Jeśli odpowiedź ma `Retry-After`, odczekaj tyle sekund. |

Wpisy i wyniki wyszukiwania nie są za ciebie buforowane, więc przechowuj odpowiedź co najmniej minutę zamiast pytać przy każdym odwiedzającym.

## Publikowanie {#publish}

Administrator sprawdza każde wydanie, zanim trafi ono do sklepu, tak samo jak w Creator Studio. Wydania zweryfikowanych twórców są publikowane od razu.

### Klucz twórcy {#get-a-creator-key}

Zaloguj się do [Creator Studio](https://calcitemc.com/pl/plugins/studio/publishing), otwórz **Publikowanie i MCP** i wybierz **Nowy klucz**. Klucz jest pokazywany tylko raz. Każdy, kto go ma, może publikować w twoim imieniu, więc zachowaj go w tajemnicy, a jeśli wycieknie, unieważnij go na tej samej stronie. Możesz mieć dziesięć kluczy.

### Podłączanie agenta AI {#connect-an-ai-agent}

Sklep jest serwerem MCP pod adresem `https://calcitemc.com/mcp`, przez HTTP. Dodaj go do swojego agenta z kluczem jako tokenem Bearer. Wiele agentów używa takiej postaci:

```json
{
  "mcpServers": {
    "calcite-store": {
      "type": "http",
      "url": "https://calcitemc.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_CREATOR_KEY" }
    }
  }
}
```

| Narzędzia | Co robią |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Twoje wersje robocze: nazwa, podsumowanie, opis, tagi, odnośniki i tłumaczenia |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Wysyłanie wydania do weryfikacji oraz odczyt jego stanu i uwag |
| `take_out_of_store` | Trwałe usunięcie ze sklepu opublikowanego wydania lub całej wtyczki |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | Ikona, galeria i zwiastun |
| `list_events` | Co wydarzyło się z twoimi wtyczkami od podanego numeru |

Szczegóły każdego z nich opisuje [Publikowanie przez MCP](packaging.md#publish-through-mcp).

### Wywoływanie ze skryptu {#call-it-from-a-script}

Każde wywołanie to jedno `POST` z żądaniem JSON-RPC i nie wymaga sesji:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

Wynik jest w `result.structuredContent.data`. Gdy narzędzie odmówi, stan to nadal 200, `result.isError` ma wartość `true`, a `result.content[0].text` podaje powód.

### Publikowanie z GitHub Actions {#publish-from-github-actions}

Najpierw utwórz projekt w Creator Studio i zapisz klucz jako sekret repozytorium o nazwie `CALCITE_CREATOR_KEY`. Ten przepływ wysyła `package.calcite` do weryfikacji, gdy wypchniesz tag:

```yaml
name: Publish
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  publish:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      # Build your plugin and pack it as package.calcite here.
      - name: Send it to the store
        env:
          KEY: ${{ secrets.CALCITE_CREATOR_KEY }}
          PROJECT: hello
          TAG: ${{ github.ref_name }}
        run: |
          set -euo pipefail
          call() {
            curl -fsS https://calcitemc.com/mcp -H @<(printf 'Authorization: Bearer %s\n' "$KEY") \
              -H 'Content-Type: application/json' --data-binary @request.json > answer.json
            jq -e '.result and (.result.isError | not)' answer.json > /dev/null || { cat answer.json; exit 1; }
          }
          jq -n --arg project "$PROJECT" '{jsonrpc: "2.0", id: 1, method: "tools/call",
            params: {name: "get_project", arguments: {project: $project}}}' > request.json
          call
          revision=$(jq '.result.structuredContent.data.revision' answer.json)
          base64 -w0 package.calcite > bundle.txt
          jq -n --arg project "$PROJECT" --argjson revision "$revision" --arg tag "$TAG" --rawfile bundle bundle.txt \
            '{jsonrpc: "2.0", id: 2, method: "tools/call", params: {name: "upload_release",
            arguments: {project: $project, revision: $revision, tag: $tag, bundle: $bundle}}}' > request.json
          call
          jq '.result.structuredContent.data' answer.json
```

[Pakowanie wtyczki natywnej](packaging.md) pokazuje, jak przygotować `package.calcite`. Wersja pochodzi z zawartego w nim pliku `plugin.toml`, a nie z tagu.

### Limity {#limits}

| Co | Limit |
|---|---|
| Wydanie wysłane przez MCP | 50 MiB. Większe wyślij w Creator Studio. |
| Wydania | 10 na godzinę i 40 dziennie na konto |
| Obrazy i zwiastuny | 20 na godzinę i 60 dziennie na konto |
| Wersje robocze | 100 na konto |
