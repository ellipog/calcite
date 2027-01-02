---
title: Hendelser
description: Alle hendelser en plugin kan håndtere, for eksempel at en spiller blir med eller en blokk knuses, med feltene og om de kan avbrytes.
---

# Hendelser

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Abonner én gang per hendelse og prioritet med `event_subscribe`. For `CallKind.event` er hendelsens ID målet for callbacken. Abonnerer pluginen på hendelsen med flere prioriteter, ligger ID-en fortsatt i de 32 laveste bitene. De 32 høyeste inneholder prioriteten pluss én. Innenfor hver prioritet kjører pluginene i rekkefølge etter avhengigheter, deretter etter ID. SDK-et kjører aktuelle håndterere i pluginens feltrekkefølge.

Håndtereren leser feltene med `invocation_input`, en NBT-compound med feltnavn som nøkler. Den endrer skrivbare felt med `event_set_field` og avbryter hendelser som tillater det med `event_cancel`. De neste håndtererne kjører likevel og kan oppheve avbrytelsen fram til `observe`, som bare har lesetilgang.

Felttypene tilsvarer NBT-tagger. Heltall, flyttall og boolske verdier bruker sine respektive tagger (en boolsk verdi er én byte), handles bruker long, `str` bruker en streng, `text` en tekstkomponent, `item` en compound for en itemstabel, `nbt` en compound, `block_pos` en tabell med tre int, `vec3` en liste med tre double og `list:` en liste. Valgfrie felt uten verdi utelates.

## status_ping

En klient pinget serveren fra serverlisten. Endrer du feltene, endres svaret.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen som sendte pinget. |
| `protocol` | `u32` | ja | Protokollversjonen klienten oppga. |
| `motd` | `text` | ja | Dagens melding. |
| `online` | `i32` | ja | Antall spillere som vises. |
| `max_players` | `i32` | ja | Maksimalt antall som vises. |
| `version_name` | `str` | ja | Versjonsnavnet som vises. |

## pre_auth

En klient har startet innloggingen. Autentiseringen har ennå ikke begynt. Avbryter du, avvises klienten med den oppgitte grunnen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `name` | `str` | nei | Navnet klienten oppga. |
| `address` | `str` | nei | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `reason` | `text` | ja | Grunnen til avvisningen hvis du avbryter. |

## configuration_start

En tilkobling gikk over i konfigurasjonstilstanden etter innlogging eller ble sendt tilbake dit.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## player_join

En spiller kom inn i verdenen. Spillere som følger med ved hot restart, får `hot_restart_adopt` i stedet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `message` | `text` | ja | Meldingen når spilleren kommer inn. Utelat feltet for å hoppe over meldingen. Valgfritt. |

## player_quit

En spiller forlot spillet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `message` | `text` | ja | Meldingen når spilleren forlater spillet. Utelat feltet for å hoppe over meldingen. Valgfritt. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | nei | Hvorfor økten ble avsluttet. Fra 1.99. |

## player_kick

En spiller er i ferd med å bli kicket. Avbryter du, får spilleren bli.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `reason` | `text` | ja | Grunnen spilleren får se. |

## player_move_block

En spiller flyttet seg inn i en annen blokk. Lyttere får bare bevegelser serveren godtar. Avbryter du, avviser serveren bevegelsen på vanlig måte. Spilleren flyttes tilbake, og farten nullstilles. Det som allerede har skjedd, blir stående som ved andre avviste bevegelser. Det gjelder blant annet ny sending av underlaget, skrittlyder, spillhendelser, hopp, nullstilling av fall og chunker lastet for å sjekke bevegelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | `block_pos` | nei | Blokken spilleren forlot. |
| `to` | `block_pos` | nei | Blokken spilleren gikk inn i. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | nei | Årsaken til bevegelsen. |

## player_teleport

En spiller skal teleporteres.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | `vec3` | nei | Hvor spilleren er. |
| `to` | `vec3` | ja | Hvor spilleren skal. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Verdenen spilleren skal til. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | nei | Hvorfor spilleren teleporteres. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | nei | De opprinnelige flaggene for relative verdier. Koordinatene i `to` er alltid absolutte. |

## player_change_world

