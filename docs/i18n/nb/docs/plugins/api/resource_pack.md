---
title: Resource packs
description: Publiser resource packs fra en plugin og hent nedlastingsadressen for hver av dem.
---

# Resource packs

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Pakker en plugin publiserer mens serveren kjører, og adressen en spiller laster hver av dem ned fra.

## resource_pack_publish

Publiserer en resource pack spillere kan laste ned, utenfor ticken. Calcite leser eller zipper den, sjekker at den er en zip med en `pack.mcmeta` i roten, regner ut hashen og tar vare på sin egen kopi, så senere endringer i pluginens filer ikke endrer det som serveres. Pakken er oppe når callbacken kjører, og blir oppe til den trekkes tilbake, erstattes eller pluginen lastes ut. Den forblir tilgjengelig ved omlasting og hot restart. Publiser den på nytt etter en vanlig start. Publiseres samme navn på nytt, erstattes pakken når den nye er klar, og den gamle blir oppe hvis det går galt. Ingen spiller blir tilbudt pakken: gi dem adressen fra `resource_pack_url`. En pakke kan være 250 MiB, det meste en klient laster ned, og en plugin kan ha 128 pakker på til sammen 1 GiB. Returnerer `denied` for en sti utenfor mappen eller når 256 operasjoner allerede er i gang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | ingen | `resource_packs` | versjonsuavhengig |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Pluginens eget navn på pakken: 1 til 64 av `a` til `z`, `0` til `9`, `_`, `-` og `.`, ellers `bad_argument`. |
| `source` | [`enum:PackSource`](types.md#packsource) | Hva den skal lages av. |
| `data` | `bytes` | For `file` og `folder`: stien i UTF-8, relativ til `plugins/<id>/files/`. For `bundle`: stien relativ til `assets/`. For `zip`: zip-filen. For `entries`: compounden. |
| `file_name` | `str` | Navnet en nettleser lagrer pakken under, eller tomt for `<name>.zip`. Andre tegn enn bokstaver og sifre i ASCII, mellomrom og `._-()+` blir til `_`. |
| `callback` | `u32` | Callbacknummeret `on_call` i pluginen får når operasjonen er ferdig. `async_result` gir da en NBT-compound uten navn: `ok` og `name`, og så `sha1` (String, små heksadesimale tegn), `size` (Long) og `path` (String, `/<sha1>.zip`), eller `error`. |

Resultat: [`handle:async_op`](README.md#handles). Operasjonen. `async_cancel` stopper den før den er ferdig.

## resource_pack_withdraw

Trekker tilbake en av pluginens publiserte pakker, eller alle. Fra regionnivå skjer det på slutten av ticken. En nedlasting som er i gang, blir ferdig. En ny forespørsel får 404. Spillere som har lastet pakken, beholder den. Et navn uten pakke er ingen feil.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | ingen | `resource_packs` | versjonsuavhengig |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Navnet på pakken, eller tomt for alle pluginens pakker. |

Returnerer 0 når kallet lykkes.

## resource_pack_list

Lister pluginens publiserte pakker etter navn.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | ingen | `resource_packs` | versjonsuavhengig |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-liste uten navn med compounder: strengene `name`, `sha1` (små heksadesimale tegn) og `file_name`, og `size` (Long).

## resource_pack_url

Adressen en spiller laster ned en av pluginens pakker fra. Den er `plugin-resource-pack-url` etterfulgt av `<sha1>.zip` når driftsansvarlig har satt den. Ellers er den `http://<host>:<port>/<sha1>.zip`, med verten og porten spillerens klient koblet til, og spillporten svarer på den. Returnerer `not_found` for et navn uten pakke. Uten innstillingen returneres `denied` når adressen ikke kan vites: bak Velocity-videresending, eller når klienten sendte en vert som ikke er et vanlig navn eller en IP-adresse.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | ingen | `resource_packs` | versjonsuavhengig |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Spillerens tilkobling, eller håndtaket for den gjeldende. |
| `name` | `str` | Navnet på pakken. |

Resultat: `str`. Adressen.
