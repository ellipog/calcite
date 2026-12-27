---
title: Webseiten
description: Webseiten über den Port des Servers anbieten und die Adresse ermitteln, unter der der Browser eines Spielers sie findet.
---

# Webseiten

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Pfade auf dem Port des Servers, deren Anfragen an ein Programm auf diesem Rechner gehen, und die Adresse, unter der der Browser eines Spielers sie findet.

## web_route

Von nun an gehen Webanfragen unter `path` an das Programm unter `address`, außerhalb des Ticks. Passen mehrere Pfade zu einer Anfrage, gilt der längste. Die Route gehört diesem Plugin, bis es sie aufgibt, deaktiviert oder entladen wird. Nach einem Neuladen im laufenden Betrieb legt die neue Version ihre eigenen Routen fest, ebenso bei jedem Start. Calcite entfernt die Angaben eines Clients zu seiner Herkunft und ergänzt eigene Header `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` und `Forwarded`. So kann das Programm Anfragen von außen von denen des Plugins unterscheiden. Solange unter `address` nichts antwortet, erhalten Besucher einen 503. Legst du denselben Pfad erneut fest, ändert sich seine Adresse. Liefert `conflict`, wenn ein anderes Plugin den Pfad hat, `bad_argument` für einen unzulässigen Pfad oder eine unzulässige Adresse und `budget_exceeded` bei mehr als 32 Routen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | versionsunabhängig |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `path` | `str` | Beginnt und endet mit `/`, etwa `/` oder `/map/`. Höchstens 256 Bytes, ohne `%`, `?`, `#`, `//` und ohne die Pfadteile `.` oder `..`. |
| `address` | `str` | `127.0.0.1:<port>` oder `[::1]:<port>`. Ein leerer Wert gibt den Pfad auf. |

Gibt bei Erfolg 0 zurück.

## web_url

Die Adresse, unter der der Browser eines Spielers eine Seite dieses Plugins findet. Hat der Betreiber `plugin-web-url` gesetzt, besteht sie aus diesem Wert und `path`. Andernfalls lautet sie `http://<host>:<port><path>` mit dem Host, zu dem sich der Client des Spielers verbunden hat, und dem Port der Seiten. Liefert `not_found` für einen Pfad, der unter keiner Route dieses Plugins liegt. Ohne die Einstellung liefert der Aufruf `denied`, wenn sich die Adresse nicht ermitteln lässt: hinter der Velocity-Weiterleitung, wenn der Client einen Host gesendet hat, der weder ein einfacher Name noch eine IP-Adresse ist, oder wenn nur dieser Rechner die Adresse in `plugin-web-bind` erreicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | versionsunabhängig |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung des Spielers oder das Handle der aktuellen Verbindung. |
| `path` | `str` | Der Pfad der Seite, auch mit Abfrage und Fragment am Ende, etwa `/at/1/2#key=abc`. |

Ergebnis: `str`. Die Adresse.