En spiller kom til en annen verden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | [`handle:world`](README.md#handles) | nei | Verdenen spilleren forlot. |
| `to` | [`handle:world`](README.md#handles) | nei | Verdenen spilleren er i nå. |

## player_respawn

En spiller respawner.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | ja | Verdenen spilleren respawner i. |
| `at` | `vec3` | ja | Hvor spilleren respawner. |
| `reason` | `str` | nei | Opprinnelig årsak (`bed`, `anchor`, `forced`, `default`, `end`). |

## player_chat

En spiller sendte en signert chatmelding. For å bevare signaturen kan du bare avbryte eller maskere meldingen med vanillas filtermaske. Selve teksten kan aldri endres (D45).

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `message` | `str` | nei | Meldingen. |
| `filter_mask` | `nbt` | ja | Vanillas filtermaske med `type` og, ved delvis maskering, `mask` som en tabell av typen long. Valgfritt. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Handles til spillere som ikke skal få meldingen. Et tomt eller utelatt felt utelukker ingen. En ny liste erstatter tidligere unntak. Du kan også utelukke avsenderen. Duplikater, utdaterte handles og handles til annet enn spillere ignoreres. Valgfritt. |

## command_preprocess

En kommando skal kjøres fra en spiller i spillerens region eller fra konsollen ved barrieren. Å endre `command` for konsollen krever `console` og gir ellers `missing_capability`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som sendte kommandoen. Utelates for konsollen. Valgfritt. |
| `command` | `str` | ja | Kommandoen uten den `/`-en en spiller taster inn. En som er endret til å begynne med `/`, kjøres bare hvis en plugin har en kommando med det navnet, for eksempel `//set`. Ellers forkastes den. |

## player_interact_block

En spiller brukte et item på en blokk eller klikket på den med tom hånd.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden spilleren klikket på. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren brukte. |
| `item` | `item` | nei | Itemet i den hånden. Utelates hvis hånden er tom. Valgfritt. |
| `use_block` | `bool` | ja | Lar blokken spilleren klikket på, reagere, for eksempel ved å åpne en meny. Standardverdien er `true`. Hvis klikket fortsetter, kan en aktiv instans fortsatt behandle det og åpne sin egen meny. |
| `use_item` | `bool` | ja | Lar blokken bruke gjenstanden i hånden og gjenstanden virke eller bli plassert. Standardverdien er `true`. |

## player_interact_entity

En spiller brukte et item på en entitet eller klikket på den med tom hånd.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren brukte. |
| `drop_leads` | `bool` | ja | Om bånd som løsnes med dette klikket, faller som gjenstander. Standardverdien er `true`. Bruk `false` for å hindre at båndene faller uten å avbryte klikket. Fra 1.110. |

## block_break

En spiller ødela en blokk. Avbryter du, blir blokken stående. Du kan ikke avbryte hvis ødeleggelsen oppdaterer en blokk en plugin har reservert med `block_rules`. Du kan heller ikke avbryte hvis en belønning fra en advancement har utløst noe serveren ikke kan angre, som en pluginkommando eller en endring hos en annen spiller eller entitet. Da er blokken allerede borte, belønningsfunksjonen har kjørt og `event_cancel` gir `denied`. Du kan fortsatt endre `drops` og `xp`, med mindre noe av den aktuelle typen allerede har spawnet, for eksempel innholdet i en kiste eller XP fra en ovn. Da gir `event_set_field` verdien `denied` for den typen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | Blokktilstandens kjøretids-ID. |
| `drops` | `list:item` | ja | Hva blokken slipper. |
| `xp` | `i32` | ja | Hvor mye erfaring blokken gir. |
| `input_flags` | `i32` | nei | Siste bevegelsesvalg klienten meldte i ticken da blokkbruddet kjøres (også for sekundære brudd): fremover 1, bakover 2, venstre 4, høyre 8, hopp 16, snik 32, sprint 64. Udefinerte høyere biter nullstilles. Verdiene angir inndata, ikke fysiske taster eller bekreftet bevegelse. Valgfritt. |

## block_place

En spiller er i ferd med å plassere en blokk. Hendelsen utløses før serveren setter blokken eller bruker itemet. Avbryter du, er verdenen og stabelen i hånden uendret.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Hvor blokken ble plassert. |
| `state` | `u32` | ja | Blokktilstandens kjøretids-ID. |
| `against` | `block_pos` | nei | Blokken den ble plassert mot. |

## item_drop

En spiller er i ferd med å kaste et item. Avbryter du, blir det der det var. I creative lager kastet et nytt item, så et avbrudd legger ingenting i inventaret.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | ja | Stabelen som ble kastet. |

## item_pickup

En spiller er i ferd med å plukke opp en itementitet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Itementiteten. |
| `item` | `item` | nei | Stabelen til entiteten. |
| `remaining` | `i32` | nei | Hvor mange gjenstander som ville blitt liggende på bakken med inventaret slik det var før hendelsen ble behandlet. Fra 1.108. |
| `show_pickup` | `bool` | ja | Om alle som følger gjenstanden skal få animasjonen når hele stabelen plukkes opp. Starter som true. Klienter spiller lyden av at den plukkes opp, sammen med animasjonen. Fra 1.108. |

## item_consumed

En spiller har spist eller drukket ferdig. Avbryter du, beholder spilleren itemet og får ingen effekt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Stabelen. |

## inventory_click

En spiller klikket i en åpen beholder eller i inventaret sitt. Dette omfatter også virtuelle beholdere.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Det åpne inventaret. |
| `slot` | `i32` | nei | Plassen, eller -999 for klikk utenfor vinduet. |
| `button` | `i32` | nei | Museknappen eller tasten for hotbaren. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. |
| `carried` | `item` | nei | Stabelen på markøren. Utelates hvis den er tom. Valgfritt. |
| `reserved_view` | `i64` | nei | Visningsnummeret til den reserverte menyen. Fra og med 1.62. Valgfritt. |
| `reserved_by` | `str` | nei | Programtillegget som eier den reserverte visningen. Fra og med 1.62. Valgfritt. |
| `loot_prepare` | `bool` | nei | Er `true` ved det andre kallet. Bare eieren får dette kallet etter at de andre kontrollene er bestått. Fra og med 1.62. Valgfritt. |
| `loot_approve` | `bool` | ja | Bare eieren kan godkjenne klikket. Eieren må sette `true` i begge kallene og kan trekke godkjenningen tilbake med `false`. Fra og med 1.62. Valgfritt. |

## container_open

En spiller åpner en beholder.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken til beholderen. Utelates for beholdere uten blokk, for eksempel en entitets beholder. Valgfritt. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Beholderens inventar. |
| `reserved_by` | `str` | nei | Programtillegget som reserverte denne uåpnede beholderen. Fra og med 1.62. Valgfritt. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | ja | Bare eieren kan be om `roll` (nytt bytte) eller `resume` (fortsette en lagret visning). Med `none` trekker eieren forespørselen tilbake. Fra og med 1.62. Valgfritt. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | nei | Bare eieren får resultatet. Ved `resume` er inventaret tomt, og ved `roll` inneholder det det nye byttet. Fra og med 1.62. Valgfritt. |

## container_close

En spiller lukket en beholder.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Beholderens inventar. |

## craft_item

En spiller tar resultatet av en craftingoppskrift.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `recipe` | `str` | nei | Oppskriftens ID. |
| `result` | `item` | ja | Resultatet. |
| `grid` | `nbt` | nei | Stabler ved starten av denne runden, med plassnummer fra null i radrekkefølge. Tomme plasser utelates. |
| `width` | `i32` | nei | Bredden på rutenettet, 2 i inventaret eller 3 på arbeidsbenken. |
| `batch` | `i32` | nei | Rundens nummer i dette klikket, fra én. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. |
| `button` | `i32` | nei | Museknappen eller hurtigtasten. |

## entity_spawn

En entitet er på vei inn i en verden, uansett hva den kommer av. Avbryter du, kommer den ikke. Den er ikke der ennå: Bare hendelsens handlere kan lese den, og det de ber om, gjøres når den er på plass. Det som kommer tilbake med en lagret chunk eller en spiller, det som går gjennom en portal, og spillere utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nei | Hvorfor entiteten spawner. |
| `parent` | [`handle:entity`](README.md#handles) | nei | Satt når en shulker deler seg: den opprinnelige shulkeren, som allerede har teleportert seg. Hvis du avbryter, blir kopien borte og originalen blir på målstedet. Senere versjoner kan ta det med for andre entiteter også, så sjekk typen til entiteten. Valgfritt. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | nei | Hva som ga den nye erfaringskulen, hvis det er kjent. Fra 1.114. Senere versjoner kan sette det for andre kuler, så regn et manglende felt som ukjent. Valgfritt. |

## entity_remove

En entitet er borte for godt: drept, forkastet eller despawnet. Hendelsen utløses etter mobenes turer i ticken, og bare handlerne kan fortsatt lese entiteten, slik den var da den forsvant. Det som lastes ut med chunken eller spilleren sin, det som går gjennom en portal, og spillere utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `reason` | `str` | nei | Vanillas grunn til fjerning: `killed`, også ved `/kill`, eller `discarded` for alt annet. |

## entity_damage

En spiller eller en mob er i ferd med å bli skadet. Avbryter du, er det som om treffet aldri kom.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nei | Entiteten som angriper, hvis det er en. Valgfritt. |
| `amount` | `f32` | ja | Skaden før skjold og rustning. I ventetiden mellom skader er det bare det som overstiger forrige treff. Et endelig tall på minst 0. |
| `knockback` | `f64` | ja | Styrken på skyvet som følger med skaden. Et endelig tall på minst 0. |
| `context_owner` | `str` | nei | ID-en til pluginen som ga konteksten. Valgfritt. |
| `context` | `nbt` | nei | Den sammensatte taggen pluginen ga for dette treffet. Valgfritt. |

## entity_death

En mob døde.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `killer` | [`handle:player`](README.md#handles) | nei | Spilleren som eventuelt skadet moben de siste 100 tickene. Valgfritt. |
| `weapon` | `item` | nei | Et øyeblikksbilde av våpenet til den som drepte moben, da den døde. Valgfritt. |
| `drops` | `list:item` | ja | Hva blokken slipper. |
| `xp` | `i32` | ja | Hvor mye erfaring blokken gir. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetypen som tok livet av offeret, hvis den er kjent. Valgfritt. |
| `attacker` | [`handle:player`](README.md#handles) | nei | Tilkoblet spiller som forårsaket den dødelige skaden, hvis kjent. En annen kan få æren for drapet. Valgfritt. |
| `direct` | `bool` | nei | Om entiteten som forårsaket skaden selv påførte den, når begge entitetene er kjent. Valgfritt. |

## entity_heal

En spiller eller en mob er i ferd med å få tilbake helse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `amount` | `f32` | ja | Helsepoeng, endelig og minst 0. |
| `reason` | `str` | nei | Årsaken: `eating`, `peaceful`, `regen`, `magic` eller `wither`. |
| `source` | [`enum:HealSource`](types.md#healsource) | nei | Det som gir helse tilbake. Siden 1.111. Eldre verter oppgir årsaken bare i `reason`. Valgfritt. |

## effect_apply

Før en effekt fra en eliksir eller et item som forbrukes, gis til én mottaker. Avbrudd hopper bare over denne dosen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Mob-effekten. |
| `duration` | `i32` | ja | Antall tick etter spillets skalering, eller -1 for ubegrenset varighet. Angi et positivt tall eller -1. Skrivebeskyttet når `instant` er true. |
| `amplifier` | `i32` | ja | Nivået minus én, fra 0 til 255. |
| `cause` | `str` | nei | Hvordan effekten ble gitt. Verdien er `drink`, `consume`, `splash`, `cloud` eller `arrow`. |
| `instant` | `bool` | nei | Om denne dosen virker umiddelbart i stedet for å bli lagt til som en aktiv effekt. Når true, er `duration` og `flags` skrivebeskyttet. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som får effekten. Utelates for mobs. Valgfritt. |
| `potion` | `str` | nei | ID-en til grunneliksiren med navnerom og eventuelt prefikset `long_` eller `strong_`. Utelates hvis effekten ikke har en grunneliksir. Valgfritt. |
| `source_uuid` | `str` | nei | UUID-en til den som brukte itemet, kastet eliksiren eller skjøt pilen, eller til eieren av skyen, hvis kjent. Valgfritt. |
| `flags` | `u32` | ja | Samme biter som i entity_add_effect. Legg til 1 for omgivelseseffekt, 2 for partikler og 4 for ikon. Skrivebeskyttet når `instant` er true. |
| `current_duration` | `i32` | nei | Ticks igjen av den aktive effekten av denne typen når hendelsen sendes, eller -1 for uendelig. Utelates hvis målet ikke har effekten. Valgfritt. |
| `current_amplifier` | `i32` | nei | Forsterkeren til den aktive effekten. Skjulte effekter er utelatt. Valgfritt. |
| `current_flags` | `u32` | nei | Visningsflagg for den aktive effekten, med samme biter som flags. Valgfritt. |
| `cloud_uuid` | `str` | nei | UUID-en til effektskyen. Gjentatte doser fra samme sky har samme verdi. Finnes bare for doser fra en sky. Valgfritt. |

## projectile_hit

Et prosjektil er i ferd med å treffe en entitet eller en blokk. Avbryter du et treff på en entitet, flyr det videre forbi den. Avbryter du et treff på en blokk, forblir blokken som den er, og prosjektilet gjør ikke det det ellers ville gjort der.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Prosjektilet. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som eventuelt ble truffet. Valgfritt. |
| `pos` | `block_pos` | nei | Blokken som eventuelt ble truffet. Valgfritt. |

## explosion

En eksplosjon skal ødelegge blokker og skade entiteter. Avbrytes den, stoppes alt, også lyden. En håndterer kan ta blokker ut av `blocks`; de den legger til, ignoreres. Endres `power`, regnes blokkene ut på nytt, og `blocks` ignoreres. `world_guards_set` holder eksplosjoner unna et sted uten et kall.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `center` | `vec3` | nei | Midtpunktet. |
| `power` | `f32` | ja | Styrken. |
| `blocks` | `list:block_pos` | ja | Blokkene som ødelegges. |
| `entities` | [`list:handle:entity`](README.md#handles) | nei | Entitetene som treffes. |
| `cause` | `i32` | nei | Hva slags eksplosjon det er, med årsaksnumrene til `world_guards_set`: 4 for TNT, 5 for creeper, 6 for ildkule, 7 for wither og 8 for alle andre. Sendes av verter fra 1.11. Valgfritt. |
| `source` | `str` | nei | Typen til entiteten som eksploderte, for eksempel `minecraft:tnt`, eller tom uten noen, som med en seng. Sendes av verter fra 1.11. Valgfritt. |
| `actor` | `nbt` | nei | Den som utløste den, som et compound med `uuid` i fire heltall, når serveren vet det. Sendes av verter fra 1.11. Valgfritt. |

## entity_target

En mob velger et nytt mål.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `target` | [`handle:entity`](README.md#handles) | ja | Det nye målet. Utelates hvis moben ikke har noe mål. Valgfritt. |

## portal_use

En spiller eller en annen entitet er på vei gjennom en portal, før utgangen bygges.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `from` | [`handle:world`](README.md#handles) | nei | Verdenen den forlater. |
| `to` | [`handle:world`](README.md#handles) | nei | Verdenen den skal til. |
| `entry` | `block_pos` | nei | Portalblokken i `from` som startet reisen. For en tilskuer er det blokken de klikket på. Fra 1.115. |
| `gateway_exact` | `bool` | nei | Bare for en End-port. Angir om porten bruker den nøyaktige blokken den er knyttet til. Valgfritt. |
| `gateway_link` | `block_pos` | nei | Den lagrede utgangsblokken, hvis den finnes. Søket kan velge et annet landingssted. Valgfritt. |
| `gateway_destination` | `vec3` | ja | Nøyaktig landingssted for denne reisen i samme verden. Krever `world_write`. Valgfritt. |

## chunk_load

En chunk ble lastet inn i regionen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nei | Chunken. |
| `generated` | `bool` | nei | Om chunken nettopp ble generert. |

## chunk_unload

En chunk skal lastes ut.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nei | Chunken. |

## block_physics

En blokk skal reagere på en endring hos en naboblokk. Avbryter du, hoppes oppdateringen over.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som oppdateres. |
| `state` | `u32` | nei | Blokktilstandens kjøretids-ID. |
| `source` | `block_pos` | nei | Naboblokken som ble endret. |

## redstone_change

Signalstyrken til redstone-støv endres. Andre komponenter utløser ikke hendelsen. En endret `new_power` holdes innenfor 0 til 15.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Komponenten. |
| `old_power` | `i32` | nei | Signalstyrken før endringen. |
| `new_power` | `i32` | ja | Signalstyrken etter endringen. |

## piston_move

Et stempel skal skyves ut eller trekkes inn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Stempelet. |
| `extending` | `bool` | nei | Om stempelet skyves ut. |
| `blocks` | `list:block_pos` | nei | Blokkene det flytter. |
| `destroyed` | `list:block_pos` | nei | Blokkene det knuser. Fra 1.5. |
| `affected` | `list:block_pos` | nei | Hver posisjon flyttingen ville endre, én gang hver: stempelet, stempelhodet, de flyttede blokkenes gamle og nye posisjoner, blokkene som knuses, og der et klebrig stempel som trekkes inn, stopper en blokk som fortsatt beveger seg. Fra 1.5. |

## weather_change

Været i en verden endres.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `raining` | `bool` | ja | Om det regner. |
| `thundering` | `bool` | ja | Om det tordner. |

## tick_start

En tick starter.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `tick` | `i64` | nei | Spilltiden. |

## tick_end

Verdensfasen i en tick er ferdig i hver region og i den globale fasen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `tick` | `i64` | nei | Spilltiden. |

## datapack_reload

Datapacks ble lastet på nytt, enten med `/reload` eller fordi noen endret hvilke pakker som er valgt. Taggene du har slått opp, kan ha endret seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | nei | `core` |

## server_started

Serveren er ferdig med oppstarten og tar imot spillere.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `game_port` | `i32` | nei | Java-TCP-porten ved oppstart. Bare til stede når porten er kjent og den konfigurerte leverandøren for lokale identiteter er aktiv. Valgfritt. |

## server_stopping

Serveren er i ferd med å stoppe, før den lagrer.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | nei | `core` |

## autosave

Automatisk lagring starter. Plugindata lagres samtidig.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | nei | `core` |

## plugin_enabled

En annen plugin er ferdig lastet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `plugin` | `str` | nei | Pluginens ID. |

## plugin_disabled

En annen plugin ble deaktivert eller lastet ut.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `plugin` | `str` | nei | Pluginens ID. |
| `reason` | `str` | nei | Årsaken er `unload`, `reload`, `faults` eller `budget`. |

## player_login

En klient logget inn, og serveren sjekket utestengelser, hvitelisten og om det var plass. Hvis serveren avviser klienten, starter hendelsen som avbrutt med serverens begrunnelse. Avbryter du, avvises klienten med angitt grunn. Opphever du avbrytelsen, slipper klienten gjennom den aktuelle kontrollen. De øvrige kontrollene gjelder fortsatt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `address` | `str` | nei | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nei | Om klienten kom via en overføring. |
| `reason` | `text` | ja | Grunnen til avvisningen hvis du avbryter. |

## player_transfer

En spiller skal sendes til en annen server med `/transfer` eller `player_transfer`. Avbryter du, blir spilleren her. Overføringer ved hot restart utløser ikke hendelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `host` | `str` | ja | Serverens vertsnavn eller adresse. Et tomt felt beholder forrige verdi. |
| `port` | `i32` | ja | Serverens port. Verdier utenfor intervallet 1–65 535 beholder forrige verdi. |

## hot_restart_adopt

En spiller ble overført til denne prosessen ved hot restart. Hendelsen erstatter `player_join` og gir ingen melding om at spilleren kom inn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `how` | [`enum:Adoption`](types.md#adoption) | nei | Hvordan spilleren ble overført. |

## player_move

En spiller flyttet eller snudde seg selv, før `player_move_block`. Avbryter du, sendes spilleren tilbake med opprinnelig synsretning.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | `vec3` | nei | Hvor spilleren var. |
| `to` | `vec3` | nei | Hvor spilleren skal. |
| `from_yaw` | `f32` | nei | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nei | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nei | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nei | Loddrett synsvinkel etterpå. |

## tab_complete

En spiller ba om forslag til en kommando. Hosten sender de første 1 000 som gjenstår etter at håndtererne har kjørt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `command` | `str` | nei | Teksten spilleren skrev, uten skråstreken. |
| `suggestions` | `list:str` | ja | Forslagene, som alle erstatter samme del av kommandoen. |

## virtual_interact

En spiller angrep eller brukte en falsk entitet som hadde spawnet. Bare pluginen som eier entiteten, mottar denne hendelsen, og den belastes klientbudsjettet. Ingen vanilla-handling utføres på entiteten. Klienten oppgir feltene for hånd, treff og sekundærhandling.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `object` | [`handle:virtual_object`](README.md#handles) | nei | Det virtuelle objektet til den aktive falske entiteten. Nettverks-ID-en brukes ikke her. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | nei | Angrep eller interaksjon. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren brukte. Utelates ved angrep. Valgfritt. |
| `hit` | `vec3` | nei | Treffpunktet relativt til entiteten. Utelates ved angrep. Valgfritt. |
| `secondary` | `bool` | nei | Om spilleren holdt inne sniketasten. Utelates ved angrep. Valgfritt. |

## player_death

En spiller døde. Hendelsen skjer etter at items med Curse of Vanishing er borte, men før noe slippes. Når `keepInventory` er på eller spilleren er i spectator, er `drops` tom og `xp` lik 0. Egne loot tables er ikke med i `drops`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Hvor spilleren døde. |
| `drops` | `list:item` | ja | Stablene fra inventaret og utstyret som spilleren slipper, i plassrekkefølge. |
| `xp` | `i32` | ja | Hvor mye erfaring spilleren slipper. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetypen som tok livet av offeret, hvis den er kjent. Valgfritt. |
| `attacker` | [`handle:player`](README.md#handles) | nei | Tilkoblet spiller som forårsaket den dødelige skaden, hvis kjent. En annen kan få æren for drapet. Valgfritt. |
| `direct` | `bool` | nei | Om entiteten som forårsaket skaden selv påførte den, når begge entitetene er kjent. Valgfritt. |
| `killer` | [`handle:player`](README.md#handles) | nei | Tilkoblet spiller som får æren for drapet, hvis det finnes en. Valgfritt. |
| `weapon` | `item` | nei | Øyeblikksbilde av våpenet til spilleren som får æren for drapet, da offeret døde. Valgfritt. |

## player_swing

Klienten ba om et sving med hovedhånden. Avbryter du det, ser ikke andre spillere svinget. Angrepsstyrken nullstilles likevel. Kan avbrytes fra 1.113.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hovedhånden. |
| `item` | `item` | nei | Stabelen i hovedhånden. Utelates hvis hånden er tom. Valgfritt. |
| `sneaking` | `bool` | nei | Om serveren oppfatter at spilleren sniker. |

## player_slot_change

En klient ba om en annen plass på hotbaren. Avbryter du, beholdes den gamle plassen, og serveren sender den på nytt til klienten uten å avbryte bruken av et item.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `old_slot` | `i32` | nei | Nåværende plass på hotbaren, fra 0 til 8. |
| `new_slot` | `i32` | nei | Ønsket plass på hotbaren, fra 0 til 8. |

## falling_block_land

En fallende blokk landet eller vil slippe et item i stedet. Hendelsen utløses ikke ved utsatt landing eller når entiteten utløper.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som representerer den fallende blokken. Kan leses under hendelsen. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der blokken landet. |
| `pos` | `block_pos` | nei | Blokkposisjonen der den landet. |
| `state` | `u32` | nei | Tilstanden til blokken som landet eller falt. |
| `dropped` | `bool` | nei | Om blokken slippes som et item i stedet for å bli liggende. |

## resource_pack_status

En klient rapporterte status for en resource pack. Svar under konfigurasjon bruker net-konteksten. Svar under spill bruker regionkonteksten. Dette endrer ikke håndteringen av obligatoriske pakker.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen under konfigurasjon. Valgfritt. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren under spill. Valgfritt. |
| `pack` | `str` | nei | Pakkens UUID i standardformat med bindestreker. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | nei | Statusen klienten rapporterte. |

## player_break_check

En spiller er i ferd med å ødelegge en blokk. Hvis du avbryter, stoppes handlingen før blokken fjernes, verktøyet slites, items slippes eller belønninger for advancements deles ut.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | Blokktilstandens kjøretids-ID før utvinning. |
| `op` | `i64` | nei | Operasjonsnummeret i denne serverøkten. |
| `origin` | `i64` | nei | Operasjonsnummeret fra blokkbruddet spilleren utførte selv. Det er lik `op` når spilleren selv ødelegger blokken. |
| `secondary` | `bool` | nei | Om en plugin ba om å få ødelagt blokken. |
| `input_flags` | `i32` | nei | Siste bevegelsesvalg klienten meldte i ticken da blokkbruddet kjøres (også for sekundære brudd): fremover 1, bakover 2, venstre 4, høyre 8, hopp 16, snik 32, sprint 64. Udefinerte høyere biter nullstilles. Verdiene angir inndata, ikke fysiske taster eller bekreftet bevegelse. Valgfritt. |

## player_mined

En spiller i survival har utvunnet en blokk. Bare en blokk spilleren ødelegger selv, kan starte en ny serie med forespørsler. Krever `mine_as_player`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | Blokktilstandens kjøretids-ID før utvinning. |
| `op` | `i64` | nei | Operasjonsnummeret i denne serverøkten. |
| `origin` | `i64` | nei | Operasjonsnummeret fra blokkbruddet spilleren utførte selv. Det er lik `op` når spilleren selv ødelegger blokken. |
| `secondary` | `bool` | nei | Om en plugin ba om å få ødelagt blokken. |
| `xp` | `i32` | nei | Direkte erfaringspoeng som står i kø etter at belønningen er endret. Null hvis de er utilgjengelige. |
| `instant_xp` | `bool` | ja | Sett til true for å be om å motta disse poengene med en gang. Standardverdien er false. Serveren reparerer egnet utstyr først og gir spilleren resten. |
| `input_flags` | `i32` | nei | Siste bevegelsesvalg klienten meldte i ticken da blokkbruddet kjøres (også for sekundære brudd): fremover 1, bakover 2, venstre 4, høyre 8, hopp 16, snik 32, sprint 64. Udefinerte høyere biter nullstilles. Verdiene angir inndata, ikke fysiske taster eller bekreftet bevegelse. Valgfritt. |

## player_break_result

Resultatet av `try_break_as_player`. Bare pluginen som sendte forespørselen, får resultatet, og bare hvis den fortsatt er aktiv. Krever `mine_as_player`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `request` | `i64` | nei | Forespørselsnummeret. |
| `origin` | `i64` | nei | Operasjonsnummeret fra blokken spilleren opprinnelig ødela selv. |
| `op` | `i64` | nei | Operasjonsnummeret for forsøket, eller null hvis forsøket ble avvist før kontrollen. |
| `pos` | `block_pos` | nei | Blokken forespørselen gjelder. |
| `reason` | `str` | nei | `mined` ved suksess. Ellers `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` eller `not_harvestable`. |
| `check_failed` | `bool` | nei | Sann bare hvis en obligatorisk gruvekontroll mislyktes eller ikke kunne kjøres. Årsaken er fortsatt `denied`. Et veto alene setter ikke dette feltet. Valgfritt. |

## virtual_menu

Et skrivebeskyttet varsel til eieren av en meny som følges. De vanlige håndtererne for `container_open` og `inventory_click` kan fortsatt avbryte handlingen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | nei | `virtual` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `uuid` | `str` | nei | Spillerens UUID med små bokstaver og bindestreker, også etter frakobling. |
| `view` | `i64` | nei | Visningsnummeret som `inventory_track_virtual` returnerte. |
| `key` | `i64` | nei | Nummeret pluginen oppga da den begynte å følge menyen. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | nei | Hva som skjedde med denne visningen. |
| `size` | `i32` | nei | Antall visningsplasser over spillerens inventar. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren, bare så lenge vedkommende er tilkoblet. Valgfritt. |
| `slot` | `i32` | nei | Plassen, eller -999 for klikk utenfor vinduet. Valgfritt. |
| `button` | `i32` | nei | Museknappen eller tasten for hotbaren. Valgfritt. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. Valgfritt. |
| `carried` | `item` | nei | Stabelen på markøren. Utelates hvis den er tom. Valgfritt. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Et skrivebeskyttet øyeblikksbilde i samme rekkefølge som plassene i menyen. Det er bare gyldig under denne callbacken. Ved `click` kommer plassene i menyen først, så spillerens. Ved `closed` er det bare menyens egne, og bare hvis spillere kunne flytte items i den. Valgfritt. |

## block_break_check

Før spillerens blokkbrudd simuleres, med data fra blokkentiteten. Krever `action_audit`. Et veto kan ikke oppheves. Bare lesing, logging og avbryting er tillatt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `record` | `nbt` | nei | En skrivebeskyttet oppføring for handlingen. Feltene er beskrevet i hendelsesguiden. |

## block_break_committed

Etter at en spiller fjerner en blokk. Krever `action_audit`. Oppføringen beskriver blokken og items som kan spores til beholderen, og dekker ikke hele ticken.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `record` | `nbt` | nei | En skrivebeskyttet oppføring for handlingen. Feltene er beskrevet i hendelsesguiden. |

## item_pickup_committed

Etter at en spiller plukker opp items og inventaret endres, også ved delvis opptak. Krever `action_audit`. Samme UUID utelukker ikke at stabler har blitt slått sammen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `record` | `nbt` | nei | En skrivebeskyttet oppføring for handlingen. Feltene er beskrevet i hendelsesguiden. |

## world_restore_result

Resultatet av `world_restore`. Bare pluginen som sendte forespørselen, får resultatet, og bare hvis den fortsatt er aktiv. Krever `action_audit`. En konflikt endrer ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `request` | `i64` | nei | Forespørselsnummeret. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `record` | `nbt` | nei | Utfallet, planens `key` og eventuelle konflikter. Feltene er beskrevet i guiden for verdener og blokker. |

## brew

Ved siste tick av en gyldig brygging, før ingrediensen brukes. Avbrudd bevarer innholdet og setter bryggingen på pause.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen bryggestativet er i. |
| `pos` | `block_pos` | nei | Bryggestativet. |
| `ingredient` | `item` | nei | Ingredienstabelen før stativet tar én. |
| `bottles` | `nbt` | nei | Stabler etter opptatt flaskeplass (`0`, `1`, `2`). |
| `recipes` | `nbt` | nei | Oppskriftenes ID-er etter flaskeplass. |
| `results` | `nbt` | ja | Resultatstabler etter flaskeplass. Erstatt hele samlingen i én endring, med samme nøkler og ett item per endret plass. |
| `ticks` | `i32` | nei | Samlet bryggetid i ticks. |

## brew_start

Når stativet har brukt én enhet brensel for å starte en ny omgang. En lagret omgang starter ikke på nytt ved innlasting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen bryggestativet er i. |
| `pos` | `block_pos` | nei | Bryggestativet. |
| `ingredient` | `item` | nei | Ingredienstabelen før stativet tar én. |
| `bottles` | `nbt` | nei | Stabler etter opptatt flaskeplass (`0`, `1`, `2`). |
| `recipes` | `nbt` | nei | Oppskriftenes ID-er etter flaskeplass. |
| `ticks` | `i32` | ja | Beregnet bryggetid. Sett 1 til 32767 ticks for å endre både total og gjenstående tid. |

## player_use_item

Før en spiller bruker et item uten å sikte handlingen mot en blokk eller en entitet. Klienten kan også be om dette etter et ubesvart samspill. Avbryting hindrer både vanlig bruk og den nye ventetiden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren brukte. |
| `item` | `item` | nei | Stabelen. |
| `sneaking` | `bool` | nei | Om serveren oppfatter at spilleren sniker. |
| `handled` | `bool` | ja | Sett true for å erstatte vanlig bruk. En eventuell ventetid som angis, gjelder den opprinnelige gjenstanden. Gjenstanden blir værende i hånden med mindre `after_use` eller en transaksjon endrer den. |
| `cooldown_ticks` | `i32` | ja | 1 til 72000 starter en ventetid på så mange tick for itemets vanlige gruppe, enten bruken erstattes eller ikke. Den starter når bruken starter, og erstatter itemets egen ventetid. 0 starter ingen, og vanlig bruk beholder itemets egen. |
| `after_use` | `item` | ja | Foreslått stabel. Krever `world_write`. En tom sammensatt NBT-verdi tømmer hånden. En tom bytesekvens trekker forslaget tilbake. Ugyldige stabler, stabler som ikke kan lagres, økt antall og endringer i gjenstandens ID eller gjeldende `use_cooldown` gir `bad_argument`. Etter en transaksjon i samme bruk får du `conflict`. Forslaget forkastes hvis `handled` er false når behandleren returnerer. `Observe` ser forslaget før det trer i kraft. Hvis bruken avbrytes eller innholdet i hånden endres, faller både endringen og nedkjølingen bort. Valgfritt. |

## player_crafted

Én produksjonsrunde, i rekkefølge etter at hele klikket er gjennomført. Avviste klikk gir ingen varsler.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `recipe` | `str` | nei | Oppskriftens ID. |
| `result` | `item` | nei | Det godkjente resultatet før kart behandles og kastede items endres. |
| `grid` | `nbt` | nei | Stabler ved starten av denne runden, med plassnummer fra null i radrekkefølge. Tomme plasser utelates. |
| `width` | `i32` | nei | Bredden på rutenettet, 2 i inventaret eller 3 på arbeidsbenken. |
| `batch` | `i32` | nei | Rundens nummer i dette klikket, fra én. |
| `batches` | `i32` | nei | Totalt antall gjennomførte runder i dette klikket. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. |
| `button` | `i32` | nei | Museknappen eller hurtigtasten. |

## player_effect_removed

En effekt ble fjernet fra en tilkoblet spiller. Varslene leveres i rekkefølge ved neste synkronisering. En skjult effekt som tar over, er en oppdatering. Stille nullstilling ved død eller frakobling utløser ikke hendelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten som ble fjernet. |
| `active_again` | `bool` | nei | Om samme type effekt er aktiv igjen når varselet leveres. |

## player_item_wear

Netto tap av holdbarhet etter enchantments og reparasjoner i samme tick, som Mending, samlet per spiller i neste tick med én oppføring per slitt plass.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `changes` | `nbt` | nei | Liste med sammensatte tagger med slot (plass 0-45 i spillerens meny, eller 46 for markøren i åpen meny), item (stabelen før itemets første holdbarhetsendring i ticken), max og left (gjenværende holdbarhet, 0 når ødelagt). |

## player_equipment_changed

Spillerens endelige utstyr ved synkronisering av plugins. Første observasjon, respawn og ny innlasting gir et nytt øyeblikksbilde. Senere endringer samles, også antall og komponenter. Tomme plasser utelates.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som bærer eller holder itemene. |
| `revision` | `i64` | nei | Positivt observasjonsnummer for denne tilkoblingen. En ny revisjon erstatter hele forrige øyeblikksbilde. |
| `initial` | `bool` | nei | Sann ved nytt øyeblikksbilde, også uten utstyr. |
| `before` | `nbt` | nei | Forrige utstyr per plass eller en tom sammensatt tagg ved nytt øyeblikksbilde. |
| `after` | `nbt` | nei | Gjeldende stabler etter plass (mainhand, offhand, feet, legs, chest, head, body, saddle). |
| `unavailable` | `bool` | nei | Sann når utstyret ikke får plass i hendelsen. Begge taggene er tomme. Forkast tidligere bonuser og vent på et nytt øyeblikksbilde. Valgfritt. |

## player_action

Fullført spillerhandling som ikke kan avbrytes. Valgfrie felt gjelder bare denne handlingen. En mål-ID gjelder bare i denne verdenen da handlingen skjedde, og er aldri en varig referanse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som handlet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der handlingen skjedde. |
| `action` | `str` | nei | Handlingsnøkkel. Se hendelsesguiden. |
| `tick` | `i64` | nei | Server-tick for handlingen. |
| `x` | `f64` | nei | Spillerens x-koordinat. |
| `y` | `f64` | nei | Spillerens y-koordinat. |
| `z` | `f64` | nei | Spillerens z-koordinat. |
| `target` | `i32` | nei | Midlertidig ID for entiteten i denne verdenen, ikke en varig referanse. Valgfritt. |
| `item` | `str` | nei | Registernøkkel for itemet. Valgfritt. |
| `weapon` | `str` | nei | Registernøkkelen til buen eller armbrøsten som skjøt prosjektilet, hvis kjent. Valgfritt. |
| `slot` | `str` | nei | Utstyrsplassen til det reparerte itemet. Valgfritt. |
| `amount` | `i32` | nei | Antall gjenopprettede holdbarhetspoeng. Valgfritt. |
| `block` | `block_pos` | nei | Målblokken, hvis handlingen har en. Valgfritt. |
| `mend_slot` | `i32` | nei | Gjenstandens plass i inventaret da den ble reparert, eller -1 utenfor inventaret. Bare for `mending`. Valgfritt. |
| `xp_spent` | `i32` | nei | Erfaring brukt i dette trinnet av `mending`. En gratis reparasjon gir null her. Valgfritt. |
| `xp_left` | `i32` | nei | Erfaringen som var igjen rett etter dette trinnet av `mending`, før en ny reparasjon eller hendelsen for mottak av erfaring. Valgfritt. |
| `xp_source` | `str` | nei | Kilden til erfaringen brukt til `mending`, enten `orb` eller `mining`. Valgfritt. |

## block_placed

Hovedblokken er plassert og oppdatert. Bruk block_place for å avbryte før plassering.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som handlet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der handlingen skjedde. |
| `pos` | `block_pos` | nei | Hovedblokkens posisjon. |
| `state` | `u32` | nei | Tilstands-ID etter plassering. |
| `against` | `block_pos` | nei | Blokken spilleren klikket på. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som ble brukt. |
| `item` | `str` | nei | Registernøkkelen til det opprinnelige itemet. |
| `tick` | `i64` | nei | Server-tick for handlingen. |

## piston_committed

Stempelet har startet bevegelsen. Kontroller sluttilstanden før en innretning aktiveres.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der handlingen skjedde. |
| `pos` | `block_pos` | nei | Stemplets posisjon. |
| `extending` | `bool` | nei | Om stempelet går ut. |
| `blocks` | `list:block_pos` | nei | Startposisjoner i flytterekkefølge. |
| `destinations` | `list:block_pos` | nei | Målposisjon for hver startposisjon. |
| `states` | `nbt` | nei | Heltallstabell med opprinnelige tilstands-ID-er i samme rekkefølge. |
| `destroyed` | `list:block_pos` | nei | Posisjoner som ble ødelagt. |

## player_attack_entity

En spiller er i ferd med å slå en entitet innen rekkevidde med egen hånd: en mob, en annen spiller, en ramme, et maleri, et rustningsstativ, et fartøy eller noe annet som kan slås. Et sveip og et stikk spør én gang for hver entitet de treffer. Avbrytes det, blir entiteten som den er, uten skade, tilbakeslag eller ild. Prosjektiler spør ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten, som også kan være en spiller. |

## player_boxes_changed

En spiller er i andre merkede bokser fra denne pluginens egen `world_guards_set` enn for en tick siden: de gikk, red, ble teleportert, byttet verden eller ble med, eller boksene selv ble endret. Bare pluginen som eier boksene, får vite det, høyst én gang per tick og etter flyttingen. At en spiller som forlater serveren går ut av bokser, fortelles ikke; det gjør `player_quit`. For å holde dem inne eller ute avviser du 45 eller 46 i boksen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen de er i nå, der boksene de gikk inn i er. |
| `change` | `nbt` | nei | En compound med to heltallsmatriser av merker: `entered` og `left`. Boksene i `left` kan være i verdenen de var i før. |

## player_experience_gain

En spiller er i ferd med å få erfaring fra en kule eller fra en blokk høstet med `instant_xp`, etter at Mending har tatt sin del. Avbrytes den, får spilleren ingenting, men kulen brukes opp likevel. Kommandoer, advancements og plugins utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `amount` | `i32` | ja | Erfaringspoeng, minst 0. |
| `reason` | `str` | nei | Hvor de kommer fra: `orb` eller `mining`. |

## player_level_change

Nivået til en spiller er ikke lenger det pluginene sist kjente til, uansett årsak: erfaring, enchanting, en ambolt, en kommando, en plugin eller gjenoppstandelse uten det. Leveres ved neste plugin-barriere, med endringer i mellomtiden slått sammen til én. Å bli med på serveren utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `old_level` | `i32` | nei | Det forrige nivået. |
| `new_level` | `i32` | nei | Nivået nå. |

## world_state_change

Tiden i en verden ble flyttet, klokken startet eller stoppet, eller været, vanskelighetsgraden, PvP eller mobbene som dukker opp er ikke lenger som før, uansett årsak. At tiden går, utløser den ikke. Leveres ved neste plugin-barriere i den rekkefølgen ting ble endret, én hendelse for hver verden og hvert felt, der endringer i mellomtiden er slått sammen. `weather_change` kan avvise været på forhånd.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | nei | Hva som ble endret. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nei | Hva som endret det, det siste der det var flere. |
| `before` | `i64` | nei | Verdien før, slik `what` angir. |
| `after` | `i64` | nei | Verdien det ble endret til. En klokke som går, kan ha gått videre siden. |

## game_rule_change

En spillregel har fått en ny verdi. Leveres ved neste plugin-barriere, i rekkefølge sammen med `world_state_change`, der endringer i mellomtiden er slått sammen. Å sette en regel til verdien den allerede har, utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `rule` | `str` | nei | Regelens ID, for eksempel `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nei | Hva som endret den, det siste der det var flere. |
| `before` | `str` | nei | Verdien før: `true`, `false` eller et heltall. |
| `after` | `str` | nei | Verdien nå. |

## player_advancement_awarded

Hendelsen forteller hvilket kriterium som gjorde at spilleren fullførte et advancement. Den utløses før belønninger og kunngjøringer, som kan bli forsinket. Hvis advancementet trekkes tilbake og spilleren fullfører det på nytt, kommer et nytt varsel. Å gi samme kriterium to ganger har ingen effekt. Hendelsen utløses ikke hvis spilleren fullfører advancementet under et livekall fra en plugin, heller ikke når kriteriet gis med `live_player_grant`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som fullførte advancementet. |
| `advancement` | `str` | nei | Register-ID-en til advancementet, for eksempel `minecraft:story/root`. |
| `criterion` | `str` | nei | Kriteriet som fullførte advancementet da spilleren fikk det. |

## projectile_launch

Hendelsen utløses før en spiller skyter en pil, avfyrer en rakett med armbrøst, kaster en trylledrikk, en enderperle, en snøball, en isball, et egg, en erfaringsflaske eller en vindladning, eller kaster ut en fiskekrok. Hvert skudd kan avbrytes for seg. Da opprettes ikke prosjektilet, og fortryllelsene som ellers ville blitt aktivert når det opprettes, uteblir. Bruken av gjenstanden teller fortsatt, med vanlig forbruk og slitasje på våpenet. Bare `velocity` kan endres. Det finnes ikke noe øyeblikksbilde for `projectile` før entiteten kommer inn i verdenen. En fiskekrok har ikke `item`. Å kaste en trefork utløser ikke hendelsen, og både inventaret og prosjektilet fungerer som vanlig. Hendelsen utløses heller ikke av skudd fra mobber eller dispensere, raketter som brukes for hånd, eller entiteter som tilkalles, overføres eller lastes inn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som skyter ut prosjektilet. |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Prosjektilet som skal skytes ut. Det får tildelt et handle før det kommer inn i verdenen. |
| `shooter` | [`handle:entity`](README.md#handles) | nei | Entitetshandlet for spilleren som skyter ut prosjektilet. |
| `item` | `str` | nei | Register-ID-en til gjenstanden som brukes som prosjektil, eller stabelen prosjektilet ble laget fra, for eksempel `minecraft:arrow`. Utelates for fiskekroker. Valgfritt. |
| `pos` | `vec3` | nei | Startposisjonen i blokker. |
| `velocity` | `vec3` | ja | Starthastigheten i blokker per tick. Hver endret komponent må være et endelig tall fra og med -10 til og med 10. |
| `fishing_max_distance` | `f64` | ja | Bare når noen kaster med fiskestang. Hvor langt kroken kan være fra eieren, i blokker, 32 til å begynne med. En handler kan sette den til over 0 og opptil 512, og kan ikke slette den. Valgfritt. |

## recipe_book_place

En spiller valgte en oppskrift i oppskriftsboken, så serveren skal til å flytte gjenstandene deres til craftingrutenettet eller ovnen de har åpen. Den kommer også når de har for få gjenstander og bare ville sett hva som mangler. Avbrytes den, flyttes ingenting. Det kommer ingen `inventory_click` for dette. Den kommer også for `crafting_transfer`, når spilleren har gjenstandene og de gir en oppskrift.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Det åpne inventaret. |
| `recipe` | `str` | nei | Oppskriftens ID. |
| `all` | `bool` | nei | Om de ba om så mange som får plass, med shift-klikk. |

## player_attack_block

En spiller venstreklikket på en blokk: spilleren begynner å grave i den, eller bryter den med en gang i kreativ modus eller når den ryker av ett slag. Det spørres før noe skjer med blokken, altså før en noteblokk spiller, redstone-malm lyser opp eller slageffektene til et verktøy kjører, og før `player_break_check`. Avbrytes den, blir blokken som den er, og gravingen avsluttes, så den brytes heller ikke av å holde knappen inne. Blokken og det som er i den, som teksten på et skilt, sendes til spilleren på nytt. Det spørres ikke for en blokk utenfor rekkevidde, i spawnbeskyttelsen eller utenfor verdensgrensen, for en som en beskyttelsesboks hindrer spilleren i å bryte, eller som er skjult for spilleren, eller når eventyrmodus ikke lar spilleren bryte den.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen spilleren er i. |
| `pos` | `block_pos` | nei | Blokken. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden spilleren klikket på. |
| `state` | `u32` | nei | Blokktilstandens kjøretids-ID. |
| `item` | `item` | nei | Itemet i hovedhånden, utelatt hvis den er tom. Valgfritt. |

## projectile_prepare

Utløses én gang før en spiller lader en armbrøst, skyter en salve, kaster en gjenstand, kaster ut fiskesnøret, sender ut et enderøye eller bruker en rakett. Avbryt for å beholde ammunisjon, ladning og holdbarhet. Lading og avfyring er separate handlinger. Å sveive inn snøret og å bruke Riptide utløser ikke hendelsen. Hoppes spørsmålet over, avvises bruken også. Et enderøye spør før det leter etter en festning.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som bruker gjenstanden. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som brukes. |
| `item` | `item` | nei | Hele stabelen i hånden før bruk, inkludert alle ladde prosjektiler. |
| `ammo` | `item` | nei | Den valgte ammunisjonsstabelen før uttak, eller det første ladde prosjektilet når en armbrøst avfyres. Utelates uten egen ammunisjon. Valgfritt. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | nei | Om spilleren lader eller skyter. |
| `power` | `f32` | nei | Buens skuddstyrke fra 0,1 til 1. Mangler for andre gjenstander. Valgfritt. |

## projectile_fired

Utløses én gang per spillerprosjektil som verden godtar, også kastede treforker, håndavfyrte raketter og enderøyne. Utløses ikke hvis avfyringen avbrytes eller opprettelsen avvises. Kjøres før fortryllelsene som virker ved opprettelsen. Meldingen kan utebli hvis spillerens budsjett er brukt opp eller hendelsen er for stor. Ikke bruk meldingene til å telle ammunisjon.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som bruker gjenstanden. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som brukes. |
| `item` | `item` | nei | Hele stabelen i hånden før bruk, inkludert alle ladde prosjektiler. |
| `ammo` | `item` | nei | Nøyaktig den pilen eller raketten som våpenet avfyrte. Utelates uten egen ammunisjon. Valgfritt. |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Det godtatte prosjektilet. Bruk dette handlet til å kjenne det igjen i `projectile_hit`. |
| `shot` | `i64` | nei | Et positivt skuddnummer på denne forbindelsen til spilleren. Alle prosjektilene i én salve har samme nummer. |
| `index` | `i32` | nei | Plassen i salven regnet fra 0, alltid 0 ved enkeltskudd. Det blir hull i rekken ved avbrutte, avviste eller utelatte prosjektiler. |

## item_damage

Et item en spiller bruker eller har på seg, er i ferd med å miste holdbarhet. Avbryt for å skåne itemet. Handlingen fortsetter.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Stabelen før endringen. |
| `slot` | `i32` | nei | Den opprinnelige inventarplassen eller -1 for et item på markøren eller utenfor inventaret. |
| `amount` | `i32` | ja | Tap av holdbarhet etter fortryllelser. Sett til null for å unngå tapet. |
| `asked` | `i32` | nei | Kostnaden i holdbarhet før fortryllelser. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som bruker eller har på seg itemet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen entiteten er i. |
| `equipment` | `str` | nei | Utstyrsplassen, for eksempel mainhand eller chest. |
| `left` | `i32` | nei | Gjenværende holdbarhet før endringen. |
| `max` | `i32` | nei | Maksimal holdbarhet. |
| `can_break` | `bool` | nei | Om denne bruken kan ødelegge itemet. |

## mob_item_damage

Utstyr en mob har på seg, er i ferd med å miste holdbarhet. Avbryt for å skåne itemet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som bruker eller har på seg itemet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen entiteten er i. |
| `equipment` | `str` | nei | Utstyrsplassen, for eksempel mainhand eller chest. |
| `item` | `item` | nei | Stabelen før endringen. |
| `amount` | `i32` | ja | Tap av holdbarhet etter fortryllelser. Sett til null for å unngå tapet. |
| `asked` | `i32` | nei | Kostnaden i holdbarhet før fortryllelser. |
| `left` | `i32` | nei | Gjenværende holdbarhet før endringen. |
| `max` | `i32` | nei | Maksimal holdbarhet. |

## item_mend

Erfaring skal reparere et item. Avbryt for å la det være og gi spilleren resten av erfaringen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Stabelen før endringen. |
| `slot` | `i32` | nei | Den opprinnelige inventarplassen eller -1 for et item på markøren eller utenfor inventaret. |
| `orb` | [`handle:entity`](README.md#handles) | nei | Erfaringskulen. Utelatt ved erfaring fra gruvedrift. Valgfritt. |
| `points` | `i32` | nei | Hvor mye erfaring som er igjen. |
| `amount` | `i32` | ja | Holdbarheten som gjenopprettes. Kan overstige worth opp til skaden på målet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen entiteten er i. |
| `equipment` | `str` | nei | Utstyrsplassen, for eksempel mainhand eller chest. |
| `target` | `i32` | ja | Plassen med itemet som skal repareres. Sett til en indeks fra 0 til 40 i inventaret. |
| `worth` | `i32` | nei | Hvor mye holdbarhet den tilgjengelige erfaringen kan gjenopprette. |
| `left` | `i32` | ja | Erfaring som beholdes, fra null til points. Den vanlige kostnaden rundes ned og kan bli null. Valgfritt. |

## anvil_prepare

En ambolt regner ut hva stablene gir etter at en av dem eller navnet er endret. Den utløses ikke når den første plassen er tom. Det behandlerne etterlater, er det menyen viser, det spilleren får ved å ta resultatet, og det det koster. Avbrytes den, er det ingenting å ta. Å ta resultatet tømmer den første plassen, bruker `materials` av den andre og `cost` nivåer, og kan skade ambolten. En spiller i kreativ modus betaler ingenting og har ingen `limit`. Får ikke stablene plass i hendelsen, logger serveren en advarsel og bruker resultatet fra vanilla.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Ambolten. Utelates hvis menyen ble åpnet uten en blokk. Valgfritt. |
| `first` | `item` | nei | Stabelen i den første plassen. |
| `second` | `item` | nei | Stabelen i den andre plassen. Utelates hvis den er tom. Valgfritt. |
| `name` | `str` | nei | Navnet som er skrevet, høyst 50 tegn, tomt hvis det ikke er noe. Klienten sender ett for hvert tastetrykk. |
| `result` | `item` | ja | Det som blir laget. Utelates hvis det ikke blir noe. Det er med også når det er for dyrt til å tilbys. Sett det for å lage noe vanilla ikke lager. Valgfritt. |
| `cost` | `i32` | ja | Nivåene det koster, fra 0 til 32767. 0 gjør det gratis. |
| `materials` | `i32` | ja | Hvor mange av den andre stabelen som brukes, høyst så mange som er der. |
| `limit` | `i32` | ja | Kostnaden der det blir for dyrt, 40 i vanilla og minst 1. Bare å endre navn er aldri for dyrt. Klienten viser «For dyrt!» fra 40 uansett hva dette er, men resultatet kan tas. |
| `uncapped` | `item` | nei | Det som ville blitt laget uten å holde noen fortryllelse til sitt høyeste nivå. Utelates hvis det ikke er noen forskjell. Valgfritt. |
| `uncapped_cost` | `i32` | nei | Hva `uncapped` ville kostet. Det kan være mer enn 32767. En behandler kan sette `cost` til høyst 32767. Valgfritt. |

## grindstone_prepare

En slipestein regner ut hva stablene gir etter at en av dem er endret. Den utløses ikke når begge plassene er tomme. Det behandlerne etterlater, er det menyen viser og det spilleren får ved å ta resultatet. Avbrytes den, er det ingenting å ta. Å ta resultatet tømmer begge plassene. Begge plassene tar fortsatt bare imot gjenstander vanilla tillater, altså de som kan slites eller har fortryllelser. Får ikke stablene plass i hendelsen, logger serveren en advarsel og bruker resultatet fra vanilla.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Slipesteinen. Utelates hvis menyen ble åpnet uten en blokk. Valgfritt. |
| `first` | `item` | nei | Stabelen i den øvre plassen. Utelates hvis den er tom. Valgfritt. |
| `second` | `item` | nei | Stabelen i den nedre plassen. Utelates hvis den er tom. Valgfritt. |
| `result` | `item` | ja | Det som blir laget. Utelates hvis det ikke blir noe. Sett det for å lage noe vanilla ikke lager. Valgfritt. |
| `xp_min` | `i32` | ja | Den minste erfaringen den slipper, fra 0 til 1000000. |
| `xp_max` | `i32` | ja | Den største erfaringen den slipper, fra 0 til 1000000. Mengden trekkes mellom de to når resultatet tas. Under `xp_min` regnes den som `xp_min`. |

## enchanting_prepare

Et trolldomsbord regner ut de tre tilbudene sine etter at gjenstanden eller lasursteinen er endret. Den utløses for alle gjenstander, men ikke uten noen. Det behandlerne etterlater, er det menyen viser og det hver knapp gir. Avbrytes den, er det ingen tilbud. Frøet forblir det samme.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Bordet. Utelates hvis menyen ble åpnet uten en blokk. Valgfritt. |
| `item` | `item` | nei | Itemet. |
| `enchantable` | `bool` | nei | Om vanilla fortryller gjenstanden ved et bord. Vanilla lager ingen tilbud for andre gjenstander, men det kan en behandler. |
| `shelves` | `i32` | nei | Bokhyller som når bordet, fra 0 til 32. Vanilla teller høyst 15. |
| `lapis` | `i32` | nei | Lasurstein i bordet. |
| `seed` | `i32` | nei | Frøet tilbudene lages fra. |
| `offers` | `list:nbt` | ja | De tre tilbudene ovenfra og ned, hvert et compound med `required_level`, nivået det krever fra 0 til 32767, der 0 er ingen tilbud, `enchantments`, alt det gir, som nivåer fra 1 til 255 etter ID, og `clue` og `clue_level`, den fortryllelsen spilleren får se. Mangler `clue`, velger serveren en av dem tilbudet gir, og er den tom, vises ingen. Det første tar 1 nivå og 1 lasurstein, det andre 2 og det tredje 3. Endres det et tilbud gir, flyttes hintet til noe det fortsatt gir, med mindre hintet endres samtidig. |

## enchanting_apply

En spiller er i ferd med å fortrylle en gjenstand ved et trolldomsbord. Spilleren har nivået og lasursteinen tilbudet krever, med mindre det er i kreativ modus. Avbrytes den, tas ingenting, og tilbudene og frøet er som før. Den utløses ikke for et tilbud som ikke gir noe.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Bordet. Utelates hvis menyen ble åpnet uten en blokk. Valgfritt. |
| `button` | `i32` | nei | Tilbudet, fra 0 til 2 ovenfra og ned. |
| `item` | `item` | ja | Gjenstanden før den fortrylles. Sett den for å fortrylle en annen i stedet. En bok blir en fortryllet bok etterpå. |
| `enchantments` | `nbt` | ja | Det den er i ferd med å få, som nivåer fra 1 til 255 etter ID. En fortryllelse gjenstanden har på et høyere nivå, beholder det nivået. Et tomt compound legger ikke til noen, men resten skjer likevel. |
| `clue` | `str` | nei | Fortryllelsen spilleren fikk se. Utelates hvis det ikke var noen. Valgfritt. |
| `clue_level` | `i32` | nei | Nivået til `clue`. Valgfritt. |
| `required_level` | `i32` | nei | Nivået tilbudet krever. |
| `levels` | `i32` | ja | Nivåer det tar, 1 til 3 i vanilla og minst 0. En spiller i kreativ modus betaler dem også. Har andre færre, skjer ingenting. |
| `lapis` | `i32` | ja | Lasurstein det tar, 1 til 3 i vanilla og minst 0. En spiller i kreativ modus betaler ingen. Er det færre i bordet, skjer ingenting. |

## smithing_prepare

Smibordet har et resultat for det som ligger i plassene. Behandlere kan endre resultatet og hvor mange smimaler og tilleggsvarer som brukes. Det går alltid med én grunngjenstand. Ved avbrudd er det ingenting å hente. Hvert nytt resultat krever en ny avgjørelse, også med stablede varer. Får ikke stablene plass i hendelsen, logger serveren en advarsel og bruker resultatet fra vanilla.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Smibordet, utelatt hvis det ble åpnet uten en blokk. Valgfritt. |
| `recipe` | `str` | nei | ID-en til oppskriften som passer, hvis det finnes en. Hendelsen utløses foreløpig bare når en oppskrift passer. Valgfritt. |
| `template` | `item` | nei | Stabelen med smimaler, utelatt hvis tom. Valgfritt. |
| `base` | `item` | nei | Stabelen med grunngjenstander. |
| `addition` | `item` | nei | Stabelen med tilleggsvarer, utelatt hvis tom. Valgfritt. |
| `result` | `item` | ja | Resultatet spilleren får, utelatt hvis det ikke er noe å ta. Sett en tom bytesekvens for å fjerne resultatet. Valgfritt. |
| `template_cost` | `i32` | ja | Antall smimaler som brukes, fra null til antallet på plassen. |
| `addition_cost` | `i32` | ja | Antall tilleggsvarer som brukes, fra null til antallet på plassen. |

## projectile_enter_liquid

Et prosjektil har kommet inn i vann eller lava. Hendelsen utløses hver gang det kommer inn i væske langs banen, også i vannfylte blokker. Det teller ikke om prosjektilet starter eller blir værende i væsken. Serveren undersøker opptil 256 blokkposisjoner per del av banen. Hendelsen kan ikke avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Prosjektilet. Finn det samme prosjektilet i `projectile_fired` for å se hvilken gjenstand det ble avfyrt med. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen prosjektilet er i. |
| `pos` | `block_pos` | nei | Den første blokken i dette sammenhengende området med væske. |
| `fluid` | `str` | nei | `minecraft:water` eller `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | nei | Den levende entiteten som eier prosjektilet, hvis den er tilgjengelig i denne verdenen. Valgfritt. |

## jukebox_playlist_advance

En jukeboks skal bytte plate med beholderen over. Ved avbrudd blir begge stablene liggende. Pekeren blir på den valgte plassen. Skulle den gamle platen spilles igjen, blir den det. En tom jukeboks kan prøve på nytt neste tikk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Jukeboksen. |
| `playlist` | `block_pos` | nei | Beholderen over. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Et skrivebeskyttet øyeblikksbilde av spillelisten, gyldig bare i denne behandleren. For en dobbeltkiste bare halvdelen over jukeboksen. |
| `slot` | `i32` | nei | Den valgte plassen i spillelisten, regnet fra null. |
| `next_disc` | `item` | nei | Platen på den plassen. |
| `current_disc` | `item` | nei | Platen i jukeboksen, utelatt når den er tom. Valgfritt. |

## experience_orb_rules

Bestemmer hvordan erfaringskuler slås sammen og plukkes opp i alle verdener dette tikket. Hvert tikk starter med standardverdiene fra Vanilla.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | ja | Hvor mange blokker utenfor hver side av avgrensningsboksen en kule leter etter andre å slå seg sammen med, fra 0 til 8. Standard er 0,5. |
| `combine_values` | `bool` | ja | Om kuler med alle verdier slås sammen til én med summen, opptil 32 767 erfaringspoeng. Standard er false, og da slås bare de samme kulene sammen som i Vanilla. |
| `pickup_limit` | `i32` | ja | Hvor mange kuler en spiller plukker opp på én gang, fra 1 til 1024. Standard er 1. Med ventetid 0 kan de komme fra flere stabler, ellers bare fra den første. |
| `pickup_delay` | `i32` | ja | Tikk til neste opptak, fra 0 til 20. Standard er 2. |

## player_client_tick_end

Serveren behandler en `client_tick_end`-pakke før den nullstiller spillerens bevegelsesflagg. Klienten kan sende flere slike pakker i løpet av ett servertick, eller ingen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## player_sign_command

Utløses før hver kommando på den siden spilleren klikket på, hvis skiltet kan kjøre kommandoer. Avbryter du, stoppes kommandoen og resten av handlingene for klikket. Bare en plugin med `console` kan endre kommandoen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som klikket på skiltet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen skiltet står i. |
| `pos` | `block_pos` | nei | Blokkposisjonen til skiltet. |
| `front` | `bool` | nei | Sann for forsiden av skiltet og usann for baksiden. |
| `command` | `str` | ja | Kommandoen med den første `/` fjernet hvis den står først. |

## player_natural_spawning

Kalles høyst én gang per tikk for hver spiller som ikke er tilskuer, før naturlig spawning, og bare når en type mob er under grensen sin. En spiller som er i ferd med å koble fra, blir ikke spurt og teller med standardradien. Avbryter du, faller spillerens bidrag bort for dette tikket. En annen spiller kan fortsatt tillate den samme chunken.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren, også i kreativ modus. |
| `world` | [`handle:world`](README.md#handles) | nei | Spillerens verden. |
| `radius` | `i32` | ja | Radien i chunker, i utgangspunktet 8. Godtar heltall fra 0 til 8. Null bidrar ikke med noen chunker. En gruppe kan bare begynne i en tillatt chunk der den vannrette avstanden til midten i blokker er mindre enn 16 ganger radien. |

## fishing_hook_state

En fiskekrok er i ferd med å skifte tilstand. Endringen kan ikke avbrytes. Det kommer ikke noe varsel når kroken kastes ut eller fjernes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nei | Fiskekroken. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen kroken er i. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | nei | Tilstanden nå. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | nei | Neste tilstand. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som fisker, hvis spilleren fortsatt er i denne verdenen. Valgfritt. |

## entity_land

En spiller eller levende entitet har falt på en blokk. Avbryt for å hindre blokkens reaksjon på fallet og skaden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som landet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken under entiteten. |
| `state` | `u32` | nei | Blokktilstandens ID under kjøring. |
| `distance` | `f64` | ja | Fallavstanden i blokker, endelig og minst null. |

## player_teleport_result

Bare plugininstansen som kalte `player_teleport_request` får resultatet. Krever `world_write`. Målet følger bare med når spilleren er flyttet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `request` | `i64` | nei | Nummeret kallet ga tilbake. |
| `reason` | `str` | nei | `moved` ved fullført flytting, `unavailable` hvis spilleren har gått, er død eller ikke har respawnet, eller hvis verdenen mangler, `unloaded` hvis det mangler chunker eller `denied` ved avslag. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen etter flyttingen. Valgfritt. |
| `position` | `vec3` | nei | Føttenes posisjon etter omdirigeringer. Valgfritt. |
| `yaw` | `f32` | nei | Den endelige horisontale vinkelen i grader. Valgfritt. |
| `pitch` | `f32` | nei | Den endelige vertikale vinkelen i grader. Valgfritt. |

## phantom_spawn

Spilleren har gått lenge uten søvn. Spawneren har funnet et sted for en gruppe og spør én gang per medlem før gruppen opprettes. Avbryt for å hoppe over ett medlem. Hvert fantom som opprettes, utløser fortsatt entity_spawn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som utløste gruppen fordi det var lenge siden sist vedkommende sov. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Den foreslåtte blokken, felles for hele gruppen. |
| `index` | `i32` | nei | Plassen i den opprinnelige gruppen, regnet fra null. |
| `count` | `i32` | nei | Antall fantomer som ble trukket før eventuelle avbrudd. |
| `abort_group` | `bool` | ja | Sett til true og avbryt for å hoppe over resten av denne spillerens gruppe. Standardverdien er false. De andre spillerne får fortsatt sin tur. |

## entity_effect_tick

En aktiv effekt er i ferd med å virke. Avbryter du, hopper serveren bare over denne virkningen. Tiden fortsetter å gå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Spilleren, skapningen eller rustningsstativet som påvirkes. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Den aktive statuseffekten. |
| `duration` | `i32` | nei | Antall tick som gjenstår før denne virkningen, eller -1 for en effekt uten tidsgrense. |
| `amplifier` | `i32` | nei | Effektnivået minus én. |
| `flags` | `u32` | nei | Legg til 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet. |
| `player` | [`handle:player`](README.md#handles) | nei | Finnes bare når den berørte entiteten er en spiller. Valgfritt. |

## fishing_hook_progress

En fisk har nærmet seg, bitt på eller sluppet taket. Varselet kan ikke avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nei | Fiskekroken. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen kroken er i. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | nei | Det som nettopp skjedde ved kroken. |
| `ticks` | `i32` | nei | Den nye telleren for tilnærmingen eller bittet, null hvis fisken slapp taket. Regn og tak påvirker hvor fort fisken nærmer seg. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som fisker, hvis spilleren fortsatt er i denne verdenen. Valgfritt. |

## player_block_contact

En spiller berører en av de innebygde blokkene som står i hendelsesguiden, for eksempel ild eller spindelvev. Senere versjoner kan legge til flere. Avbryt for å hoppe over bare denne blokkens reaksjon på denne kontakten. Samme blokk kan spørre igjen neste tikk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken spilleren berørte. |
| `state` | `u32` | nei | Blokktilstandens ID under kjøring. |

## player_spin_contact

Før en spiller i spinn treffer en annen spiller, en skapning eller et rustningsstativ. Avbryt for å hoppe over dette målet. Spinnet kan treffe neste mål i samme tikk. Et tillatt treff avslutter spinnet og snur bevegelsen som vanlig. Klienten kan fortsatt forutsi et tilbakesprett.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten, som også kan være en spiller. |

## thrown_egg_hatch

Et kastet egg har truffet noe. Avbryter du, klekkes ingenting fra egget. Egg som klekkes som blokker, som skilpaddeegg, er ikke med.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Egget ved treffet. Du kan lese øyeblikksbildet under dette kallet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der egget traff noe. |
| `item` | `item` | nei | Gjenstandsstabelen egget hadde med seg. |
| `shooter` | [`handle:entity`](README.md#handles) | nei | Den levende entiteten som kastet egget, hvis den fortsatt er tilgjengelig i denne verdenen. Valgfritt. |
| `rolled` | `i32` | nei | Hvor mange kyllinger egget trakk, fra 0 til 4. Endres ikke når du endrer `count`. |
| `count` | `i32` | ja | Antall mobs serveren forsøker å klekke, fra 0 til 4. Endringer krever `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | ja | Mobtypen som kan tilkalles, opprinnelig `minecraft:chicken`. Endringer krever `world_write`. |

## entity_construct

Et ferdig mønster er i ferd med å bli til en golem eller en wither. Avbryt for å la mønsteret stå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den foreslåtte entiteten. Les øyeblikksbildet i dette kallet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verden som inneholder mønsteret. |
| `blocks` | `list:block_pos` | nei | Posisjonene i mønsteret i fjerningsrekkefølge, inkludert steder som må være luft. |
| `states` | `nbt` | nei | En heltallstabell med kjøretids-ID-er for blokktilstander i samme rekkefølge som `blocks`. |

## sulfur_cube_swallow

En svovelkube har godtatt en blokk fra hånden til en spiller. Avbryt for å la begge stablene ligge. Å endre den foreslåtte gjenstanden krever `world_write` og lar spillerens stabel være urørt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Svovelkuben. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren brukte. |
| `old` | `item` | nei | Blokken kuben ville spyttet ut, hvis den har en. Valgfritt. |
| `item` | `item` | ja | Én blokk å svelge. Den endelige blokken må kunne svelges og ha en annen type enn den forrige. |

## sulfur_launch

En geysir fra kraftig svovel har gitt en entitet fart oppover. Hver påført impuls blir rapportert, også for spillere. Filteret velger entiteten som ble skutt opp. Kallet hoppes over hvis plugins ikke har mer tid igjen i den ticken.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken med kraftig svovel. |
| `source` | `block_pos` | nei | Stedet der geysiren bryter frem over vannet. |
| `velocity` | `vec3` | nei | Hastigheten som impulsen la til, i blokker per tick. |
| `motion` | `vec3` | nei | Hastigheten rett etter impulsen, i blokker per tick. |

## dragon_cloud

Pusten til en drage eller en ildkule fra en drage er i ferd med å danne en sky. Avbryter du, uteblir skyen og, for en ildkule, partikkeleffekten ved treff. Etterpå kan `entity_spawn` fortsatt avvise skyen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Skyen før den dannes. Les av midtpunktet med `entity_snapshot`. |
| `source` | [`handle:entity`](README.md#handles) | nei | Dragen eller ildkulen. Sammenlign ildkulen med `projectile` i `projectile_hit` selv om den allerede er borte. |
| `cause` | `str` | nei | `breath` for pusten til en sittende drage, `fireball` når en ildkule treffer. |
| `radius` | `f32` | nei | Startradius i blokker. |
| `wait_ticks` | `i32` | nei | Antall tikk før skyen begynner å gi effekter. |
| `duration` | `i32` | nei | Antall aktive tikk etter ventetiden, med mindre skyen fjernes tidligere. |
| `targets` | [`list:handle:entity`](README.md#handles) | nei | For en ildkule, opptil 1024 kandidater til midtpunktet i søkerekkefølge. Listen kan være tom. Kandidatene blir ikke nødvendigvis truffet. Valgfritt. |
| `more` | `bool` | nei | For en ildkule, sann hvis noen kandidater ble utelatt. Valgfritt. |

## player_change_server

En spiller skal sendes til en annen server i nettverket med `player_change_server`. Avbryter du, blir spilleren her. Hendelsen utløses ikke når nettverket sender en spiller tilbake til inngangsserveren, for eksempel etter en utkastelse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `server` | `str` | ja | Den andre serverens ID. Er det ikke en annen server i nettverket, beholdes forrige verdi. |

## mob_block_contact

En mobb berørte en blokk som kan påvirke den. Avbryt for å hoppe over virkningen av denne blokken denne gangen. Andre blokker og væsker virker fortsatt. Filteret velger mobben.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Mobben. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som mobben berørte. |
| `state` | `u32` | nei | Blokktilstandens ID under kjøring da mobben berørte blokken. |

## structure_placed

En `/place structure`-kommando fullførte plasseringen i alle chunkene uten feil. Hendelsen utløses én gang i regionen til den angitte posisjonen. Naturlig generering og andre plasseringskommandoer er utelatt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen til kommandoen. |
| `structure` | `str` | nei | Strukturens ID med navnerom. |
| `pos` | `block_pos` | nei | Den angitte blokkposisjonen. |
| `min` | `block_pos` | nei | De minste koordinatene til delene etter plasseringen, grensene medregnet. |
| `max` | `block_pos` | nei | De største koordinatene til delene etter plasseringen, grensene medregnet. |
| `piece_count` | `i32` | nei | Antall deler i den endelige strukturstarten. |

## plugin_broadcast

En systemmelding fra et programtillegg er klar ved barrieren. Krever `broadcast_filter`. Ved avbrudd mottar verken spillerne eller konsollen meldingen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `plugin` | `str` | nei | ID-en til tillegget som sendte kunngjøringen. Tillegget mottar også sine egne kunngjøringer. |
| `message` | `text` | ja | Tekstkomponenten som skal sendes. |
| `permission` | `str` | nei | Den opprinnelige rettighetsnoden, eller en tom streng for alle. |
| `players` | [`list:handle:player`](README.md#handles) | nei | Tilkoblede spillere med rettigheten, i rekkefølgen de ble med. Ingen behandler kan legge til spillere. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Hopp over disse spillerne. Den nye listen erstatter tidligere unntak. Ukjente og gjentatte handles har ingen virkning. Valgfritt. |
| `console` | `bool` | ja | Om konsollen skal få en kopi. Starter som sann. |

## service_change

En annen plugin begynte eller sluttet å eksportere en tjeneste. Krever `events` og `messaging`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | nei | `services` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `plugin` | `str` | nei | ID-en til pluginen som eksporterer tjenesten. |
| `name` | `str` | nei | Tjenestens offentlige navn uten prefikset `live:`. |
| `version` | `str` | nei | Den eksporterte versjonen uten byggmetadata. |
| `reason` | `str` | nei | `export` legger til en registrering. Varslene `reload`, `unload`, `faults` og `budget` fjerner en registrering. |

## terrain_result

Sender resultatene til plugininstansen som ba om dem. Hver rad beskriver en tidligere sjekk. Sjekk chunken på nytt før bruk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `request` | `i64` | nei | Det positive nummeret `terrain_request_batch` returnerer. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen det ble spurt om. Handlet kan ha utløpt. |
| `chunks` | `nbt` | nei | I samme rekkefølge som i forespørselen, med duplikater. Hver sammensatte tagg inneholder chunkkoordinatene `x` og `z`, serverens `tick` og en `status` som er `ready`, `expired` eller `closed`. `tick` er tidspunktet for sjekken slik `server_tick` oppgir det. Senere versjoner kan legge til flere statuser. |

## player_profile_result

Resultat til instansen av pluginen som spurte. Krever `net_http`. Leveringen stopper når pluginen lastes på nytt eller deaktiveres. Pågående tjenestekall beholder plassen til serveren har hentet svarene.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `request` | `i64` | nei | Det positive nummeret som oppslaget ga tilbake. Hvis en kommando svarer med en feil, forkaster serveren oppslagene kommandoen la i kø. |
| `cached` | `bool` | nei | Treff i det delte mellomlageret for profiler, som har begrenset plass. Lagrede negative svar teller også. |
| `status` | `i32` | nei | `ok` ved treff, `not_found` hvis ingen konto passer eller et oppslag bare i mellomlageret ikke finner noe, `io_error` hvis kontotjenestene sviktet eller har pause etter feil, `budget_exceeded` hvis profilen er for stor. |
| `profile` | `nbt` | nei | UUID, navn og egenskaper med eventuelle signaturer. Serveren kan gruppere egenskapene etter navn når den lager hendelsen. Valgfritt. |

## portal_exit

Utløses én gang for entiteten som går gjennom portalen når landingsstedet og hastigheten er kjent, etter `portal_use` og eventuelle endringer i `player_teleport`. Filteret velger denne entiteten. Reisen kan fortsatt mislykkes. Du trenger `world_write` for å angi eller fjerne `velocity`. Hendelsen kan ikke avbrytes. Avbryt `portal_use` for å stoppe en reise.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som reiser, i verdenen den drar fra. Alt annet enn spillere leser du med `entity_snapshot`. NBT-en kan ikke leses her, og på vei til en annen verden gir de andre kallene `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | nei | Verdenen den forlater. |
| `to` | [`handle:world`](README.md#handles) | nei | Målverdenen etter eventuelle endringer. |
| `portal` | `str` | nei | Den opprinnelige ruten, `nether`, `end` eller `gateway`. |
| `destination` | `vec3` | nei | De endelige koordinatene for landingen i `to`. |
| `before` | `vec3` | nei | Bevegelsen som brukes i beregningen. For en spiller er det den siste bevegelsen serveren kjenner til. Et kjøretøy kan bruke førerens bevegelse. Den kan avvike fra den lagrede hastigheten. |
| `proposed` | `vec3` | nei | Den vanlige absolutte hastigheten etter en eventuell dreining eller nullstilling, i blokker per tick. Den kan være utenfor det `velocity` godtar. |
| `velocity` | `vec3` | ja | Absolutt hastighet for denne reisen. Feltet mangler i utgangspunktet. Hver komponent må være endelig og ligge mellom -10 og 10 blokker per tick, med begge grensene inkludert. Selv verdien i `proposed` gir absolutt hastighet når du angir den. Fjern feltet for å beholde de vanlige relative flaggene. Valgfritt. |

## player_drop_result

Resultatet av kastet som ble lagt i kø. Krever `world_write`. Bare plugininstansen som ba om kastet, får resultatet, og bare mens både den og spillerens økt fortsatt er aktive. Mislykkes kommandoen, forkastes forespørselen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som kjørte kommandoen. |
| `request` | `i64` | nei | Tallet som ble sendt med kallet. |
| `slot` | `i32` | nei | Plassen gjenstandene kom fra, eller -1 hvis pluginen oppga stabelen. |
| `removed` | `i32` | nei | Antallet som ble tatt ut av inventaret. Null hvis kastet ble avvist eller pluginen oppga stabelen. |
| `emitted` | `i32` | nei | Antallet som dukket opp i verden etter eventuelle endringer. Null hvis kastet ble avvist. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den nye gjenstandsentiteten, bare hvis kastet lyktes. Valgfritt. |
| `reason` | `str` | nei | `dropped` hvis kastet lyktes, `denied` hvis det ble avvist, eller `changed` hvis forutsetningene ikke lenger var oppfylt. |

## player_bed_enter

En spiller er i ferd med å sovne i en seng, etter at alle sjekker er bestått. Spawnpunktet er allerede satt. Avbryter du, forblir spilleren våken og får ingen melding.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen sengen står i. |
| `pos` | `block_pos` | nei | Hodeenden av sengen. |

## player_bed_leave

En spiller har stått opp av sengen om morgenen, med knappen, på grunn av et treff eller en teleportering. Forlater spilleren serveren i søvne, utløses bare `player_quit`. Vekkes spilleren av et live-kall fra en plugin, utløses ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen sengen står i. |
| `pos` | `block_pos` | nei | Hodeenden av sengen. En halmseng er allerede borte. |

## player_game_mode_change

Spillmodusen til en spiller er i ferd med å endres til en annen. Avbryter du, beholder spilleren den gamle. En endring gjort av en handler for denne hendelsen utløser den ikke på nytt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `old` | [`enum:GameMode`](types.md#gamemode) | nei | Modusen spilleren er i. |
| `new` | [`enum:GameMode`](types.md#gamemode) | nei | Modusen spilleren skal over i. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | nei | Hvorfor den endres. Senere versjoner kan legge til flere. |

## player_sign_change

En spiller er ferdig med å skrive på et skilt de kan redigere. Avbryter du, blir skiltet som før, og spilleren må åpne det på nytt for å skrive.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen skiltet står i. |
| `pos` | `block_pos` | nei | Blokkposisjonen til skiltet. |
| `front` | `bool` | nei | Sann for forsiden av skiltet og usann for baksiden. |
| `lines` | `list:str` | ja | De fire linjene som ren tekst, før tekstfilteret. En liste som settes her, må ha fire linjer, hver på høyst 384 UTF-16-enheter og uten kontrolltegn eller `§`. En endret linje filtreres ikke. |

## player_book_edit

En spiller lagrer eller signerer en bok og fjærpenn de holder. Avbryter du, blir boken som før, og spilleren ser det. Det en handler endrer i inventaret, skjer etter at boken er lagret.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `slot` | `i32` | nei | Inventarplassen boken ligger i, 0 til 8 eller 40 for sekundærhånden. |
| `pages` | `list:str` | ja | Sidene som ren tekst, før tekstfilteret. Høyst 100, hver på høyst 1024 UTF-16-enheter. En endret side filtreres ikke. |
| `title` | `str` | ja | Tittelen, bare ved signering. Den kan endres til en annen på 1 til 32 UTF-16-enheter, men ikke legges til eller utelates. Valgfritt. |

## player_custom_click

Klienten til en spiller sendte en egendefinert klikkhandling, fra en `custom`-klikkhendelse i en tekst eller en dialogknapp. En klient kan når som helst sende hvilken som helst ID og hvilket som helst innhold, så kontroller begge. Knapper i en `dialog` fra `virtual_create` utløser den ikke, for svaret går til dialogens egen handler.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `action` | `str` | nei | ID-en til handlingen, for eksempel `shop:buy`. |
| `payload` | `nbt` | nei | Det som fulgte med. Det kan være en hvilken som helst NBT-tagg, ikke bare en compound. Valgfritt. |

## player_trade

En spiller er i ferd med å gjøre en byttehandel med en landsbyboer eller en omreisende handelsmann. Hendelsen utløses én gang per handel, før noe er betalt, og bare hvis handelen ville gått gjennom. Skift+klikk og Ctrl+Q gjør én handel om gangen. Avbryter du en, stopper klikket, og handlene før den blir stående. Ingen felter kan endres. Handelen faller også bort hvis en handler endrer tilbudene til handelsmannen eller inventaret, markøren, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. Å drepe spilleren eller fjerne handelsmannen skjer først når hele klikket er ferdig, så avbryt også.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Landsbyboeren eller den omreisende handelsmannen. |
| `offer` | `i32` | nei | Tilbudets plass i listen til handelsmannen, fra null. |
| `cost` | `item` | nei | Det denne handelen tar av den første varen den krever, med eventuell rabatt. |
| `second_cost` | `item` | nei | Det den tar av den andre varen, hvis den krever en. Valgfritt. |
| `result` | `item` | nei | Det handelen gir. |
| `batch` | `i32` | nei | Handelens nummer i dette klikket, fra én. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. |
| `button` | `i32` | nei | Museknappen eller hurtigtasten. |

## player_station_take

En spiller er i ferd med å ta resultatet fra en steinkutter, en vevstol eller et kartbord. Hendelsen utløses én gang per uttak, før noe er brukt opp, og bare hvis uttaket ville gått gjennom. Skift+klikk, Ctrl+Q og dobbeltklikk tar ett resultat om gangen. Avbryter du et uttak, stopper klikket, og uttakene før det blir stående. Ingen felter kan endres. Uttaket faller også bort hvis en handler endrer det som er valgt i menyen, eller inventaret, markøren, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. Å drepe spilleren eller fjerne blokken skjer først når hele klikket er ferdig, så avbryt også. Menyer fra `inventory_open_virtual` utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken i verdenen til spilleren. Utelates for en meny som ble åpnet uten en blokk. Valgfritt. |
| `station` | [`enum:Station`](types.md#station) | nei | Hvilken blokk det er. Senere versjoner kan legge til flere. |
| `recipe` | `str` | nei | ID-en til oppskriften, bare for en steinkutter. Valgfritt. |
| `inputs` | `nbt` | nei | Hele stablene som ligger inne før dette uttaket, med plassnummer som nøkkel. En steinkutter har bare `0`. En vevstol har banneret i `0`, fargestoffet i `1` og et eventuelt mønster i `2`. Et kartbord har kartet i `0` og det som legges til, i `1`. Tomme plasser utelates. |
| `result` | `item` | nei | Resultatet slik menyen viser det. Et kart som forstørres eller låses, får den nye ID-en etter hendelsen. |
| `batch` | `i32` | nei | Uttakets nummer i dette klikket, fra én. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nei | Hva klikket gjør. |
| `button` | `i32` | nei | Museknappen eller hurtigtasten. |

## entity_tame

Et vesen er i ferd med å få en spiller som eier, fordi spilleren matet det eller fordi hesten de rir på gir etter. Hendelsen utløses før noe av dette skjer, og aldri for et forsøk som mislykkes. Avbryter du, blir det et mislykket forsøk: Maten er brukt opp, og en hest som ris, kaster av spilleren. Ingen felter kan endres. Ved mating skjer ingenting, og maten blir igjen, hvis en handler fjerner eller flytter vesenet, endrer utstyret dets, eller endrer gjenstanden i hånden, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. For en hest som ris, regnes det som å avbryte hvis en handler flytter spilleren eller hesten, fjerner hesten eller endrer utstyret dens. Den utløses ikke når en rev eller ozelot begynner å stole på en spiller, for unger som er født tamme, eller for kommandoer og det plugins gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som ville blitt eieren. |

## entity_breed

To vesener er i ferd med å få unger. Hendelsen utløses før ungen finnes og før noen av foreldrene endres, også for landsbyboere som har funnet en ledig seng, og for skilpadder, frosker og snusere, som legger egg. Avbryter du, blir det ingen unge, egg, erfaring eller fremskritt. Dyr er da ikke lenger forelsket og kan mates igjen med en gang. Landsbyboere oppfører seg som om de ikke fant noen seng, og maten de spiste, kommer ikke tilbake. Det regnes som å avbryte hvis en handler fjerner eller flytter en av foreldrene eller endrer utstyret dens. Ingen felter kan endres. Etterpå kommer `entity_spawn` med årsaken `breeding` for ungen. Avbryter du bare den, blir foreldrene som om de hadde fått ungen. Den utløses ikke for et spawn-egg brukt på et vesen, for egg som klekkes, eller når en allay eller shulker blir til to.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Forelderen som har turen sin nå. |
| `partner` | [`handle:entity`](README.md#handles) | nei | Den andre forelderen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som matet `entity`, ellers den som matet `partner`. Mangler hvis ingen av dem er pålogget, og for landsbyboere. Valgfritt. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nei | Entitetstypen til ungen, eller til det som kommer ut av eggene. |
| `egg` | `bool` | nei | Om de legger egg i stedet. |

## entity_shear

En saks er i ferd med å ta noe av et vesen: ull, sopp, et gresskar, blomsten til en kobbergolem, blokken i en svovelkube, eller en sal, et teppe, seletøy eller ulverustning. Hendelsen utløses både for spillere og for utskytere, før noe faller og før saksen slites. Avbryter du, blir vesenet og saksen som de var, og en utskyter klikker slik den gjør når den mislykkes. Ingen felter kan endres. Det samme skjer hvis en handler fjerner eller flytter vesenet, endrer utstyret dets, eller endrer gjenstanden i hånden, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. For en soppku følger `entity_convert` før noe faller. Den utløses ikke for et bånd som klippes, for bikuber eller for det plugins gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren med saksen. Valgfritt. |
| `pos` | `block_pos` | nei | Utskyteren, i verdenen til vesenet. Valgfritt. |
| `tool` | `item` | nei | Saksen. |
| `equipment` | `item` | nei | Det vesenet har på seg eller holder, som ville falt av. Mangler for ull, sopp og et gresskar. Valgfritt. |

## entity_convert

Et vesen er i ferd med å bli til en annen art. Ingenting av det nye finnes ennå. Avbryter du, blir det som det er, og en ventetid som gikk ut, starter helt på nytt, så en zombie i vann blir det ikke spurt om igjen før etter den. En zombielandsbyboer må kureres på nytt, og et rumpetroll begynner å vokse fra starten. En landsbyboer som drepes av en zombie, dør som av et hvilket som helst annet slag, lynet skader en gris eller landsbyboer som det skader andre, og en soppku blir ikke klippet. Det regnes som å avbryte hvis en handler fjerner eller flytter vesenet eller endrer utstyret dets. Annet en handler gjør med vesenet, som skade eller en effekt, kan komme etter at det er blitt til det nye og gå tapt, så avbryt også hvis det må telle. Ingen felter kan endres. Etterpå kommer `entity_spawn` med årsaken `conversion` for det nye. Den utløses ikke for slim som deler seg, for en kobbergolem som blir en statue, for vesener i en chunk som lastes, eller for det plugins gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet slik det er nå. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nei | Entitetstypen det blir til. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | nei | Årsaken. Senere versjoner kan legge til flere. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som klipper en soppku. Mangler ellers. Valgfritt. |

## block_form

En blokk skal dannes av seg selv: brostein, obsidian, basalt eller stein der lava møter noe, sprø is eller is av vann, et lag snø, eller betong av betongpulver. Hendelsen utløses før blokken endres, og ikke for en endring et beskyttet område avviser. Avbryter du, blir blokken som den er, og serveren kan spørre igjen neste gang blokken oppdateres. Det en spiller, en mob, en kommando eller en plugin plasserer, utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | Kjøretids-ID-en til blokktilstanden den har nå. |
| `result` | `u32` | ja | Kjøretids-ID-en til blokktilstanden den får. Den kan endres til en hvilken som helst blokk unntatt en væske og, når `state` er et betongpulver, et betongpulver. |

## player_initial_spawn

Før serveren laster inn området der spilleren skal starte. Velg verden og posisjon sammen. Serveren kontrollerer ikke fotfestet. Avbrudd kobler spilleren fra. Gjelder ikke ved varm omstart eller gjenoppstandelse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren er ennå ikke tilkoblet. Bare for rettighetssjekk. |
| `uuid` | `str` | nei | UUID med små bokstaver og bindestreker. |
| `name` | `str` | nei | Profilnavn. |
| `first_join` | `bool` | nei | Ingen lagrede data eller tidligere besøk. |
| `world` | [`handle:world`](README.md#handles) | ja | Innlastet målverden. |
| `at` | `vec3` | ja | Målposisjon. |
| `reason` | `text` | ja | Melding ved avbrudd. |

## player_admission

Etter konfigurasjon, rett før spilleren blir med. Målet ligger fast. Avbryt for å nekte adgang.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren er ennå ikke tilkoblet. Bare for rettighetssjekk. |
| `uuid` | `str` | nei | UUID med små bokstaver og bindestreker. |
| `name` | `str` | nei | Profilnavn. |
| `first_join` | `bool` | nei | Ingen lagrede data eller tidligere besøk. |
| `world` | [`handle:world`](README.md#handles) | nei | Innlastet målverden. |
| `at` | `vec3` | nei | Målposisjon. |
| `reason` | `text` | ja | Melding ved avbrudd. |

## player_advancement_criterion

Før et nytt kriterium tildeles utenfor et direktekall. Avbrudd lar fremdriften være uendret.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spiller. |
| `advancement` | `str` | nei | Fremdrifts-ID. |
| `criterion` | `str` | nei | Navn på kriteriet. |

## entity_leash

En spiller er i ferd med å binde en entitet til noe nytt: med et bånd brukt på et vesen eller en båt, ved å binde det de leier til et gjerde eller en annen entitet, eller ved å ta det tilbake fra et gjerde. Hendelsen utløses én gang for hver entitet, før et bånd brukes opp, en knute dukker opp eller båndet den alt har, løsner. Avbryter du, blir den entiteten som den var, og bruken slutter der hvis ingen er igjen å binde. Ingen felter kan endres. Ingenting bindes hvis en handler fjerner eller flytter en av dem eller det som skal holde dem, endrer utstyret deres, eller endrer gjenstanden i hånden, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. Den utløses ikke for lamaene til en omreisende handelsmann, for et vesen som blir til en annen art og beholder båndet, for et bånd som lastes med chunken sin, eller for kommandoer og det plugins gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet eller båten som bindes. |
| `holder` | [`handle:entity`](README.md#handles) | nei | Det som ville holdt den: en spiller, et vesen, en båt eller knuten på et gjerde. Mangler hvis gjerdet ikke har noen knute ennå. Valgfritt. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som gjør det. |
| `pos` | `block_pos` | nei | Gjerdet, i verdenen til entiteten. Mangler hvis den ikke bindes til et gjerde. Valgfritt. |

## entity_unleash

En entitet er i ferd med å komme av båndet og bli fri. Hendelsen utløses én gang for hver entitet, før et bånd faller og før en saks slites. Avbryter du, blir den på båndet, unntatt med årsaken `holder_gone`, der ingenting er igjen til å holde den og det å avbryte ikke gjør noe. Med `distance` trekkes den så tilbake, og hendelsen utløses ikke igjen før entiteten har vært innen rekkevidde. Med `boarding` utløses den i det neste ticket til vesenet, når det alt sitter på, og avbryter du, sitter det på med båndet på. Beholdes alle båndene, slites ikke saksen, og en utskyter klikker slik den gjør når den mislykkes, men en fyrverkerirakett brukes som vanlig. Ingen felter kan endres. Når det er en spiller eller en utskyter som gjør det, løsner ingenting hvis en handler fjerner eller flytter en av entitetene, endrer utstyret dens, eller endrer gjenstanden i hånden, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. Den utløses ikke for en entitet som bindes til noe nytt, for det er `entity_leash`, for en som dør, fjernes, havner i en bøtte eller en bikube, bytter verden eller blir til en annen art, eller for kommandoer og det plugins gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet eller båten på båndet. |
| `holder` | [`handle:entity`](README.md#handles) | nei | Det som holder den: en spiller, et vesen, en båt eller knuten på et gjerde. Mangler med årsaken `holder_gone`. Valgfritt. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | nei | Årsaken. Senere versjoner kan legge til flere. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som gjør det. Mangler hvis ingen spiller gjør det. Valgfritt. |
| `pos` | `block_pos` | nei | Utskyteren som klipper det, i verdenen til entiteten. Valgfritt. |

## entity_equip

Et vesen er i ferd med å ta på seg en ny gjenstand eller ta den i hånden: en det plukker opp fra bakken, en det får av en spiller, eller en fra en utskyter. Hendelsen utløses før noe bytter hender. Den samme gjenstanden med annen slitasje er også en ny. Avbryter du, blir vesenet som det var. En gjenstand på bakken blir liggende, og vesenet lar den være i 30 sekunder. En spiller beholder gjenstanden, og en utskyter klikker slik den gjør når den mislykkes. Ingen felter kan endres. Det samme skjer hvis en handler fjerner eller flytter vesenet, endrer utstyret dets, fjerner gjenstanden på bakken, eller endrer gjenstanden i hånden, inventaret, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren. Den utløses ikke for det et vesen dukker opp eller lastes med, for nytt antall av samme gjenstand, for det som tas av, eller for det et vesen lager, flytter eller bruker opp selv. Den utløses heller ikke for det som havner i inventaret til en landsbyboer eller allay, for spillere, rustningsstativer og utstillingsdukker, eller for kommandoer og det plugins gjør. En blokk som en spiller gir en svovelkube, utløser `sulfur_cube_swallow` i stedet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet. |
| `slot` | `str` | nei | Utstyrsplassen, for eksempel mainhand eller chest. |
| `old` | `item` | nei | Det som er på plassen nå. Mangler hvis den er tom. Valgfritt. |
| `item` | `item` | nei | Det som havner på plassen. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | nei | Hvordan vesenet får det. Senere versjoner kan legge til flere. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som gir det. Mangler hvis ingen spiller gjør det. Valgfritt. |
| `pos` | `block_pos` | nei | Utskyteren, i verdenen til vesenet. Valgfritt. |
