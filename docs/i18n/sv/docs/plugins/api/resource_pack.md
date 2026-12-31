---
title: Resurspaket
description: Publicera resurspaket från en plugin och få adressen som en spelare laddar ner vart och ett från.
---

# Resurspaket

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Paket som en plugin publicerar medan servern kör, och adressen en spelare hämtar vart och ett från.

## resource_pack_publish

Publicerar ett resurspaket som spelare kan hämta, utanför ticken. Calcite läser eller zippar det, kontrollerar att det är en zip med en `pack.mcmeta` i roten, beräknar dess hash och behåller en egen kopia, så senare ändringar i pluginens filer ändrar inte det som serveras. Paketet är uppe när återanropet körs, och förblir uppe tills det dras tillbaka, ersätts eller pluginen laddas ur. En direkt omladdning och en varm omstart behåller det. Publicera det igen efter en vanlig start. Publiceras samma namn igen ersätts paketet när det nya är klart, och det gamla ligger kvar om det misslyckas. Ingen spelare erbjuds paketet: ge dem adressen från `resource_pack_url`. Ett paket kan vara 250 MiB, det mesta en klient hämtar, och en plugin kan ha 128 paket på sammanlagt 1 GiB. Returnerar `denied` för en sökväg utanför mappen eller när 256 åtgärder redan pågår.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | ingen | `resource_packs` | versionstålig |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Pluginens eget namn på paketet: 1 till 64 av `a` till `z`, `0` till `9`, `_`, `-` och `.`, annars `bad_argument`. |
| `source` | [`enum:PackSource`](types.md#packsource) | Vad det ska göras av. |
| `data` | `bytes` | För `file` och `folder`: sökvägen i UTF-8, relativ till `plugins/<id>/files/`. För `bundle`: sökvägen relativ till `assets/`. För `zip`: zippen. För `entries`: compounden. |
| `file_name` | `str` | Namnet en webbläsare sparar paketet under, eller tomt för `<name>.zip`. Andra tecken än ASCII-bokstäver, siffror, blanksteg och `._-()+` blir `_`. |
| `callback` | `u32` | Återanropets nummer, som pluginens `on_call` får när åtgärden är klar. `async_result` ger då en namnlös NBT-compound: `ok` och `name`, sedan `sha1` (String, gemen hex), `size` (Long) och `path` (String, `/<sha1>.zip`), eller `error`. |

Resultat: [`handle:async_op`](README.md#handles). Åtgärden. `async_cancel` stoppar den innan den är klar.

## resource_pack_withdraw

Drar tillbaka ett av pluginens publicerade paket, eller alla. Från regionens scope gäller det i slutet av ticken. En pågående hämtning blir klar. En ny begäran får 404. Spelare som har laddat paketet behåller det. Ett namn utan paket är inget fel.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | ingen | `resource_packs` | versionstålig |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Paketets namn, eller tomt för alla pluginens paket. |

Returnerar 0 vid framgång.

## resource_pack_list

Listar pluginens publicerade paket efter namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | ingen | `resource_packs` | versionstålig |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En namnlös NBT-lista med compounder: strängarna `name`, `sha1` (gemen hex) och `file_name`, och `size` (Long).

## resource_pack_url

Adressen en spelare hämtar ett av pluginens paket från. Den är `plugin-resource-pack-url` följt av `<sha1>.zip` när operatören har angett den. Annars är den `http://<host>:<port>/<sha1>.zip`, med värden och porten som spelarens klient anslöt till, och spelporten svarar på den. Returnerar `not_found` för ett namn utan paket. Utan inställningen returneras `denied` när adressen inte kan vetas: bakom Velocity-vidarebefordran, eller när klienten skickade en värd som inte är ett vanligt namn eller en IP-adress.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | ingen | `resource_packs` | versionstålig |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Spelarens anslutning, eller handtaget för den aktuella. |
| `name` | `str` | Paketets namn. |

Resultat: `str`. Adressen.
