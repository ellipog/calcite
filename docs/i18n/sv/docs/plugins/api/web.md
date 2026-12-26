---
title: Webbsidor
description: Visa webbsidor på serverns egen port, och få adressen där en spelares webbläsare hittar dem.
---

# Webbsidor

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Sökvägar på serverns egen port vars förfrågningar går till ett program på den här maskinen, och adressen där en spelares webbläsare hittar dem.

## web_route

Från och med nu går webbförfrågningar under `path` till programmet på `address`, utanför ticket. Om flera sökvägar passar gäller den längsta. Rutten är den här pluginens tills den ger upp den, inaktiveras eller laddas ur. Den nya versionen efter en direkt omladdning sätter sina egna, och det måste också göras vid varje start. Calcite tar bort det en klient säger om varifrån den kommer och lägger till egna `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` och `Forwarded`, så att programmet kan skilja förfrågningar utifrån från pluginens egna. Besökare får 503 så länge inget svarar på `address`. Sätts samma sökväg igen ändras adressen. Returnerar `conflict` om en annan plugin har sökvägen, `bad_argument` för en sökväg eller adress som inte går att använda och `budget_exceeded` vid fler än 32 rutter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | versionstålig |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `path` | `str` | Börjar och slutar med `/`, som `/` eller `/map/`. Högst 256 byte, utan `%`, `?`, `#`, `//` och delar som är `.` eller `..`. |
| `address` | `str` | `127.0.0.1:<port>` eller `[::1]:<port>`. Tom ger upp sökvägen. |

Returnerar 0 vid framgång.

## web_url

Adressen där en spelares webbläsare hittar en av den här pluginens sidor. Den är `plugin-web-url` följt av `path` när operatören har angett den. Annars är den `http://<host>:<port><path>`, med värden som spelarens klient anslöt till och porten som sidorna finns på. Returnerar `not_found` för en sökväg som inte ligger under någon av pluginens rutter. Utan inställningen returneras `denied` när adressen inte kan vetas: bakom Velocity-vidarebefordran, när klienten skickade en värd som inte är ett vanligt namn eller en IP-adress, eller när `plugin-web-bind` är en adress som bara den här maskinen når.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | versionstålig |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Spelarens anslutning, eller handtaget för den aktuella. |
| `path` | `str` | Sidans sökväg, som kan sluta med en fråga och ett fragment, som `/at/1/2#key=abc`. |

Resultat: `str`. Adressen.
