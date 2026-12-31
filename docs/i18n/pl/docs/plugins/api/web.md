---
title: Strony internetowe
description: Udostępnianie stron internetowych na porcie serwera i ustalanie adresu, pod którym znajdzie je przeglądarka gracza.
---

# Strony internetowe

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Ścieżki na porcie serwera, z których żądania trafiają do programu na tym komputerze, oraz adres, pod którym znajdzie je przeglądarka gracza.

## web_route

Od tej chwili żądania WWW pod ścieżką `path` trafiają do programu pod adresem `address`, poza tickiem. Jeśli do żądania pasuje kilka ścieżek, wygrywa najdłuższa. Trasa należy do tej wtyczki, dopóki wtyczka z niej nie zrezygnuje, nie zostanie wyłączona lub usunięta z pamięci. Po przeładowaniu na żywo nowa wersja ustawia własne trasy, podobnie jak przy każdym uruchomieniu. Calcite usuwa to, co klient podaje o swoim pochodzeniu, i dodaje własne nagłówki `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` i `Forwarded`, dzięki czemu program odróżni żądania z zewnątrz od żądań wtyczki. Dopóki pod `address` nic nie odpowiada, odwiedzający otrzymują kod 503. Ponowne ustawienie tej samej ścieżki zmienia jej adres. Zwraca `conflict`, jeśli ścieżkę zajmuje inna wtyczka, `bad_argument` dla niedozwolonej ścieżki lub niedozwolonego adresu oraz `budget_exceeded` po przekroczeniu 32 tras.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | odporne na zmiany wersji |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `path` | `str` | Zaczyna się i kończy znakiem `/`, np. `/` lub `/map/`. Najwyżej 256 bajtów, bez `%`, `?`, `#`, `//` oraz bez części `.` i `..`. |
| `address` | `str` | `127.0.0.1:<port>` lub `[::1]:<port>`. Pusta wartość oznacza rezygnację ze ścieżki. |

W razie powodzenia zwraca 0.

## web_url

Adres, pod którym przeglądarka gracza znajdzie jedną ze stron tej wtyczki. Jeśli operator ustawił `plugin-web-url`, adres składa się z tej wartości i `path`. W przeciwnym razie ma postać `http://<host>:<port><path>`, z hostem, z którym połączył się klient gracza, i portem, na którym są strony. Zwraca `not_found` dla ścieżki, która nie leży pod żadną z tras tej wtyczki. Bez tego ustawienia zwraca `denied`, gdy nie da się ustalić adresu: przy przekazywaniu przez Velocity, gdy klient wysłał host, który nie jest zwykłą nazwą ani adresem IP, lub gdy `plugin-web-bind` to adres dostępny tylko z tego komputera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | odporne na zmiany wersji |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie gracza lub uchwyt bieżącego połączenia. |
| `path` | `str` | Ścieżka strony. Może kończyć się zapytaniem i fragmentem, np. `/at/1/2#key=abc`. |

Wynik: `str`. Adres.
