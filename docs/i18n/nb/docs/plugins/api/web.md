---
title: Nettsider
description: Vis nettsider på serverens egen port, og få adressen nettleseren til en spiller finner dem på.
---

# Nettsider

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Stier på serverens egen port der forespørslene går til et program på denne maskinen, og adressen nettleseren til en spiller finner dem på.

## web_route

Fra nå av går nettforespørsler under `path` til programmet på `address`, utenfor ticken. Passer flere stier, gjelder den lengste. Ruten tilhører denne pluginen til den gir den opp, blir deaktivert eller lastes ut. Den nye versjonen etter en direkte omlasting setter sine egne, og det må også gjøres ved hver oppstart. Calcite fjerner det en klient sier om hvor den kommer fra, og legger til sine egne `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` og `Forwarded`, så programmet kan skille forespørsler utenfra fra pluginens egne. Besøkende får 503 så lenge ingenting svarer på `address`. Settes samme sti på nytt, endres adressen. Returnerer `conflict` hvis en annen plugin har stien, `bad_argument` for en sti eller adresse som ikke kan brukes, og `budget_exceeded` ved mer enn 32 ruter.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | versjonsuavhengig |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `path` | `str` | Begynner og slutter med `/`, som `/` eller `/map/`. Høyst 256 byte, uten `%`, `?`, `#`, `//` og deler som er `.` eller `..`. |
| `address` | `str` | `127.0.0.1:<port>` eller `[::1]:<port>`. Tom gir opp stien. |

Returnerer 0 når kallet lykkes.

## web_url

Adressen der nettleseren til en spiller finner en av sidene til denne pluginen. Den er `plugin-web-url` etterfulgt av `path` når driftsansvarlig har satt den. Ellers er den `http://<host>:<port><path>`, med verten spillerens klient koblet til og porten sidene er på. Returnerer `not_found` for en sti som ikke er under noen av pluginens ruter. Uten innstillingen returneres `denied` når adressen ikke kan vites: bak Velocity-videresending, når klienten sendte en vert som ikke er et vanlig navn eller en IP-adresse, eller når `plugin-web-bind` er en adresse bare denne maskinen når.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | versjonsuavhengig |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Spillerens tilkobling, eller håndtaket for den gjeldende. |
| `path` | `str` | Stien til siden, som kan slutte med en spørring og et fragment, som `/at/1/2#key=abc`. |

Resultat: `str`. Adressen.
