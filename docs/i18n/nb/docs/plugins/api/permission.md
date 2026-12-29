---
title: Tillatelser
description: Registrer tillatelser med en standardverdi for hvert operatørnivå, og sjekk om en spiller har en av dem.
---

# Tillatelser

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Tillatelsesnoder med standardverdier etter op-nivå og kontroll av tillatelser.

## permission_register

Registrerer en tillatelsesnode med standardverdien.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, bare i innlastingsfasen | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `node` | `str` | Noden, for eksempel `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har tillatelsen som standard. |

Returnerer 0 når kallet lykkes.

## permission_check

Om en spiller har en tillatelsesnode. Spør tilgangsleverandøren hvis en plugin har reservert den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `node` | `str` | Noden. |

Returnerer 1 for ja og 0 for nei.

## permission_register_namespace

Angir en standardverdi for gyldige underordnede tillatelsesnoder, også noder som tas i bruk først etter innlasting. Eksplisitte noder har forrang, deretter det mest spesifikke registrerte navnerommet. Avgjørelsen til en tilgangsleverandør overstyrer fortsatt begge. Navnerommet fjernes når pluginen lastes ut.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, bare i innlastingsfasen | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `prefix` | `str` | Pluginens egen ID eller en punktseparert node under den, for eksempel `homes.warps` for `homes.warps.spawn`. Regelen gjelder ikke selve prefikset. Utelat avsluttende punktum og jokertegn. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har underordnede noder som standard. |

Returnerer 0 når kallet lykkes.

## permission_check_default

Om en spiller har en rettighetsnode, slik `permission_check` svarer, men med kallerens egen standard for en node ingen plugin har registrert. En plugin som lager noder mens den kjører, slik Bukkit-plugins kan, gir standarden den satte for hver av dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `node` | `str` | Noden. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har den når ingen plugin har registrert den. |

Returnerer 1 for ja og 0 for nei.

## permission_list

Lister opp tillatelsene som pluginene har registrert, også før noen har sjekket dem. Først kommer eksplisitt registrerte noder, så navnerom, begge deler sortert etter navn. Et navn som er registrert som begge deler, vises to ganger. Les alle sidene i samme callback. Funksjonen sjekker ingen spillertillatelser og spør ingen tilgangsleverandør. Mens pluginene lastes inn, har listen bare det som er registrert så langt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `in_namespaces` | `bool` | Begynn med false. For neste side angir du om den siste raden var et navnerom. |
| `after` | `str` | Begynn med en tom streng. For neste side oppgir du det siste navnet du fikk. Lesingen fortsetter etter det navnet. Et navn som ikke er tomt, må være en gyldig tillatelsesnode. |
| `limit` | `u32` | Maksimalt antall rader som skal returneres, fra 1 til 128. En ugyldig grense eller et ugyldig navn gir `bad_argument`. |

Resultat: `bytes`. To `u32`-verdier i little-endian-format angir det samlede antallet for begge typene og antall rader på denne siden. Hver rad begynner med en `u16` i little-endian-format, antall byte i resten av raden. Deretter kommer én byte for typen (0 for en node, 1 for et navnerom), én byte for den oppgitte verdien av `PermissionDefault` og to `u16`-verdier i little-endian-format som angir lengden i byte på navnet og ID-en til pluginen som registrerte det. Deretter følger de to UTF-8-strengene i samme rekkefølge. Hopp over det en rad har etter dem og rader av en annen type, for senere versjoner kan legge til begge deler. En tom side markerer slutten på listen.

## player_set_permissions

Gir en spiller tillatelser eller tar dem fra spilleren, uansett hva nivået, standardverdiene og tillatelsesleverandøren sier, slik Bukkits vedlegg gjør. De oppgitte tillatelsene er alt pluginen sier om spilleren fra nå av: en tom samling tar tilbake det den sa før. Når flere plugins sier noe om samme tillatelse, bestemmer den som kalte sist. Det gjelder til spilleren går, eller pluginen deaktiveres eller lastes på nytt. Det gjelder også Minecrafts egne kommandoer, med navnene de har i Paper: med `minecraft.command.op` kan en som ikke er operatør, kjøre `/op` og gjøre seg selv til operatør. Med `require-trusted-plugins=true` krever det også `session_op` å gi Minecrafts kommandoer, men ikke å ta dem bort.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `nodes` | `bytes` | En NBT-samling med en byte for hver tillatelse, opptil 4096: 1 hvis spilleren har den, 0 hvis ikke. |

Returnerer 0 når kallet lykkes.

## permission_answers

Får serveren til å spørre pluginen om en spiller har en tillatelsesnode den ikke har sagt noe om med `player_set_permissions`, eller til å slutte med det. Spørsmålet kommer i et kall av typen `provider` med tomt mål. Inndataene er operasjonen, 0, som `u32`, spillerens håndtak som `u64` og noden, og resultatet er én byte: 1 hvis spilleren har den, 0 hvis ikke og 2 for ingen mening. Bare en annen plugins sjekk i global- eller server-omfanget venter på svaret, aldri en i en region. Svaret gjelder til pluginen kaller `player_set_permissions` for spilleren eller denne funksjonen. Svarer flere plugins, blir den som kalte denne sist, spurt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `on` | `bool` | Om den skal spørres. |

Returnerer 0 når kallet lykkes.

## permission_nodes

Tillatelsesnodene pluginene har registrert, og de kommandoene deres krever, for en plugin som sier hvem som har dem. En NBT-samling: `version`, en long som endres når en node kommer til eller forsvinner, og med mindre den er `seen`, `nodes`, en samling med en byte for hver node, dens `PermissionDefault`. En node ingen plugin har registrert, har `op_level_4`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `seen` | `u64` | Versjonen pluginen allerede har, eller 0. |

Resultat: `bytes`. Nodene, en NBT-samling.

## permission_set_default

Registrerer en tillatelsesnode etter at pluginen er lastet, eller endrer standardverdien til en den har registrert. Det gjelder med en gang, også for kommandoene spillerne ser, og blir tatt tilbake hvis kallet feiler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `node` | `str` | Noden, for eksempel `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har tillatelsen som standard. |

Returnerer 0 når kallet lykkes.
