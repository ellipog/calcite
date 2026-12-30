---
title: Spelare
description: Hitta spelare, läs namn och position, och skicka meddelanden till dem, teleportera, läk eller ändra dem.
---

# Spelare

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Spelare efter handtag: namn, platser, meddelanden, teleporteringar, spellägen och anslutningar.

## player_by_uuid

En spelare som servern har sett, inloggad eller inte, efter UUID.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 25 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID:t. |

Resultat: [`handle:player`](README.md#handles). Spelaren.

## player_by_name

En spelare som servern har sett, efter namn, utan hänsyn till skiftläge.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 26 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | Namnet. |

Resultat: [`handle:player`](README.md#handles). Spelaren.

## player_name

En spelares namn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 27 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_name(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: `str`. Namnet.

## player_uuid

En spelares UUID.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 28 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_uuid(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: [`layout:Uuid`](types.md#uuid). UUID:t.

## player_online

Om en spelare är inloggad, från början av den här ticken.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 29 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_online(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Returnerar 1 för ja och 0 för nej.

## player_send

Skickar ett systemmeddelande till en spelare, eller en rad ovanför snabbfältet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 30 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_send(uint64_t ctx, uint64_t player, const uint8_t* text_ptr, size_t text_len, uint32_t overlay);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `text` | `bytes` | Meddelandet, som en NBT-textkomponent. |
| `overlay` | `bool` | Visa det ovanför snabbfältet i stället för i chatten. |

Returnerar 0 vid framgång.

## player_location

Var en spelare är och åt vilket håll spelaren är vänd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 31 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_location(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:Location`](types.md#location). Platsen.

## player_teleport

Ber om att teleportera en spelare. Inom regionen sker det direkt; annars lämnas spelaren över vid barriären, efter att målets chunkar lästs in.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 32 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_teleport(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `to` | [`layout:Location`](types.md#location) | Vart. |

Returnerar 0 vid framgång.

## player_game_mode

En spelares spelläge.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 33 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_game_mode(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`enum:GameMode`](types.md#gamemode). Spelläget.

## player_set_game_mode

Ändrar en spelares spelläge, som `/gamemode` gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 34 | 1.0 | region, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_game_mode(uint64_t ctx, uint64_t player, uint32_t mode);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `mode` | [`enum:GameMode`](types.md#gamemode) | Det nya spelläget. |

Returnerar 0 vid framgång.

## player_kick

Kopplar från en spelare med en orsak, som `/kick` gör. Frånkopplingen ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `player_kick` som för `/kick`, och ett avbrott behåller spelaren här. Anroparen ser utfallet i sin egen hanterare för `player_kick`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 35 | 1.0 | region, net, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_kick(uint64_t ctx, uint64_t player, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `reason` | `bytes` | Orsaken, som en NBT-textkomponent. |

Returnerar 0 vid framgång.

## player_locale

Språket som en spelares klient är inställd på.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 36 | 1.0 | region, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_locale(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: `str`. Språkkoden, som `en_us`.

## player_inventory

En spelares eget inventarium, 41 platser: 0 till 8 snabbfältet, 9 till 35 resten, 36 till 39 fötter, ben, bröst och huvud, och 40 den andra handen. Ändringar tillämpas när anropet returnerar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 37 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_inventory(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`handle:inventory`](README.md#handles). Inventariet, giltigt för det här anropet.

## player_connection

En spelares anslutning, för egna payloads och råa paket.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 38 | 1.0 | region, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_connection(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: [`handle:connection`](README.md#handles). Anslutningen.

## player_transfer

Skickar en spelare till en annan server, som `/transfer` gör. Skickandet ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `player_transfer` som för `/transfer`, och ett avbrott släpper skickandet. Anroparen ser utfallet i sin egen hanterare för `player_transfer`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 39 | 1.0 | region, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_transfer(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len, uint32_t port);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `server` | `str` | Serverns värdnamn eller adress. |
| `port` | `u32` | Serverns port. |

Returnerar 0 vid framgång.

## team_create

Ställ skapandet av ett varaktigt lag i poängtavlan i kö om det saknas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 137 | 1.0 | global, region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_team_create(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `team` | `str` | Lagets namn, 1 till 16 ASCII-bokstäver, siffror, punkter, understreck eller bindestreck. |

Returnerar 0 vid framgång.

## team_remove

Ställ borttagning av ett verkligt lag och dess medlemskap i kö om det finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 138 | 1.0 | global, region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_team_remove(uint64_t ctx, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `team` | `str` | Lagets namn. |

Returnerar 0 vid framgång.

## team_format

Ställ formatering av ett verkligt lag i kö. Lag som saknas ignoreras. Lagets andra alternativ förblir oförändrade.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 139 | 1.0 | global, region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_team_format(uint64_t ctx, const uint8_t* team_ptr, size_t team_len, int32_t color, const uint8_t* prefix_ptr, size_t prefix_len, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `team` | `str` | Lagets namn. |
| `color` | `i32` | Vanilla-färg 0 till 15, eller -1 för att återställa. |
| `prefix` | `str` | Markering före varje medlems namn, upp till 256 byte. |
| `suffix` | `str` | Markering efter varje medlems namn, upp till 256 byte. |

Returnerar 0 vid framgång.

## player_set_team

Ställ en verklig ändring av medlemskap i kö, som ersätter eventuellt tidigare lag. Lag som saknas ignoreras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 140 | 1.0 | global, region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_team(uint64_t ctx, uint64_t player, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |
| `team` | `str` | Lagets namn, eller tomt för att lämna. |

Returnerar 0 vid framgång.

## player_set_prefix

Ställ ett sessionsprefix i kö för chattavsändaren, tab-listan och en separat etikett ovanför huvudet. Rör inte lag eller signerat innehåll.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 141 | 1.0 | global, region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_prefix(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |
| `prefix` | `str` | Markering på upp till 256 byte, eller tom för att rensa ditt prefix. |

Returnerar 0 vid framgång.

## player_set_op_level

Ställ en operatörsnivå som bara gäller sessionen i kö, tills den rensas, spelaren kopplar från eller pluginen laddas ur. Skriver inte till ops.json.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 142 | 1.0 | global, region, server, live | `session_op` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_op_level(uint64_t ctx, uint64_t player, int32_t level);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |
| `level` | `i32` | Gällande operatörsnivå, 0 till 4. |

Returnerar 0 vid framgång.

## player_clear_op_level

Ställ borttagning av din åsidosättning i kö, vilket återställer den nuvarande varaktiga operatörsnivån.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 143 | 1.0 | global, region, server, live | `session_op` | `core` | versionstålig |

```c
int32_t calcite_v1_player_clear_op_level(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |

Returnerar 0 vid framgång.

## player_entity

Returnerar en lokal spelares entitet för `entity_snapshot`. Att återuppstå, byta värld eller koppla från gör handtaget ogiltigt. De andra entitetsanropen tar det också, utom `entity_remove`, `entity_nbt_merge` och `entity_nbt_remove`, som returnerar `denied` för en spelare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 144 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_entity(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`handle:entity`](README.md#handles). Spelarens entitet.

## player_abilities

En spelares förmågor: om spelaren får flyga och flyger, om spelaren är osårbar, och spelarens flyg- och gånghastighet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 145 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_abilities(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:Abilities`](types.md#abilities). Förmågorna.

## player_set_abilities

Ändrar en spelares förmågor och skickar dem till spelarens klient när anropet returnerar utan fel. Läsningar återspeglar ändringar av förmågor och spelläge i anropsordning. Ett byte av läge uppdaterar flaggorna men behåller båda hastigheterna. Vid byte till kreativt läge kontrollerar servern en landning nära marken när ändringen genomförs.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 146 | 1.0 | region, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_abilities(uint64_t ctx, uint64_t player, const uint8_t* abilities_ptr, size_t abilities_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `abilities` | [`layout:Abilities`](types.md#abilities) | Bara bit 0 till 3 är giltiga. Att flyga kräver att spelaren får flyga. Båda hastigheterna måste vara ändliga och mellan 0 och 1 inklusive. |

Returnerar 0 vid framgång.

## player_heal

Läker en levande spelare i den här regionen efter ett lyckat anrop, högst upp till spelarens nuvarande maximala hälsa. Den vanliga spelarticken skickar ändrad hälsa till klienten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 164 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_heal(uint64_t ctx, uint64_t player, float amount);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `amount` | `f32` | Ändliga, icke-negativa hälsopoäng att lägga till. Återupplivar inte en död spelare. |

Returnerar 0 vid framgång.

## player_play_sound

Skickar ett ljud bara till den här spelaren i den anropande regionen, utan kontroll av avstånd på serversidan.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 166 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_play_sound(uint64_t ctx, uint64_t player, uint64_t sound, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Betraktaren. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Ljudhändelsen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var i spelarens värld. |
| `volume` | `f32` | Volym, 1 för normal. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |

Returnerar 0 vid framgång.

## player_particles

Skickar partiklar bara till den här spelaren i den anropande regionen, utan kontroll av avstånd på serversidan. Partikeltyper med alternativ returnerar `unsupported`: visa dem med `particle_show`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 167 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_particles(uint64_t ctx, uint64_t player, uint64_t particle, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, int32_t count, float speed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Betraktaren. |
| `particle` | [`handle:registry_entry`](README.md#handles) | Partikeltypen. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var i spelarens värld. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Spridningen längs varje axel. |
| `count` | `i32` | Hur många. |
| `speed` | `f32` | Deras hastighet. |

Returnerar 0 vid framgång.

## player_prefix

Läser det gällande pluginprefixet från spelarens ögonblicksbild, med tillfälliga lager före grundprefixet. Omfattar inte formatering från lag i poängtavlan och tittar inte på skrivningar i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 172 | 1.0 | global, region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_prefix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |

Resultat: `bytes`. Prefixet som en NBT-textkomponent, eller en tom textkomponent om det inte finns något prefix.

## player_set_prefix_layer

Ställer ett tillfälligt lager för den anropande pluginen i kö. Det senast tillagda lagret kommer först; att uppdatera ett lager behåller dess position. Lager kommer före grundprefixet och tas bort vid frånkoppling, urladdning av pluginen eller en lyckad omladdning av pluginen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 173 | 1.0 | global, region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_prefix_layer(uint64_t ctx, uint64_t player, const uint8_t* prefix_ptr, size_t prefix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |
| `prefix` | `str` | Markering på upp till 256 byte, eller tom för att bara rensa ditt lager. |

Returnerar 0 vid framgång.

## connection_player

Spelaren på den aktuella anslutningen i spelet, som den som skickade en egen payload. Dess handtag har anslutningens plats och generation.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | net | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_connection_player(uint64_t ctx, uint64_t connection, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktuella anslutningen. |

Resultat: [`handle:player`](README.md#handles). Spelaren.

## player_merchant

Handlaren vars handelsmeny en spelare har öppen. `not_found` när spelaren inte har någon öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 175 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_merchant(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:Merchant`](types.md#merchant). Handlaren.

## player_merchant_reset

Drar nya erbjudanden för den bybo vars handelsmeny en spelare har öppen, som vanilla drar en bybos första erbjudanden för dess yrke och nivå, och visar dem för spelaren. Tillämpas när anropet returnerar, om menyn fortfarande är öppen. `not_found` när spelaren inte har någon öppen, `bad_argument` för en vandrande handlares.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 176 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_merchant_reset(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Returnerar 0 vid framgång.

## player_give_experience

Ger en levande spelare i den här regionen erfarenhetspoäng efter ett lyckat anrop, som `/xp add <player> <points> points` gör: spelarens nivå, mätare och summa uppdateras och skickas till klienten igen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 177 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_give_experience(uint64_t ctx, uint64_t player, int32_t points);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `points` | `i32` | Erfarenhetspoäng att lägga till. Ett negativt antal tar bort poäng, ned till 0. |

Returnerar 0 vid framgång.

## player_send_title

Skickar titelns tider, och sedan underrubriken och titeln, till en spelare efter ett lyckat anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 185 | 1.1 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_send_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len, const uint8_t* subtitle_ptr, size_t subtitle_len, int32_t fade_in, int32_t stay, int32_t fade_out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `title` | `bytes` | Titeln som en NBT-textkomponent, eller tomma byte för att lämna den oförändrad. |
| `subtitle` | `bytes` | Undertiteln som en NBT-textkomponent, eller tomma byte för att lämna den oförändrad. |
| `fade_in` | `i32` | Icke-negativ intoningstid i tickar. |
| `stay` | `i32` | Icke-negativ visningstid i tickar. |
| `fade_out` | `i32` | Icke-negativ uttoningstid i tickar. |

Returnerar 0 vid framgång.

## player_clear_title

Rensar en spelares titel och underrubrik efter ett lyckat anrop.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 186 | 1.1 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_clear_title(uint64_t ctx, uint64_t player, uint32_t reset);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `reset` | `bool` | Återställ också tiderna till klientens standardvärden. |

Returnerar 0 vid framgång.

## player_food

Läser en spelares matnivå och mättnad, inklusive ändringar som det här anropet förberett.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 187 | 1.1 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_food(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:FoodStatus`](types.md#foodstatus). Matnivån och mättnaden.

## player_set_food

Sätter mat och mättnad efter ett lyckat anrop och synkar klienten. Ändrar inte utmattningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 188 | 1.1 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_food(uint64_t ctx, uint64_t player, int32_t food, float saturation);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `food` | `i32` | Matnivå från 0 till 20. |
| `saturation` | `f32` | Mättnad från 0 till matnivån. |

Returnerar 0 vid framgång.

## player_open_book

Öppnar en skriven bok för en spelare efter ett lyckat anrop utan att ändra spelarens inventarium. Klienten skickar ingen händelse för sidbyte eller stängning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 189 | 1.1 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_open_book(uint64_t ctx, uint64_t player, const uint8_t* book_ptr, size_t book_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `book` | `bytes` | En föremålsstack med en skriven bok som en namnlös NBT-compound med written_book_content. Sidorna skickas som de anges. |

Returnerar 0 vid framgång.

## player_selected_slot

Platsen i snabbfältet som spelaren har vald just nu (0 till 8, motsvarande snabbfältets platser i `player_inventory`).

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 198 | 1.1 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_selected_slot(uint64_t ctx, uint64_t player, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: `u32`. Index för den valda platsen i snabbfältet, 0 till 8.

## player_ban_create

Skapar en bannlysning av en spelare efter ett lyckat globalt kommando eller schemalagt återanrop, och kopplar från spelaren om hen är inloggad. En aktiv bannlysning eller en annan väntande ändring för spelaren returnerar conflict.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 202 | 1.1 | global, server, live | `moderation` | `core` | versionstålig |

```c
int32_t calcite_v1_player_ban_create(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, int64_t expires, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |
| `name` | `str` | Spelarens namn. |
| `expires` | `i64` | Utgång som Unix-millisekunder, eller noll för en permanent bannlysning. Den sparade tidsgränsen avrundas uppåt till en hel sekund. |
| `reason` | `str` | Orsaken till bannlysningen, eller en tom sträng för standardorsaken. |

Returnerar 0 vid framgång.

## player_ban_read

Läser den nuvarande aktiva bannlysningen av en spelare under ett globalt kommando eller schemalagt återanrop, utan väntande ändringar. Returnerar not_found om ingen bannlysning är aktiv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 203 | 1.1 | global, server, live | `moderation` | `core` | versionstålig |

```c
int32_t calcite_v1_player_ban_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |

Resultat: `bytes`. En NBT-compound med strängarna entry, name och source, created som Unix-millisekunder, valfri expires som Unix-millisekunder, och valfri reason. Poststrängen är giltig bara till nästa omstart av servern.

## player_ban_pardon

Tar bort en bannlysning av en spelare efter ett lyckat globalt kommando eller schemalagt återanrop, bara om samma post fortfarande är aktiv. Returnerar not_found om ingen bannlysning är aktiv och conflict för en annan post eller en annan väntande ändring.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 204 | 1.1 | global, server, live | `moderation` | `core` | versionstålig |

```c
int32_t calcite_v1_player_ban_pardon(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* entry_ptr, size_t entry_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |
| `entry` | `str` | Poststrängen som player_ban_read returnerade. |

Returnerar 0 vid framgång.

## player_skin

Läser den synliga texturegenskapen för en ansluten spelare från den senaste ögonblicksbilden. Köade ändringar ingår inte. Använd `kit.player_head` för en stack med ett föremål med det här utseendet, eller ett vanligt huvud om egenskapen saknas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 234 | 1.6 | global, region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_skin(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ansluten spelare. |

Resultat: `bytes`. Ett namnlöst NBT-compound med strängen `value` och valfri sträng `signature`, eller ett tomt compound för standardutseendet.

## player_set_skin

Ställer ett tillfälligt texturlager i kö för den här pluginen. Nya lager hamnar först. Uppdateringar behåller sin position. Andra klienter kan avvisa en textur eller signatur. Ändrar inte kontot och tvingar inte fram en lokal återuppståndelse. Spelarens egen klient får ändringen vid en vanlig återuppståndelse eller ett dimensionsbyte utanför åskådarläge.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 235 | 1.6 | global, region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_player_set_skin(uint64_t ctx, uint64_t player, const uint8_t* skin_ptr, size_t skin_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ansluten spelare. |
| `skin` | `bytes` | Namnlöst NBT-compound med Base64-`value` och valfri Base64-`signature`. Använd en vanlig texturegenskap med webbadresser till Minecraft-texturer. |

Returnerar 0 vid framgång.

## player_reset_skin

Tar bara bort den här pluginens texturlager. Lager går också ut vid frånkoppling, urladdning och lyckad omladdning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 236 | 1.6 | global, region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_player_reset_skin(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Ansluten spelare. |

Returnerar 0 vid framgång.

## player_experience

Läser spelarens bekräftade erfarenhet i början av det här återanropet. Väntande ändringar är uteslutna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 241 | 1.6 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_experience(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:ExperienceStatus`](types.md#experiencestatus). Nivån, framsteget och den lagrade totalsumman.

## player_advancement_done

Kontrollerar om spelaren har slutfört ett framsteg. Returnerar `bad_argument` för ett felaktigt id och `not_found` för ett okänt framsteg.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 242 | 1.6 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_advancement_done(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `id` | `str` | Framstegets id. Namnrymden är som standard `minecraft`. |

Resultat: `bool`. Sant om slutfört, falskt om det är känt men ofullständigt.

## player_teleport_cost

Ställer en teleportering i kö och drar nivåer bara när förflyttningen lyckas. Noll använder `player_teleport`. Med en positiv kostnad avbryts resan utan kostnad om målvärlden ändras, en målchunk inte är inläst eller spelaren saknar nivåer vid förflyttningen. Koordinatändringar inom den begärda världen är tillåtna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 243 | 1.6 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_teleport_cost(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t levels);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `to` | [`layout:Location`](types.md#location) | Vart. |
| `levels` | `i32` | Nivåer att dra. En negativ kostnad returnerar `bad_argument`. |

Returnerar 0 vid framgång.

## player_equipment_effects

Ersätter den här pluginens passiva bonusar för den aktuella ögonblicksbilden av player_equipment_changed. Vanliga effekter av samma sort har företräde. Den högsta förstärkaren från utrustning vinner. Bonusar upphör vid utrustningsbyte, död, frånkoppling, förlorad tilldelning eller omladdning av pluginen och sparas aldrig. Inaktuella köade ändringar kastas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 247 | 1.7 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_equipment_effects(uint64_t ctx, uint64_t player, int64_t revision, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här utrustningshändelsen. |
| `revision` | `i64` | Den positiva revisionen från den aktuella händelsen. |
| `rows` | `bytes` | NBT-compound med upp till åtta minecraft-effekt-id:n till Int-förstärkare (0 till 255). Tomt rensar. Stöder speed, haste, strength, jump_boost, resistance, fire_resistance, water_breathing, night_vision, slow_falling och dolphins_grace. |

Returnerar 0 vid framgång.

## player_mining_views

Läser upp till 32 av de senaste observationerna för en ansluten spelare i den här regionen. Ett paket i kö bekräftar inte att det togs emot, att spelaren såg något eller vad spelaren avsåg. Uppgifter som saknas förblir okända.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 253 | 1.9 | region, server, live | `mining_observer` | `core` | versionstålig |

```c
int32_t calcite_v1_player_mining_views(uint64_t ctx, uint64_t player, int64_t after, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Den anslutna spelaren i den här regionen. |
| `after` | `i64` | Läs efter det här löpnumret. Börja på noll. Negativa värden är ogiltiga. |

Resultat: `bytes`. Ett namnlöst NBT-compound med session, värld, markör, luckflagga och ordnade poster. Guiden för händelser beskriver fälten.

## mining_visibility_settings

Läser de aktiva inställningarna för malmsynlighet utan att röja världsfrön eller nycklar till lockbeten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 254 | 1.9 | global, region, server, live | `mining_observer` | `core` | versionstålig |

```c
int32_t calcite_v1_mining_visibility_settings(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Ett namnlöst NBT-compound med inställningarna.

## mining_visibility_stats

Läser samlade räknare för malmsynlighet, utan spelares identiteter eller positioner.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 255 | 1.9 | global, region, server, live | `mining_observer` | `core` | versionstålig |

```c
int32_t calcite_v1_mining_visibility_stats(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Ett namnlöst NBT-compound med räknarna.

## player_visibility_profile

Läser den aktuella synlighetsprofilen och vilka begränsningar som stöds för en spelare i den här regionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 256 | 1.9 | region, server, live | `visibility_control` | `core` | versionstålig |

```c
int32_t calcite_v1_player_visibility_profile(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelarens aktuella session. |

Resultat: `bytes`. Namnlös NBT med värld, revision, profil, återstående tickar, inställningar för strålar och lockbeten, och om strikta strålar är tillgängliga.

## player_set_visibility_profile

Ställer en tillfällig striktare profil i kö med revisionen från `player_visibility_profile`. Bara den plugin som äger profilen kan förnya eller ta bort den. Operatörens världsinställningar är fortfarande det lägsta skyddet. Läs tillbaka nästa bildruta för att bekräfta.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 257 | 1.9 | region, server, live | `visibility_control` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_visibility_profile(uint64_t ctx, uint64_t player, int64_t revision, uint32_t profile, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelarens aktuella session. |
| `revision` | `i64` | Profilens revision i den aktuella världen. Stämmer den inte returneras `conflict`. |
| `profile` | [`enum:VisibilityProfile`](types.md#visibilityprofile) | `ordinary` tar bort din egen profil. Ett värde som den här servern inte har ger `bad_argument`, och `strict_rays` utan `hide-ores-raycast` ger `unsupported`. |
| `ticks` | `i32` | Hur länge profilen gäller, från 1 till 1200 servertickar, eller noll när den tas bort. |

Returnerar 0 vid framgång.

## player_set_time

Visar en spelare en egen tid på dygnet, på standardklockan i den värld spelaren är i, efter ett lyckat anrop. Inget ändras för servern eller någon annan. Det varar tills tiden sätts igen, spelaren lämnar, servern startar om eller pluginen stoppas eller laddas om. Sätter två plugins den gäller den sista.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 265 | 1.11 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_time(uint64_t ctx, uint64_t player, int32_t mode, int32_t ticks);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `mode` | `i32` | 0 för världens tid, 1 för att hålla den vid `ticks` eller 2 för `ticks` före världens. |
| `ticks` | `i32` | Klockticks, 24 000 på ett dygn, under noll bara i läge 2. Ignoreras i läge 0. |

Returnerar 0 vid framgång.

## player_set_weather

Visar en spelare ett eget väder, i världar som har väder, efter ett lyckat anrop. Inget ändras för servern eller någon annan, och blixten slår fortfarande ned där den gör. Det varar lika länge som `player_set_time`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 266 | 1.11 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_weather(uint64_t ctx, uint64_t player, int32_t weather);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `weather` | `i32` | 0 klart, 1 regn, 2 åska eller -1 för världens. |

Returnerar 0 vid framgång.

## player_teleport_cost_points

`player_teleport_cost` med priset i erfarenhetspoäng, som är värda lika mycket på alla nivåer. Spelaren kan använda poängen upp till sin nivå och dem i mätaren, inte den lagrade summan. Poängen dras bara när förflyttningen lyckas. Noll använder `player_teleport`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 270 | 1.15 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_teleport_cost_points(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int32_t points);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `to` | [`layout:Location`](types.md#location) | Vart. |
| `points` | `i32` | Poäng att dra. En negativ kostnad returnerar `bad_argument`. |

Returnerar 0 vid framgång.

## player_give_levels

Ger en levande spelare i den här regionen hela nivåer efter ett lyckat anrop, som `/xp add <player> <levels> levels` gör. Mätaren är lika full som förut.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 271 | 1.15 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_give_levels(uint64_t ctx, uint64_t player, int32_t levels);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `levels` | `i32` | Nivåer att lägga till. Ett negativt antal tar bort nivåer. Tas fler bort än spelaren har blir det nivå 0 och en tom mätare. |

Returnerar 0 vid framgång.

## player_set_experience

Ersätter en levande spelares nivå, mätare och lagrade summa efter ett lyckat anrop och skickar dem till klienten. Det `player_experience` läste tidigare återställs exakt. Spelar inget nivåljud.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 272 | 1.15 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_experience(uint64_t ctx, uint64_t player, const uint8_t* experience_ptr, size_t experience_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `experience` | [`layout:ExperienceStatus`](types.md#experiencestatus) | Nivå från 0 till 238609311, andel från 0 och under 1, och en summa på minst 0. |

Returnerar 0 vid framgång.

## player_show_experience

Visar en spelare en annan nivå och mätare, till exempel en nedräkning, utan att ändra spelarens erfarenhet. Det ligger kvar tills den verkliga erfarenheten skickas nästa gång, som när den ändras eller spelaren återuppstår. Visa det `player_experience` läser för att återställa den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 273 | 1.15 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_experience(uint64_t ctx, uint64_t player, int32_t level, float progress);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `level` | `i32` | Nivån som visas, minst 0. Med 0 visas ingen siffra. |
| `progress` | `f32` | Hur full mätaren visas, från 0 till 1. |

Returnerar 0 vid framgång.

## player_has_played

Om en spelare har varit på den här servern förut, online eller inte: spelaren har sparade data, eller hade det vid anslutningen. `player_by_name` och `player_uuid` ger UUID:t för en spelare som är offline.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 282 | 1.20 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_has_played(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |

Returnerar 1 för ja och 0 för nej.

## player_op_level

En spelares operatörsnivå, online eller inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 296 | 1.20 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_op_level(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |

Returnerar antalet. 1 till 4, eller 0 för en spelare som inte är operatör.

## player_sound

Spelar ett ljud för en spelare, med samma namn som i `/playsound`, så ett ljud som bara finns i ett resurspaket fungerar också.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 297 | 1.20 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_sound(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `sound` | `str` | Ljudets ID, till exempel `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Reglaget det spelas under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var i spelarens värld. |
| `volume` | `f32` | Volym, 1 för normal. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |

Returnerar 0 vid framgång.

## player_move_by

Flyttar en spelare en sträcka i världen de är i, som `/tp @s ~100 ~ ~` gör. Klienten lägger till den till där den är just då och fortsätter gå och se sig omkring som förut, vilket `player_teleport` avbryter. I övrigt fungerar den som `player_teleport`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 424 | 1.24 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_move_by(uint64_t ctx, uint64_t player, const uint8_t* by_ptr, size_t by_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `by` | [`layout:Vec3`](types.md#vec3) | Hur långt längs varje axel. |

Returnerar 0 vid framgång.

## player_set_suffix

Ställer markering i kö som visas efter en spelares namn, både som avsändare i chatten och i tab-listan, efter det som ett lag lägger till namnet. I etiketten ovanför huvudet, som är en egen rad över namnet, står den efter prefixet. Lag och signerade meddelanden förblir som de är. Bara en plugins suffix visas åt gången: att sätta ett ersätter en annan plugins. Det finns kvar när pluginen laddas om och försvinner när spelaren kopplar från eller pluginen stängs av.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 429 | 1.29 | global, region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_suffix(uint64_t ctx, uint64_t player, const uint8_t* suffix_ptr, size_t suffix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |
| `suffix` | `str` | Markering på upp till 256 byte utan kontrolltecken, eller tom för att rensa ditt suffix. En annan plugins blir kvar. |

Returnerar 0 vid framgång.

## player_suffix

Läser suffixet som pluginer har gett en spelare, från spelarens ögonblicksbild. Omfattar inte det som ett lag lägger till efter namnet och tittar inte på skrivningar i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 430 | 1.29 | global, region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_suffix(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Inloggad spelare. |

Resultat: `bytes`. Suffixet som en NBT-textkomponent, eller en tom textkomponent om det inte finns något suffix.

## player_merchant_preview

Reserverar framtida erbjudanden och skickar en förhandsvisning om samma bybos meny är öppen och klienten har annonserat kanalen. Nyttolasten innehåller 0 för en tom lista, annars 1 följt av erbjudandena i vanilla-format. Erbjudandena sparas och blir tillgängliga vid nivåökning. Utan `protocol` i `plugin.toml` returneras `unsupported`. Erbjudandena dras där bybon står vid förhandsvisningen. Priserna tar inte hänsyn till rykte eller Byns hjälte. Vid återställning kan utforskarkartor från grundspelet dras om tills nivån låses upp. Då söker servern i bakgrunden från bybons nuvarande plats. Karterbjudandena visas när kartorna är klara. Om servern inte hittar något mål prövar den ett annat oanvänt erbjudande ur samma uppsättning. Bara grundspelets kartmodifierare med efterföljande kasseringsfilter skjuts upp. Andra datapaket kan fortfarande söka under samma tick. Grupper med redan skapade kartor behålls. För stora nyttolaster utelämnas utan felmeddelande. Begär en ny förhandsvisning efter återställning eller nivåökning. `not_found` utan öppen meny eller registrerad kanal. `bad_argument` för en vandrande handlare. `denied` om pluginen inte får använda kanalen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 444 | 1.54 | region, server, live | `world_write` | `raw_packets` | protokollbunden |

```c
int32_t calcite_v1_player_merchant_preview(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren med en öppen handelsmeny. |
| `channel` | `str` | Spelkanal som pluginen har registrerat. |

Returnerar 0 vid framgång.

## player_enchantment_seed

Läser fröet som ett förtrollningsbord gör en spelares erbjudanden av. Det ändras varje gång spelaren förtrollar. Väntande ändringar är uteslutna.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 447 | 1.61 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_enchantment_seed(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: `i32`. Seeden.

## player_set_enchantment_seed

Sätter fröet som ett förtrollningsbord gör en spelares erbjudanden av, efter ett lyckat anrop. Ett bord som spelaren har öppet gör om sina erbjudanden vid nästa tick. Samma föremål, frö och bokhyllor ger alltid samma erbjudanden. Fröet spelaren redan hade ändrar ingenting.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 448 | 1.61 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_enchantment_seed(uint64_t ctx, uint64_t player, int32_t seed);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `seed` | `i32` | Fröet. En spelare som sparats med 0 får ett slumpat nästa gång spelaren ansluter. |

Returnerar 0 vid framgång.

## player_post_effects

Listar spelarens eftereffekter i ordning med ändringarna i det här anropet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 457 | 1.74 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_post_effects(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |

Resultat: `bytes`. En namnlös NBT-lista med strängar som innehåller fullständiga effekt-ID:n.

## player_set_post_effects

Ersätter listan när anropet lyckas. Den första förekomsten av varje ID behålls. En tom lista tar bort alla effekter.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 458 | 1.74 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_post_effects(uint64_t ctx, uint64_t player, const uint8_t* effects_ptr, size_t effects_len, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |
| `effects` | `bytes` | En namnlös NBT-lista med högst 1 024 strängar. Indata och listan med fullständiga ID:n får vara högst 1 MiB vardera. |

Resultat: `bool`. Om listan ändrades.

## player_change_post_effect

Lägger till en saknad effekt sist eller tar bort den första träffen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 459 | 1.74 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_change_post_effect(uint64_t ctx, uint64_t player, const uint8_t* effect_ptr, size_t effect_len, uint32_t add, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |
| `effect` | `str` | Ett effekt-ID. Utan namnrymd används `minecraft`. |
| `add` | `bool` | True för att lägga till, false för att ta bort. |

Resultat: `bool`. Om listan ändrades.

## player_resend_post_effects

Skickar den aktuella listan igen när anropet lyckas, även om den är oförändrad.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 460 | 1.74 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_resend_post_effects(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |

Returnerar 0 vid framgång.

## player_chunk_sent

Kontrollerar om en chunk i spelarens värld har skickats. Läser aldrig in den. Ger `stale_handle` för en spelare som har lämnat eller som dog och inte är i någon värld, `out_of_region` för en i en annan region, `wrong_phase` medan klienten konfigureras om eller spelaren byter värld, `not_found` medan vyn hålls tillbaka vid inspelning eller uppspelning, och `unsupported` i ett anrop som inte når anslutningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 463 | 1.77 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_chunk_sent(uint64_t ctx, uint64_t player, int32_t chunk_x, int32_t chunk_z, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |
| `chunk_x` | `i32` | Chunkens X. |
| `chunk_z` | `i32` | Chunkens Z. |

Resultat: `bool`. Sant från att servern skickar chunken så länge den räknas som skickad. Bekräftar inte mottagning.

## player_sent_chunks

Kopierar de chunks som servern skickat till spelaren och fortfarande räknar som skickade. Anropet måste ha tillgång till spelaren. Ger `stale_handle` för en spelare som har lämnat eller som dog och inte är i någon värld, `out_of_region` för en i en annan region, `wrong_phase` medan klienten konfigureras om eller spelaren byter värld, `not_found` medan vyn hålls tillbaka vid inspelning eller uppspelning, och `unsupported` i ett anrop som inte når anslutningen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 464 | 1.77 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_sent_chunks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |

Resultat: `bytes`. Alla värden är little-endian: huvudets storlek som `u32` (nu 32), synavståndet som `i32`, världens handtag som `u64`, sedan mittpunktens X, mittpunktens Z och bredden som `i32` och 4 nollbyte. Efter huvudet kommer en bit per chunk, den lägsta biten i varje byte först, utfyllt till 8 byte: rader efter X och inom en rad efter Z, båda från mittpunkten minus halva bredden, avrundad nedåt. En satt bit är en skickad chunk. Bredd 0 betyder att det inte finns någon vy ännu. En senare version kan göra huvudet längre, så hoppa över så många byte som det anger. `SentChunks.read` läser detta.

## player_spin_attack

Startar spelarens snurrattack efter ett lyckat anrop, eller avslutar den. Treuddens knuff, lyft och ljud hanteras separat. Returnerar `denied` för åskådare och spelare som rider.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 474 | 1.85 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_spin_attack(uint64_t ctx, uint64_t player, int32_t ticks, float damage, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | En levande spelare i den här regionen. |
| `ticks` | `i32` | Varaktighet i tick, 1 till 1200, eller 0 för att avsluta den pågående snurren. |
| `damage` | `f32` | Ändlig, icke-negativ grundskada före återhämtning och andra justeringar. |
| `item` | `bytes` | En NBT-stack som separat vapen, eller en tom byteföljd för en obeväpnad attack. |

Returnerar 0 vid framgång.

## player_teleport_request

Begär att en spelare teleporteras när målområdets chunkar är klara. Kräver en prenumeration på `player_teleport_result`. Begäran väntar på barriären även inom en region. Ger `wrong_phase` utanför det egna anropet eller utan prenumeration och `budget_exceeded` när 8 resor väntar för den här spelaren eller 256 på servern, alla pluginer inräknade.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 479 | 1.89 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_teleport_request(uint64_t ctx, uint64_t player, const uint8_t* to_ptr, size_t to_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |
| `to` | [`layout:Location`](types.md#location) | Det absoluta målet. |

Resultat: `i64`. Ett positivt begäransnummer. Det bekräftar ännu ingen ankomst.

## player_reconfigure

Begär en ny konfiguration för en spelare i spelet. Kräver även `modded_clients`. Vid nästa tickbarriär gäller den första begäran för varje spelare. Efter registersynkroniseringen körs bara den valda uppgiften från detta plugin. Använd `config_task_finish` i uppgiftens nätverksåteranrop för att återuppta spelet eller avvisa klienten. Vid framgång har begäran köats. Returnerar `conflict` för en upptagen spelare, `unsupported` för en översatt eller gatewayansluten klient och under inspelning, `denied` för en annan plugins uppgift och `wrong_phase` för en spelare som är död eller redan konfigureras.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 484 | 1.100 | region, server, live | `player_admin` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_player_reconfigure(uint64_t ctx, uint64_t player, uint64_t task);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `task` | [`handle:config_task`](README.md#handles) | En konfigurationsuppgift registrerad av detta plugin. |

Returnerar 0 vid framgång.

## player_ally_rules

Läser den här pluginens tillfälliga alliansregler för en spelare, inklusive ändringar i anropet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 493 | 1.112 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_ally_rules(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: `bytes`. En sammansatt NBT-tagg i nätverksformat med en sammansatt tagg för varje regelnyckel, som har `team`. Senare versioner kan lägga till fält.

## player_set_ally_rule

Lägger till eller ersätter en regel för en spelare. Så länge laget finns räknas dess varelser och rustningsställ som allierade. Lagtillhörighet och PvP ändras inte. En femte nyckel totalt för alla plugins ger `budget_exceeded`. Senare versioner kan tillåta fler. Reglerna upphör när spelaren kopplar från, pluginen inaktiveras eller läses in på nytt eller servern startas om.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 494 | 1.112 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len, const uint8_t* team_ptr, size_t team_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `key` | `str` | En nyckel i den här pluginens namnrymd på högst 128 byte. |
| `team` | `str` | Lagets namn på högst 128 byte: ASCII-bokstäver, siffror, punkter, understreck, bindestreck eller plustecken, som i `/team add`. |

Returnerar 0 vid framgång.

## player_remove_ally_rule

Tar bort en av pluginens regler för spelaren. En nyckel som saknas har ingen effekt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 495 | 1.112 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_remove_ally_rule(uint64_t ctx, uint64_t player, const uint8_t* key_ptr, size_t key_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `key` | `str` | En nyckel i den här pluginens namnrymd på högst 128 byte. |

Returnerar 0 vid framgång.

## player_change_server

Skickar en spelare till en annan server i nätverket på anslutningen spelaren redan har. Flytten ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `player_change_server`, och ett avbrott släpper flytten. Spelaren spelar vidare här tills den andra servern har plats. Har den inte det stannar spelaren och får veta varför i chatten. Returnerar `not_found` för en server som inte ingår i nätverket, `bad_argument` för den här servern och `denied` i en hanterare för `player_transfer` eller `player_change_server`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 511 | 1.136 | region, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_change_server(uint64_t ctx, uint64_t player, const uint8_t* server_ptr, size_t server_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `server` | `str` | Serverns ID i `network.toml`. |

Returnerar 0 vid framgång.

## player_menu_view

Läser den aktuella menyn i ett region- eller serveranrop med åtkomst till inventariet. Ger `wrong_phase` under en varelses tur, när ett klick eller recept tillfälligt tar menyn i anspråk, när nödvändiga entiteter är otillgängliga eller när en tjänst, en leverantör eller `mob_ai` läser en spårad vy. Ger `denied` för en vy utan spårning eller en annan insticksmoduls vy, `conflict` för en ogiltig behållare eller en som har fått en `LootTable`, `unsupported` för en vy från en liveinstans och `budget_exceeded` över 1 MiB.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 526 | 1.147 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_menu_view(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |

Resultat: `bytes`. En namnlös NBT-tagg av typen compound. Den valfria stapeln `carried` följer med `viewer` (Long), `serial` (Long), `window` (Int), `state` (Int), `menu` (String), `size` (Int). Fältet `contents` använder decimalindex och utelämnar tomma platser. Extra fält beror på menyn. Läs den med `MenuView.read`. Extra fält bildar en av dessa grupper (`view` + `revision` (Long), `furnace` (IntArray), `brewing` (IntArray), `selected` (Int) + `choices` (List<String>), `hint` + `active` (Int) + `offers` (List<Compound>)). `menu` är ett meny-ID, `mount` för ett riddjur eller `inventory` för spelarens eget tillverkningsrutnät. En tillverkare har här nio inmatningsplatser utan resultatplats. Senare versioner kan lägga till fält.

## player_sound_with

Som `player_sound` med valfria inställningar. Paketet innehåller den fasta räckvidden. Servern skickar det till spelaren oavsett avstånd.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 532 | 1.151 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_sound_with(uint64_t ctx, uint64_t player, const uint8_t* sound_ptr, size_t sound_len, uint32_t category, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, const uint8_t* options_ptr, size_t options_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `sound` | `str` | Ljudets ID, till exempel `minecraft:entity.enderman.teleport`. |
| `category` | [`enum:SoundCategory`](types.md#soundcategory) | Reglaget det spelas under. |
| `at` | [`layout:Vec3`](types.md#vec3) | Var i spelarens värld. |
| `volume` | `f32` | Volym, 1 för normal. |
| `pitch` | `f32` | Tonhöjd, 1 för normal. |
| `options` | [`layout:SoundOptions`](types.md#soundoptions) | Valfria inställningar för ljudvariant, kodning och räckvidd. Sätt oanvända fält till noll. |

Returnerar 0 vid framgång.

## player_sky

Läs den tid och det väder som angetts för en spelare, inklusive väntande ändringar från anropet. Spelarens egen tid påverkar bara standardklockan. En spelare i en annan region ger `out_of_region`. Senare versioner kan lägga till fler värden för `mode` och `weather`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 536 | 1.153 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_sky(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren i den här regionen. |

Resultat: `bytes`. En NBT-sammansättning med `mode` och `ticks` från `player_set_time`, `weather` från `player_set_weather` (heltal) och `has_weather` (byte). Om det finns en standardklocka innehåller `clock` fälten `name`, `ticks`, `fraction` och `rate` som servern skulle skicka dem.

## player_profile_by_name

Köar en profilsökning med kontonamnet. Prenumerera först på `player_profile_result`. Uppslag kan inte köas av leverantörer, tjänstehanterare, kod för kommandoförslag eller liveinstanser, vid `server_stopping` eller när pluginen laddas ur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 557 | 1.160 | global, server, live | `net_http` | `core` | versionstålig |

```c
int32_t calcite_v1_player_profile_by_name(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `name` | `str` | En till sexton ASCII-bokstäver, siffror eller understreck. Ett namnuppslag kan läsa en giltig koppling till ett UUID. Det skapar inga offlineidentiteter och ändrar varken sparade användare eller deras ordning efter senaste användning. |
| `cache_only` | `bool` | Kontrollera bara cachen. Skicka ingen nätverksbegäran. |

Resultat: `i64`. Det positiva nummer som uppslaget gav tillbaka.

## player_profile_by_uuid

Köar en profilsökning med UUID. Prenumerera först på `player_profile_result`. Uppslag kan inte köas av leverantörer, tjänstehanterare, kod för kommandoförslag eller liveinstanser, vid `server_stopping` eller när pluginen laddas ur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 558 | 1.160 | global, server, live | `net_http` | `core` | versionstålig |

```c
int32_t calcite_v1_player_profile_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint32_t cache_only, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Kontots UUID. |
| `cache_only` | `bool` | Kontrollera bara cachen. Skicka ingen nätverksbegäran. |

Resultat: `i64`. Det positiva nummer som uppslaget gav tillbaka.

## player_advancement

Läser hur långt spelaren har kommit i ett framsteg just nu. I ett liveanrop ingår det som anropet självt nyss har gett eller tagit tillbaka. Returnerar `bad_argument` för ett felaktigt id, `not_found` för ett okänt framsteg, `budget_exceeded` över 1 MiB och `unsupported` i ett anrop som inte når spelarens anslutning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 588 | 1.171 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_advancement(uint64_t ctx, uint64_t player, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `id` | `str` | Framstegets id. Namnrymden är som standard `minecraft`. |

Resultat: `bytes`. En sammansatt NBT-tagg utan namn med strängen `id`, byteflaggan `done` och listan `criteria`. Varje kriterium är en sammansatt tagg med strängen `name` och, om spelaren har det, long-värdet `obtained` i millisekunder sedan 1970 UTC. Spelet sparar hela sekunder, så millisekunderna är borta när läget har laddats på nytt. Senare versioner kan lägga till fält.

## player_counters

Läser det som servern räknar för en spelare: attackstyrka, inaktiv tid, upplockning av erfarenhet, utmattning från hunger och varningar från sculkskrikare. Ändringar syns när händelsen eller steget de gjordes i är över.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 631 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_counters(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:PlayerCounters`](types.md#playercounters). Räknarna nu.

## player_counters_edit

Ändrar valda räknare för en spelare efter ett lyckat anrop, alla eller inga, så snart händelsen eller steget är över. Inget skickas till klienten, vars attackmätare räknar själv.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 632 | 1.177 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_counters_edit(uint64_t ctx, uint64_t player, const uint8_t* edit_ptr, size_t edit_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `edit` | [`layout:PlayerCountersEdit`](types.md#playercountersedit) | Ändringarna. |

Returnerar 0 vid framgång.

## player_set_last_death

Sätter platsen där en spelare senast dog, eller glömmer den, efter ett lyckat anrop. Klienten får veta det nästa gång spelaren ansluter, återuppstår eller byter värld, och därefter pekar en tillbakahittande kompass dit.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 633 | 1.177 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_last_death(uint64_t ctx, uint64_t player, uint64_t world, const uint8_t* pos_ptr, size_t pos_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `world` | [`handle:world`](README.md#handles) | Världen, som måste vara laddad nu, eller 0 för att glömma platsen. Kan vara nollhandtaget. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blocket, med Y från -2048 till 2047. Bara nollor för att glömma platsen. |

Returnerar 0 vid framgång.

## player_food_rates

Läser hur ofta mat läker en spelare och hunger skadar spelaren, inklusive det som det här anropet och tidigare hanterare har satt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 634 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_food_rates(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: [`layout:FoodRates`](types.md#foodrates). Värdena nu.

## player_set_food_rates

Sätter hur ofta mat läker en spelare och hunger skadar spelaren efter ett lyckat anrop, alla tre värdena samtidigt och inte för någon annan. Läsningar ger dem direkt, och de börjar gälla så snart händelsen eller steget är över. De finns kvar tills spelaren dör eller lämnar, eller till en hot restart, och sparas inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 635 | 1.177 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_food_rates(uint64_t ctx, uint64_t player, const uint8_t* rates_ptr, size_t rates_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `rates` | [`layout:FoodRates`](types.md#foodrates) | Värdena. |

Returnerar 0 vid framgång.

## player_set_view

Anger vad en spelares klient får veta om en annan spelare eller en entitet, efter ett lyckat anrop. Bara klienten ändras. Alla andra ser fortfarande målet, och det rör sig, kolliderar, slår och blir slaget som förut. Varje plugin har sin egen vy av ett mål och spelaren får den som visar minst. Målet visas därför igen när ingen plugin håller tillbaka det. Medan det är dolt kommer inget som en plugin visar för det fram, och klienten kan inte göra något med det via dess ID. En vy varar tills pluginen anger en annan, stoppas eller laddas om, tills någon av spelarna lämnar, eller tills entiteten är borta eller har laddats ur. Att ange en vy av spelaren själv ger `bad_argument`. Det gör även `unlisted` för en entitet. En entitet måste vara i den här regionen, medan en annan spelare kan vara var som helst. En plugin kan hålla tillbaka upp till 1024 mål från en spelare, och ett till ger `budget_exceeded`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 645 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t view);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren vars klient det är, i den här regionen. |
| `target` | `u64` | Handtaget för en spelare eller en entitet. |
| `view` | [`enum:PlayerView`](types.md#playerview) | `shown` avslutar den här pluginens vy. Ett värde som den här servern inte har ger `bad_argument`. |

Returnerar 0 vid framgång.

## player_view

Läser vad pluginerna gör ett mål till för en spelare, med det som det här anropet har angett. Anropet säger inte om målet är tillräckligt nära för att synas. En spelare som inte står i tab-listan på grund av ett `tab_list`-objekt räknas som `unlisted`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 646 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_view(uint64_t ctx, uint64_t player, uint64_t target, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren vars klient det är, i den här regionen. |
| `target` | `u64` | Handtaget för en spelare eller en entitet, som för `player_set_view`. |

Resultat: `u32`. Det `PlayerView` som spelaren får i bit 0 till 7 och den här pluginens eget i bit 8 till 15. Bortse från övriga bitar.

## player_set_list_order

Anger var en spelare står i allas tab-lista, efter ett lyckat anrop. Högre tal kommer först och alla börjar på 0. Det varar tills det anges igen, spelaren lämnar, eller pluginen stoppas eller laddas om. Anger två plugins det gäller det sista.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 647 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_list_order(uint64_t ctx, uint64_t player, int32_t order);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `order` | `i32` | Ordningen, minst 0. 0 avslutar också den här pluginens ordning. |

Returnerar 0 vid framgång.

## player_list_order

Läser en spelares ordning i tab-listan, med det som det här anropet har angett.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 648 | 1.177 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_list_order(uint64_t ctx, uint64_t player, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Resultat: `i32`. Ordningen, 0 om ingen plugin har angett en annan.

## player_show_blocks

Visar en spelare andra block i stället för de verkliga, en gång. Inget ändras för servern eller någon annan. Varje block ligger kvar tills spelarens klient får det skickat nästa gång, som när det ändras, spelaren använder det, dess chunk skickas igen eller spelaren står på det utan att något egentligen finns där. Att ta sönder ett där inget egentligen finns tar bara bort det en kort stund. Ett falskt blockobjekt på samma plats ligger kvar överst. Utelämnar block över eller under världen och i chunkar som klienten inte har. Ger `bad_argument` för fler än 4096 block, byte som inte är hela rader, ett tillstånd som inte finns eller en position utanför det tillåtna koordinatområdet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 649 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_blocks(uint64_t ctx, uint64_t player, const uint8_t* blocks_ptr, size_t blocks_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `blocks` | `bytes` | En rad på 16 byte för varje block, i little-endian: X, Y och Z som `i32`, sedan blocktillståndet som en `u32`, eller 0xFFFFFFFF för det spelaren skulle se där utan det här anropet. Av två rader för samma plats gäller den senare. |

Returnerar 0 vid framgång.

## player_show_block_entity

Visar en spelare andra data i en blockentitet, en gång, som texten på en skylt. En klient ignorerar dem om de inte passar blocket den har där, så visa blocket först. Bara de fält som klienter normalt får skickas. Datan ligger kvar tills klienten får andra data eller ett annat block där, eller spelaren tar sönder det. Den utelämnas där ett block från `player_show_blocks` skulle utelämnas, och där ett falskt blockobjekt finns. Ger `bad_argument` för en typ som klienter inte får något av, som en kista, eller en position utanför det tillåtna koordinatområdet, och `bad_layout` för byte som inte är en enda NBT-tagg.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_block_entity(uint64_t ctx, uint64_t player, const uint8_t* pos_ptr, size_t pos_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Var blocket är, i spelarens värld. |
| `nbt` | `bytes` | Datan som en NBT-compound, som `block_entity_nbt_read` ger den. Dess `id` är typen. |

Returnerar 0 vid framgång.

## player_show_destroy_progress

Visar en spelare sprickor i ett block, en gång, som om något höll på att ta sönder det. En klient tar bort dem efter 20 sekunder om den inte får dem igen, och visar dem i ett block åt gången för varje entitet som tar sönder och varje tal. Gör inget över eller under världen eller i en chunk som klienten inte har. Ger `bad_argument` för ett framskridande utanför -1 till 9 eller en position utanför det tillåtna koordinatområdet.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 651 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_destroy_progress(uint64_t ctx, uint64_t player, uint64_t breaker, int32_t number, const uint8_t* pos_ptr, size_t pos_len, int32_t progress);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `breaker` | [`handle:entity`](README.md#handles) | Vem som ser ut att ta sönder det, i den här regionen, eller null för att gå efter `number`. Kan vara nollhandtaget. |
| `number` | `i32` | Vems sprickorna är när det inte anges vem som tar sönder blocket: ett eget tal från pluginen under 0, eller en entitets nätverks-id. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Var blocket är, i spelarens värld. |
| `progress` | `i32` | 0 till 9, eller -1 för att ta bort dem. |

Returnerar 0 vid framgång.

## player_show_equipment

Visar en spelare annan utrustning på en levande entitet, en gång. Entiteten behåller det den har. En plats visas så tills det som verkligen finns där ändras eller spelarens klient tappar entiteten ur sikte. Gör inget om klienten inte har entiteten. Ger `bad_argument` för en entitet som inte är levande, en okänd plats eller en stack som inte går att läsa, `bad_layout` för byte som inte är en enda NBT-tagg, `stale_handle` för en mottagare som har lämnat eller är död, och `out_of_region` om entiteten eller mottagaren är utanför regionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_equipment(uint64_t ctx, uint64_t player, uint64_t entity, const uint8_t* equipment_ptr, size_t equipment_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottagaren, i den här regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Vems utrustning det är, i den här regionen. Det kan vara mottagaren själv. |
| `equipment` | `bytes` | En compound med stackar som `item_make` ger dem, efter plats: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` och `saddle`. En tom compound visar platsen som tom, och en utelämnad plats förblir som den är. Helt utan platser visas det entiteten verkligen har igen. |

Returnerar 0 vid framgång.

## player_show_effect

Visar en spelare en effekt på en levande entitet, en gång, utan att ge entiteten den. En klient tar inte bort en effekt när dess tid är slut, så visa den som borta när du är klar. Gör inget om klienten inte har entiteten. Ger `bad_argument` för en entitet som inte är levande eller ett tal utanför sitt intervall, `bad_handle` för något som inte är en effekt, `stale_handle` för en mottagare som har lämnat eller är död, och `out_of_region` om entiteten eller mottagaren är utanför regionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 653 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_effect(uint64_t ctx, uint64_t player, uint64_t entity, uint64_t effect, int32_t duration, int32_t amplifier, uint32_t flags);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottagaren, i den här regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Vem som ser ut att ha den, i den här regionen. Det kan vara mottagaren själv. |
| `effect` | [`handle:registry_entry`](README.md#handles) | Effekten. |
| `duration` | `i32` | Tickar, minst 1, -1 för oändligt eller 0 för att visa den som borta. |
| `amplifier` | `i32` | Nivån minus ett, från 0 till 255. |
| `flags` | `u32` | Bitar: 1 omgivande, 2 visa partiklar, 4 visa ikon. Inga andra bitar. |

Returnerar 0 vid framgång.

## player_show_entity_event

Spelar upp en entitets händelse för en spelare, en gång, som 35 för en totem som används. Inget händer på servern. Gör inget om klienten inte har entiteten. Ger `bad_argument` för ett tal över 127, för 21 på något annat än en väktare och för 63 på något annat än en sniffare, eftersom klienten då tappar anslutningen, `stale_handle` för en mottagare som har lämnat eller är död, och `out_of_region` om entiteten eller mottagaren är utanför regionen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 654 | 1.177 | region, server, live | `virtual` | `core` | versionstålig |

```c
int32_t calcite_v1_player_show_entity_event(uint64_t ctx, uint64_t player, uint64_t entity, uint32_t event);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Mottagaren, i den här regionen. |
| `entity` | [`handle:entity`](README.md#handles) | Vems händelse det är, i den här regionen. Det kan vara mottagaren själv. |
| `event` | `u32` | Händelsens nummer, 0 till 127. |

Returnerar 0 vid framgång.
