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

En klient pinget serveren fra serverlisten. Endrer du feltene, endres svaret, og siden 1.193 lukker avbryting tilkoblingen uten svar.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen som sendte pinget. |
| `protocol` | `u32` | ja | Protokollversjonen klienten oppga. |
| `motd` | `text` | ja | Dagens melding. |
| `online` | `i32` | ja | Antall spillere som vises. |
| `max_players` | `i32` | ja | Maksimalt antall som vises. |
| `version_name` | `str` | ja | Versjonsnavnet som vises. |
| `sample` | `list:str` | ja | Navnene en klient viser under pekeren på spillertallet. De første 100 sendes, på opptil 256 byte hver. |
| `hide_players` | `bool` | ja | Om tallene og navnene skal utelates, slik at klientene viser `???`. |
| `icon` | `str` | ja | Et ikon som vises i stedet for serverens eget: en PNG på 64 × 64 i base64. Det utelates til en behandler gir et. Et tomt viser ingen, og et som ikke er base64 eller er over 64 KiB, endrer ingenting. Valgfritt. |
| `contact` | `str` | ja | Hvordan man når dem som driver serveren, `status-contact-details` i `server.properties`. Tom for ingen, og en på over 1 KiB endrer ingenting. Lagt til i Calcite 1.193. |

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
| `to_player` | `bool` | ja | Sendes aldri. Sett den til true for at meldingen også skal gå til spilleren som kom inn, som ellers ikke får den, som i vanilla. Siden 1.193. Valgfritt. |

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
| `kicked` | `bool` | nei | Om spilleren forlater spillet fordi noen kastet ut spilleren. Utelates ellers. Siden 1.193. Valgfritt. |

## player_kick

En spiller er i ferd med å bli kicket. Avbryter du, får spilleren bli.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `reason` | `text` | ja | Grunnen spilleren får se. |
| `by_plugin` | `bool` | nei | Om en plugin ba om det med `player_kick`, og ikke `/kick`. Siden 1.193. |
| `leave_message` | `text` | ja | Det alle andre får beskjed om når spilleren forlater spillet. Mens en plugin som følger Paper kjører, er navnet i den uten noe å klikke på, som der. Utelates det, får ingen beskjed. Siden 1.193. Valgfritt. |
| `cause` | `str` | nei | Hvorfor: `command` for `/kick`, `plugin`, `ban` for `/ban`, `ip_ban` for `/ban-ip`, `whitelist` når de ikke står på en hviteliste som håndheves, `idle` når de ikke har gjort noe på for lenge, eller `flying`, når serveren kaster ut noen som svever for lenge. Alle unntatt de to første kommer bare mens en plugin med `whole_world` er lastet. Siden 1.193. Valgfritt. |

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
| `gateway` | `block_pos` | nei | Ende-porten som sender dem, i verdenen de er i. Sendes av verter fra 1.193. Valgfritt. |
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se, i grader. Med `facing` i `/tp` snur de seg først når de er framme, så da er det veien de ser før det. Sendes av verter fra 1.193. Valgfritt. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned de kommer til å se, i grader. Sendes av verter fra 1.193. Valgfritt. |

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
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se. Siden 1.193. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned. Siden 1.193. |
| `kind` | `str` | nei | Hva de kommer tilbake ved: `bed`, `anchor`, `forced` for et sted en kommando eller en plugin ga dem, eller `world`. Siden 1.193. |
| `missing` | `bool` | nei | Om sengen eller ankeret deres er borte. Siden 1.193. |
| `ends` | `bool` | nei | Om de kommer fra rulleteksten i Enden og ikke fra døden. Siden 1.193. |
| `asked` | `bool` | nei | Om det er en plugin som får spilleren til å gjenoppstå, og ikke klienten. Siden 1.193. |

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
| `shown` | `nbt` | ja | Det som vises i stedet for teksten, som likevel sendes med slik avsenderen signerte den. `lines` er en liste med compounds med `to`, en liste med handles til spillere, og `text`, en tekstkomponent. Med `whole` lik 1 er `text` hele linjen, ellers det som kommer etter navnet på avsenderen. `console` er tekstkomponenten konsollen får. En tom logges ikke. Den som ikke står i noen linje, får meldingen som den er. Siden 1.193. Valgfritt. |
| `by_plugin` | `bool` | nei | Om en plugin fikk spilleren til å si det. Utelates når spilleren skrev det selv. Valgfritt. |

## command_preprocess

En kommando skal kjøres fra en spiller i spillerens region eller fra konsollen ved barrieren. Å endre `command` for konsollen krever `console` og gir ellers `missing_capability`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som sendte kommandoen. Utelates for konsollen. Valgfritt. |
| `command` | `str` | ja | Kommandoen uten den `/`-en en spiller taster inn. En som er endret til å begynne med `/`, kjøres bare hvis en plugin har en kommando med det navnet, for eksempel `//set`. Ellers forkastes den. |
| `rcon` | `bool` | nei | Om den kom over RCON. Utelates ellers. Valgfritt. |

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
| `at` | `vec3` | nei | Hvor på blokken vedkommende klikket, som et sted i verdenen. Siden 1.193. |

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
| `at` | `vec3` | nei | Hvor på entiteten vedkommende klikket, målt fra føttene dens. Siden 1.193. |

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
| `drop_data` | `list:nbt` | ja | Det et plugin har gitt itementitetene som faller, én compound for hver i `drops`, i samme rekkefølge. Hver flettes inn i sitt item når det kommer til verden, slik `nbt` i `item_drop` gjør, og itemet får dens `UUID`. Mangler til et plugin setter det. En liste med en annen lengde enn `drops` gjør ingenting. Lagt til i Calcite 1.193. Valgfritt. |
| `stays` | `bool` | nei | Om blokken blir stående uansett hva som skjer med hendelsen, som en kommandoblokk for en spiller uten tillatelse. Bare plugins laget for Paper får vite om det; utelates ellers. Siden 1.193. Valgfritt. |
| `told` | `bool` | nei | Om det bare gjelder det som faller, fordi pluginen vet om ødeleggelsen allerede: Den fikk spilleren til å ødelegge blokken med `break_block`, eller hendelsen kommer en gang til slik `drops_later` ba om. Utelates ellers. Siden 1.193. Valgfritt. |
| `drops_later` | `i32` | ja | Er 1 når plugins med `follows = "paper"` kan få vite senere hva som faller. Setter en av dem 2, får alle disse hendelsen en gang til, med `told`, når blokken er borte og verktøyet er slitt. Da er `drops` det som er i ferd med å falle. Med 0 får ingen vite det, og sammen med `told` gjør 0 at ingen items faller. Utelates ellers. Siden 1.193. Valgfritt. |
| `data` | `nbt` | nei | Blokkentiteten slik den var, når hendelsen kommer en gang til slik `drops_later` ba om. Utelates ellers. Siden 1.193. Valgfritt. |

## block_place

En spiller er i ferd med å plassere en blokk. Hendelsen utløses før serveren setter blokken eller bruker itemet. Avbryter du, er verdenen og stabelen i hånden uendret. En plugin med `follows = "paper"` får den også når en spiller endrer en blokk ved å bruke et item på den, som når et lys tennes. Ingen andre plugins får den da.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Hvor blokken ble plassert. |
| `state` | `u32` | ja | Blokktilstandens kjøretids-ID. |
| `against` | `block_pos` | nei | Blokken den ble plassert mot. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder blokken. Siden 1.193. |
| `data` | `nbt` | ja | Det blokkentiteten kommer til å ha, slik gjenstanden gir den det og slik `block_entity_nbt_read` ville vist det. Mangler for en blokk uten en. Det en behandler setter, får den når blokken er plassert. `id`, `x`, `y` og `z` kan ikke endres. Siden 1.193. Valgfritt. |

## item_drop

En spiller er i ferd med å kaste et item. Avbryter du, blir det der det var. I creative lager kastet et nytt item, så et avbrudd legger ingenting i inventaret. Når det kastes fra hånden, finner en plugin med `follows = "paper"` itemet allerede ute av plassen sin. Det den legger der, blir, og itemet faller likevel eller havner på en annen plass ved avbrudd. Andre plugins finner plassen som den var. Det er likt når noe kastes fra et vindu, men bare så lenge ingen annen plugin lytter til denne hendelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | ja | Stabelen som ble kastet. |
| `uuid` | `str` | nei | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Valgfritt. |
| `entity_id` | `i32` | nei | Nummeret klientene kommer til å kjenne den under. Valgfritt. |
| `nbt` | `nbt` | ja | Det den enheten kommer til å lagre, slik `entity_nbt_read` ville gitt det, men uten stabelen. Endringer flettes inn i den når den kommer til verden. `id`, `UUID` og `Pos` kan ikke endres. Valgfritt. |
| `spawns` | `bool` | ja | Sett til usann for å la stabelen forsvinne: den går ut av inventaret, og ingenting kommer til verden. Avbryting går foran. Valgfritt. |

## item_pickup

En spiller er i ferd med å plukke opp en itementitet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Itementiteten. |
| `item` | `item` | ja | Stabelen til entiteten. En annen som settes her, plukkes opp i stedet. Kan endres siden 1.193. |
| `remaining` | `i32` | nei | Hvor mange gjenstander som ville blitt liggende på bakken med inventaret slik det var før hendelsen ble behandlet. Fra 1.108. |
| `show_pickup` | `bool` | ja | Om alle som følger gjenstanden skal få animasjonen når hele stabelen plukkes opp. Starter som true. Klienter spiller lyden av at den plukkes opp, sammen med animasjonen. Fra 1.108. |

## item_consumed

En spiller har spist eller drukket ferdig. Avbryter du, beholder spilleren itemet og får ingen effekt. En plugin med `follows = "paper"` får den også når en spiller har brukt en børste, en kikkert, et bukkehorn eller en bylt så lenge det går an om gangen. Ingen andre plugins får den da.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | ja | Stabelen. En annen spises i stedet, og det som er igjen av den, havner i hånden. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden den er i. Valgfritt. |
| `replacement` | `item` | ja | Det som er i den hånden etterpå, hvis det skal være noe annet enn vanlig. Valgfritt. |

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
| `menu` | `i64` | nei | Tallet til menyen, slik `menu_info` gir det. Valgfritt. |
| `accepts` | `bool` | nei | Om plassen tar imot det klikket ville lagt der: det på pekeren eller, ved et bytte, det i den andre plassen. Utelates utenfor vinduet. Valgfritt. |
| `gives` | `bool` | nei | Om spilleren kan ta det som ligger i plassen. Valgfritt. |
| `most` | `i32` | nei | Hvor mange av det klikket ville lagt der, plassen har rom til. Valgfritt. |
| `clicked` | `item` | nei | Det som lå i plassen ved klikket. Utelates hvis den var tom. En håndterer som kjørte tidligere, kan ha lagt noe annet der siden. Lagt til i Calcite 1.193. Valgfritt. |
| `info` | `nbt` | nei | Det `menu_info` sa om menyen ved klikket. En håndterer som kjørte tidligere, kan ha lukket den siden. Lagt til i Calcite 1.193. Valgfritt. |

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
| `info` | `nbt` | nei | Det `menu_info` kommer til å si om menyen, utelatt for en virtuell. Valgfritt. |
| `title` | `text` | ja | Tittelen spilleren ser. Bare en plugin med `api_version` 1.193 eller nyere kan endre den. Valgfritt. |

## container_close

En spiller lukket en beholder.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nei | Beholderens inventar. |
| `info` | `nbt` | nei | Det `menu_info` sa om menyen. Valgfritt. |
| `reason` | `str` | nei | Hvorfor den ble lukket: `player`, `open_new` for en annen meny, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` eller `unknown`. Valgfritt. |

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
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.193. Valgfritt. |
| `guards` | `nbt` | nei | Det som beskytter den, hver del en double som mangler når den ikke gjør noe. Det som fortsatt skal trekkes fra `amount`, i denne rekkefølgen: `shield`, delen et hevet skjold tar, `armor` og `toughness`, poengene, `resistance` og `enchantments`, delen hver av dem tar, og `absorption`, poengene. Det som allerede er med i `amount`: `last`, det forrige treff dekker, `cold`, hvor mye mer kulde skader den, og `hat`, delen hjelmen tar. Lagt til i Calcite 1.193. Valgfritt. |
| `final` | `f32` | ja | Sendes aldri. Sett det for å få trukket fra akkurat så mye, uansett beskyttelse, men absorpsjon tar fortsatt sin del først. Et endelig tall på minst 0. Lagt til i Calcite 1.193. Valgfritt. |
| `critical` | `bool` | nei | Om det er et kritisk treff fra en spiller. Lagt til i Calcite 1.193. Valgfritt. |
| `sweep` | `bool` | nei | Om en spillers sveipeangrep når den ved siden av den som ble truffet. Lagt til i Calcite 1.193. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `attacker`, for eksempel pilen. Sendes av verter fra 1.193. Valgfritt. |

## entity_death

En mob er i ferd med å dø. Hvis hendelsen avbrytes, lever den videre med `revive` i helse, og ingenting slippes (lagt til i Calcite 1.193). Da har den som drepte moben alt fått æren, og en raider har forlatt raidet sitt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | ja | `core` |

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
| `revive` | `f32` | ja | Helsen den sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste den kan ha. Mangler feltet, får den full helse. Lagt til i Calcite 1.193. Valgfritt. |
| `sound` | `str` | ja | ID-en til lyden den dør med, for eksempel `minecraft:entity.zombie.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_category` | `str` | ja | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `hostile`. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_volume` | `f32` | ja | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_pitch` | `f32` | ja | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.193. Valgfritt. |
| `by` | [`handle:entity`](README.md#handles) | nei | Den som forårsaket den dødelige skaden, spiller eller ikke, hvis kjent. Lagt til i Calcite 1.193. Valgfritt. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nei | Det som påførte den, for eksempel pilen eller TNT-en, hvis kjent. Det samme som `by` hvis den som forårsaket skaden, gjorde det selv. Lagt til i Calcite 1.193. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.193. Valgfritt. |

## entity_heal

En spiller eller en mob er i ferd med å få tilbake helse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `amount` | `f32` | ja | Helsepoeng, endelig og minst 0. |
| `reason` | `str` | nei | Årsaken: `eating`, `peaceful`, `regen`, `magic`, `wither` eller `plugin`. |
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
| `cause` | `str` | nei | Hvordan effekten ble gitt. Verdien er `drink`, `consume`, `splash`, `cloud`, `arrow` eller `plugin`, det siste for det en plugin gir en mob med `told` i sin `entity_act`. |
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
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den blokken. Lagt til i Calcite 1.193. Valgfritt. |

## explosion

En eksplosjon skal ødelegge blokker og skade entiteter. Avbrytes den, stoppes alt, også lyden. En creeper som får eksplosjonen sin avbrutt, blir stående og er ikke tent lenger. En håndterer kan ta blokker ut av `blocks`; de den legger til, ignoreres. Endres `power`, regnes blokkene ut på nytt, og `blocks` ignoreres. `world_guards_set` holder eksplosjoner unna et sted uten et kall.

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
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Tent TNT og enderkrystaller er borte da. Sendes av verter fra 1.193. Valgfritt. |
| `uuid` | `str` | nei | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Sendes av verter fra 1.193. Valgfritt. |
| `fire` | `bool` | ja | Om den etterlater ild der den ødelegger blokker. Sendes av verter fra 1.193. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.193. Valgfritt. |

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
| `to` | [`handle:world`](README.md#handles) | ja | Verdenen den skal til. Den kan endres for en Nether-portal, og når en spiller går gjennom en Ende-portal. Ellers svarer endringen `denied`. Bare en spiller kan ledes innenfor verdenen de er i: en annen entitet blir der den er. |
| `entry` | `block_pos` | nei | Portalblokken i `from` som startet reisen. For en tilskuer er det blokken de klikket på. Fra 1.115. |
| `gateway_exact` | `bool` | nei | Bare for en End-port. Angir om porten bruker den nøyaktige blokken den er knyttet til. Valgfritt. |
| `gateway_link` | `block_pos` | nei | Den lagrede utgangsblokken, hvis den finnes. Søket kan velge et annet landingssted. Valgfritt. |
| `gateway_destination` | `vec3` | ja | Nøyaktig landingssted for denne reisen i samme verden. Krever `world_write`. Valgfritt. |
| `kind` | `str` | nei | Hva slags: `nether`, `end` eller `gateway`. Sendes av verter fra 1.193. Valgfritt. |
| `at` | `vec3` | ja | Hvor den sender dem, før en utgang er funnet der. Kan endres for en Nether-portal, og når en spiller går gjennom en Ende-portal, som da sender dem til akkurat det stedet. Sendes av verter fra 1.193. Valgfritt. |
| `search_radius` | `i32` | ja | Hvor langt unna den leter etter en portal der, i blokker, høyst 256. Bare for en Nether-portal, siden 1.193. Valgfritt. |
| `creates` | `bool` | ja | Om det bygges en portal når ingen finnes. Uten en går de ingen steder. Bare for en Nether-portal, siden 1.193. Valgfritt. |
| `creation_radius` | `i32` | ja | Hvor langt unna den leter etter plass til å bygge en, høyst 64. Bare for en Nether-portal, siden 1.193. Valgfritt. |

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
| `x` | `i32` | nei | X-en dens, i chunker. Sendes av verter fra 1.193. Valgfritt. |
| `z` | `i32` | nei | Z-en dens, i chunker. Sendes av verter fra 1.193. Valgfritt. |

## chunk_unload

En chunk skal lastes ut.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nei | Chunken. |
| `x` | `i32` | nei | X-en dens, i chunker. Sendes av verter fra 1.193. Valgfritt. |
| `z` | `i32` | nei | Z-en dens, i chunker. Sendes av verter fra 1.193. Valgfritt. |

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
| `was_raining` | `bool` | nei | Om det regnet før. Sendes av verter fra 1.193. Valgfritt. |
| `was_thundering` | `bool` | nei | Om det tordnet før. Sendes av verter fra 1.193. Valgfritt. |
| `cause` | `i32` | nei | Hva som endrer det: 0 for været selv, 1 for en natt noen sov gjennom, 2 for en plugin og 3 for en kommando. Sendes av verter fra 1.193. Valgfritt. |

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
| `took` | `i64` | nei | Hvor lenge ticken har vart til nå, i nanosekunder. Lagt til i Calcite 1.193. |
| `left` | `i64` | nei | Hvor lenge det er til neste tick skal starte, i nanosekunder. Under 0 hvis den er forsinket. Lagt til i Calcite 1.193. |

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

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen, der en plugin laget for Paper fikk lagret bare denne. Bare andre plugins med `follows = "paper"` får vite om det. Utelates når det er alle verdenene. Valgfritt. |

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

En klient logget inn, og serveren sjekket utestengelser, hvitelisten og om det var plass. Hvis serveren avviser klienten, starter hendelsen som avbrutt med serverens begrunnelse. Avbryter du, avvises klienten med angitt grunn. Opphever du avbrytelsen, slipper klienten gjennom den aktuelle kontrollen. De øvrige kontrollene gjelder fortsatt. Serveren står stille for behandlerne, så de kan spørre en database eller nettet og vente på svaret med `async_wait`. Ingen annen hendelse i en innlogging tillater det.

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
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `address` | `str` | nei | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nei | Om klienten kom via en overføring. |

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
| `from` | `i32` | ja | Hvor den delen begynner i `command`, talt i UTF-16-enheter. Den holdes innenfor kommandoen. Lagt til i Calcite 1.193. |
| `length` | `i32` | ja | Hvor lang den delen er, i UTF-16-enheter. Lagt til i Calcite 1.193. |
| `tooltips` | `list:nbt` | ja | Det klienten viser om et forslag under pekeren: en liste med compounds, hver med forslaget som `text` og en tekstkomponent som `tooltip`. Forslag uten slik tekst er ikke med. Lagt til i Calcite 1.193. |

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

En spiller er i ferd med å dø. Hendelsen kommer før noen får vite det og før noe slippes. Hvis den avbrytes, lever spilleren videre med `revive` i helse, og resten av døden skjer ikke (lagt til i Calcite 1.193). Når `keepInventory` er på eller spilleren er i spectator, er `drops` tom og `xp` lik 0. Items med Curse of Vanishing og egne loot tables er ikke med i `drops`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | ja | `core` |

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
| `message` | `text` | ja | Det alle får vite, og som dødsskjermen viser. Mangler feltet, får ingen vite noe, og skjermen gir ingen grunn. Lagt til i Calcite 1.193. Valgfritt. |
| `screen_message` | `text` | ja | Det dødsskjermen viser i stedet for `message`. Lagt til i Calcite 1.193. Valgfritt. |
| `show_messages` | `bool` | ja | Om `message` vises i det hele tatt, slik `showDeathMessages` sier hvis ingen håndterer endrer det. Lagt til i Calcite 1.193. Valgfritt. |
| `keep_inventory` | `bool` | ja | Om spilleren beholder det de bærer, slik `keepInventory` sier hvis ingen håndterer endrer det. `drops` slippes uansett. Lagt til i Calcite 1.193. Valgfritt. |
| `keep_level` | `bool` | ja | Om spilleren beholder erfaringen sin, slik `keepInventory` sier hvis ingen håndterer endrer det. `xp` slippes uansett. Lagt til i Calcite 1.193. Valgfritt. |
| `keep_items` | `list:item` | ja | Items spilleren sitter igjen med når de mister resten. Ta dem ut av `drops`, ellers blir det to av hver. Lagt til i Calcite 1.193. Valgfritt. |
| `respawn_xp` | `i32` | ja | Erfaringspoeng spilleren får når de respawner, med mindre `keep_level` er på. Lagt til i Calcite 1.193. Valgfritt. |
| `respawn_level` | `i32` | ja | Nivået spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.193. Valgfritt. |
| `respawn_total_xp` | `i32` | ja | Den samlede erfaringen spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.193. Valgfritt. |
| `revive` | `f32` | ja | Helsen spilleren sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste de kan ha. Mangler feltet, får de full helse. Lagt til i Calcite 1.193. Valgfritt. |
| `sound` | `str` | ja | ID-en til lyden andre hører når spilleren dør, for eksempel `minecraft:entity.player.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_category` | `str` | ja | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `player`. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_volume` | `f32` | ja | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.193. Valgfritt. |
| `sound_pitch` | `f32` | ja | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.193. Valgfritt. |
| `by` | [`handle:entity`](README.md#handles) | nei | Den som forårsaket den dødelige skaden, spiller eller ikke, hvis kjent. Lagt til i Calcite 1.193. Valgfritt. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nei | Det som påførte den, for eksempel pilen eller TNT-en, hvis kjent. Det samme som `by` hvis den som forårsaket skaden, gjorde det selv. Lagt til i Calcite 1.193. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.193. Valgfritt. |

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
| `block` | `block_pos` | nei | Blokken spilleren ser på, hvis en er innen rekkevidde og ingen entitet er foran den. Siden 1.193. Valgfritt. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den spilleren ser på. Siden 1.193. Valgfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten vedkommende ser på, hvis en er innen rekkevidde og ingen blokk er foran den. Siden 1.193. Valgfritt. |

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
| `fuel` | `i32` | nei | Hvor mange brygg til brenselet holder til. |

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
| `block` | `block_pos` | nei | Blokken innen rekkevidde som vedkommende ser på, bak en eventuell entitet. Siden 1.193. Valgfritt. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den som vedkommende ser på. Siden 1.193. Valgfritt. |
| `at` | `vec3` | nei | Hvor på den vedkommende ser, som et sted i verdenen. Siden 1.193. Valgfritt. |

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
| `aimed` | `bool` | nei | Om det er selve slaget, og ikke et sveip som også når entiteten. Et støt med spyd er det for hver entitet det treffer, rett før den skades. Lagt til i Calcite 1.193. Valgfritt. |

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
| `entity` | [`handle:entity`](README.md#handles) | nei | Erfaringskulen, hvis poengene kommer fra en. Lagt til i Calcite 1.193. Valgfritt. |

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
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen som har regelen for seg selv, en som en plugin har laget. Utelatt for en av serverens regler, som de andre verdenene deler. Sendes av verter fra 1.193. Valgfritt. |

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
| `reason` | `str` | nei | `dropped` hvis kastet lyktes, `denied` hvis det ble avvist, eller `changed` hvis forutsetningene ikke lenger var oppfylt. `vanished` hvis en behandler av `item_drop` satte `spawns` til false: Stabelen er borte fra inventaret, og ingen gjenstand dukket opp. |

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

## entity_change_block

En entitet skal til å endre en blokk: en enderman tar eller setter ned en, en fallende blokk lander, en sau gresser, en zombie bryter ned en dør, en mob eller en spiller tråkker ned åkerjord, en spiller spiser av en kake, setter et lys på en, fyller en kompostbinge, bearbeider en blokk med hakke, spade eller øks, vokser kobber, setter et enderøye i en ramme, heller vann på jord, børster mistenkelig sand eller grus, plukker glødebær, får redstonemalm til å lyse, smelter puddersnø eller vipper et stort dryppblad, en brennende pil tenner TNT, en kastet vannflaske slukker en ild, en ravager eller en wither knuser det som står i veien, eller en båt en vannlilje. Avbryter du, blir blokken som den er. En fallende blokk som nektes, blir borte og slipper ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `from` | `u32` | nei | Tilstanden den har nå. |
| `state` | `u32` | nei | Tilstanden den får. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## entity_shoot

En spiller eller en mob skal til å skyte med bue eller armbrøst. Utløses før `entity_coming` for det som skytes. Avbryter du, kommer prosjektilet ikke inn i verdenen. Det som ble spent på, brukes opp likevel. `entity_coming` kommer ikke for et prosjektil som en plugin fjerner her.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den som skyter. |
| `projectile` | [`handle:entity`](README.md#handles) | nei | Det som skytes. Det kan leses og endres som enhver annen entitet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `weapon` | `item` | nei | Buen eller armbrøsten. |
| `ammo` | `item` | nei | Det den skyter med. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder våpenet. |
| `force` | `f32` | nei | Hvor langt buen ble spent, fra 0 til 1, eller en tredel av farten en armbrøst eller en mob skyter med. |

## player_toggle

En spiller skal til å begynne eller slutte å snike, sprinte, fly, glidefly eller svømme, slik klienten eller bevegelsen deres sier. Avbryter du, blir de som de er, og klienten får beskjed.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `what` | `str` | nei | `sneak`, `sprint`, `fly`, `glide` eller `swim`. |
| `on` | `bool` | nei | Om de begynner. |

## player_food

Maten til en spiller skal til å endre seg fordi de spiser, blir sultne eller har en metningseffekt. Avbryter du, blir mat og metning som de er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `food` | `i32` | ja | Hvor mye mat de har etterpå. En endret verdi holdes mellom 0 og 20. |
| `item` | `item` | nei | Det de spiser. Valgfritt. |
| `why` | `str` | nei | `eat`, `hunger` eller `effect`. |
| `whole` | `i32` | nei | Det `food` ville vært hvis ingenting holdt det på 20. |

## entity_combust

En mob, en spiller, en gjenstand på bakken eller en erfaringskule har tatt fyr, før det begynner å brenne. Avbryter du, får de tilbake ilden de hadde før, som oftest ingen. På en server med en plugin laget for Paper kommer den også for båter, gruvevogner, rustningsstativer, prosjektiler og ildkuler, hver gang ild tenner dem.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den som brenner. |
| `seconds` | `f32` | ja | Hvor lenge, før rustningen gjør det kortere. |
| `by` | [`handle:entity`](README.md#handles) | nei | Entiteten som gjorde det, for eksempel en brennende zombie, en pil eller et lyn. Valgfritt. |
| `why` | `str` | nei | `entity`, `fire`, `lava` eller `sun`. `other` er en ildkules egen ild, eller et rustningsstativ som tennes av det som skader det. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## player_fish

En spiller kaster ut en fiskestang eller drar den inn, eller en fisk kommer, biter på kroken eller slipper unna. Avbryter du et kast, kommer kroken ikke inn i verdenen, avbryter du et bitt, forsvinner fisken før noen ser eller hører den, og avbryter du resten, blir kroken der den er. At en fisk kommer eller slipper unna, kan ikke avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `hook` | [`handle:entity`](README.md#handles) | nei | Kroken. |
| `state` | `str` | nei | `fishing` når de kaster, `caught_fish`, `caught_entity`, `in_ground`, `reel_in`, eller `bite` når en fisk biter, `lured` når en kommer og `failed_attempt` når en slapp unna. |
| `caught` | [`handle:entity`](README.md#handles) | nei | Entiteten de drar inn, eller gjenstanden de fikk, som ikke er i verdenen ennå og kan endres. Valgfritt. |
| `xp` | `i32` | ja | Erfaringen en fangst gir. Ikke under 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder stangen. |

## player_shear

En spiller skal til å klippe en mob, og det er avgjort hva som kommer av. Avbryter du, blir moben og saksen som de er. `entity_shear` spør før det og kommer først. Den gjelder også for en sal og annet en mob har på seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `item` | `item` | nei | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder den. |
| `items` | `list:item` | ja | Det som klippes av. |

## player_bed

En spiller skal til å legge seg i en seng, prøvde å legge seg i en som ikke kan brukes, eller går ut av en. Avbryter du, blir de stående, og for en seng som ikke kan brukes, uteblir også beskjeden og eksplosjonen. At de går ut, kan ikke avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Sengen. |
| `what` | `str` | nei | `enter` eller `leave`. |
| `result` | `str` | nei | Om de får sove: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` eller `explosion`. |
| `allows` | `bool` | ja | Om de får legge seg. True for `ok` og false for de andre, med mindre en håndterer endrer det. |
| `explodes` | `bool` | ja | Om sengen eksploderer, eller en halmseng går i stykker. Mangler der den ikke ville gjort det. Valgfritt. |
| `message` | `text` | ja | Det de får beskjed om når sengen ikke kan brukes. Valgfritt. |
| `may_sleep` | `bool` | nei | Med `enter`: om det går an å sove i en slik seng der nå, uansett hva som er i veien. En seng kan være for langt unna om dagen også. Valgfritt. |
| `sets_spawn` | `str` | nei | Med `enter`: om sengen setter gjenoppstandelsespunktet der nå. `yes`, `too_light` når det må være mørkt, eller `never`. Valgfritt. |

## player_hide

En plugin skjulte en spiller eller entitet for en spiller, eller viser den for dem igjen. Fortelles på slutten av samme tick. Så lenge en plugin lytter til dette, vises en spiller som blir med, ikke for noen, og ingen for dem, før pluginene har hørt `player_join`. En som skjules der, har derfor aldri vært synlig.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren den skjules for. |
| `uuid` | `str` | nei | UUID-en til den eller det som skjules, med små bokstaver og bindestreker. |
| `hidden` | `bool` | nei | Om de ikke lenger kan se den. |

## entity_interact

En entitet som ikke er en spiller, skal til å utløse en blokk ved å være på den, i den eller ved den. Avbryter du, blir blokken som den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `how` | `str` | nei | Hva den gjør: tråkker på en trykkplate (`plate`), trykker inn en treknapp (`button`), drar i en snubletråd (`tripwire`), vipper et dryppblad (`dripleaf`), får malm til å lyse (`ore`), åpner en dør (`door`), tråkker ned åkerjord (`trample`) eller tråkker på et egg (`egg`). |

## entity_mount

En entitet eller en spiller setter seg på en annen entitet, eller går av den. Avbryter du, hindres det hvis `asked` er sant. Ellers skjer det uansett, eller det har allerede skjedd.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den som rir. |
| `vehicle` | [`handle:entity`](README.md#handles) | nei | Det den rir på. |
| `on` | `bool` | nei | Om den setter seg på. |
| `asked` | `bool` | nei | Om det kan hindres ved å avbryte. |
| `gone` | `nbt` | nei | Det den satt på, hvis det er borte allerede, som en gruvevogn som ble fjernet. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## vehicle_damage

En båt eller en gruvevogn skal til å bli skadet av et angrep, et prosjektil eller en eksplosjon. Går den i stykker av det, kommer hendelsen en gang til med `breaks`, og avbryter du den, blir den hel.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Båten eller gruvevognen. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nei | Den som gjorde det. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `attacker`, for eksempel pilen. Valgfritt. |
| `amount` | `f32` | ja | Skaden. Endres den når `breaks` er sant, har det ingen virkning. |
| `breaks` | `bool` | nei | Om den skal til å gå i stykker. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## hanging_break

Et maleri, en ramme, en knute på et bånd eller en pute skal til å gå i stykker, eller gjenstanden i en ramme skal til å slås ut. Avbryter du, blir det som det er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Det som henger der. |
| `cause` | `str` | nei | `physics` når ingenting holder det lenger, `obstruction` når noe er i veien, `entity`, `explosion` eller `default`. |
| `by` | [`handle:entity`](README.md#handles) | nei | Den eller det som ødelegger det. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `by`, for eksempel pilen. Valgfritt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetypen, når det blir skadet. Valgfritt. |
| `item` | `bool` | nei | Om bare gjenstanden i en ramme slås ut, og rammen blir. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## entity_air

Luften til en spiller eller en mob skal til å endre seg: mindre under vann, mer over vann, eller det en plugin setter med handlingen `air`. Avbryter du, blir den som den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Spilleren eller moben. |
| `had` | `i32` | nei | Hvor mye den har nå, i ticks. |
| `air` | `i32` | ja | Hvor mye den får. Ved -20 blir den skadet og har 0 igjen. |

## entity_leash

Båndet til en entitet skal til å festes til noe, eller løsner. Gjør en spiller det, hindres det ved å avbryte. Ellers har det allerede skjedd.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten i båndet. |
| `holder` | [`handle:entity`](README.md#handles) | nei | Den eller det den festes til, en spiller eller knuten på et gjerde. Utelates når båndet løsner. Valgfritt. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som gjør det. Valgfritt. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden de bruker. Valgfritt. |
| `why` | `str` | nei | `tie`, eller når det løsner `player`, `distance` eller `holder_gone`. |

## entity_tamed

En spiller er i ferd med å temme en mob. Den er fortsatt vill når en handler hører om det. Avbryter du, forblir den vill, som om forsøket hadde mislyktes. `entity_tame` spør først, og hvis det avbrytes, utløses ikke dette.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `owner` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## creeper_charge

Et lyn skal til å lade en creeper. Avbryter du, blir den som den er, men den blir fortsatt skadet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Creeperen. |
| `bolt` | [`handle:entity`](README.md#handles) | nei | Lynet. Valgfritt. |

## entity_knockback

Et treff eller en eksplosjon skal til å dytte en mob eller en spiller. Avbryter du, blir bevegelsen deres som den er. Utløses ikke av et dytt som ikke endrer noe, for eksempel ett de motstår, og heller ikke for rustningsstativer.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Den som blir dyttet. |
| `by` | [`handle:entity`](README.md#handles) | nei | Den som forårsaket det: den som slo, eller den som skjøt det som traff. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `by`, for eksempel pilen. Valgfritt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetypen til treffet det er en del av. Valgfritt. |
| `why` | `str` | nei | `hurt` for dyttet ethvert treff gir, `attack` for det en spurt eller en fortryllelse legger til, `sweep`, `shield`, `projectile` for en pils eget, eller `explosion`. |
| `strength` | `f64` | nei | Hvor kraftig det er, før motstanden deres. |
| `push` | `vec3` | ja | Det som legges til bevegelsen deres, i blokker per tick. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## client_payload

En klient i spill sendte en egen datapakke på en kanal plugins har åpnet med `channel_open` eller `channel_open_quietly`. Alle plugins hører det, uansett hvem som åpnet kanalen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `channel` | `str` | nei | ID-en til kanalen. |
| `payload` | `nbt` | nei | Innholdet, en rekke byte. |

## client_channels

En klient i spill meldte fra om kanaler for egne datapakker den ikke hadde, eller tok noen tilbake.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `channels` | `list:str` | nei | ID-ene til kanalene, i rekkefølgen klienten nevnte dem. |
| `added` | `bool` | nei | Om den har dem nå. |

## unknown_command

En spiller, konsollen, RCON, en kommandoblokk eller en gruvevogn med en ga en kommando ingen kjenner, eller bare starten på en, og er i ferd med å få vite det. Endres meldingen, får de den i stedet for serverens egen, og utelates den, får de ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren, utelatt for alle andre. Valgfritt. |
| `command` | `str` | nei | Kommandoen uten `/`. |
| `message` | `text` | ja | Det de får vite. Valgfritt. |
| `rcon` | `bool` | nei | Om den kom over RCON. Utelates ellers. Valgfritt. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen til kommandoblokken eller gruvevognen. Utelates for alle andre. Valgfritt. |
| `pos` | `block_pos` | nei | Kommandoblokken. Valgfritt. |
| `minecart` | [`handle:entity`](README.md#handles) | nei | Gruvevognen med en kommandoblokk. Valgfritt. |
| `name` | `str` | nei | Navnet den går under: navnet den har fått, eller `@`. Valgfritt. |

## commands_sent

Klienten til en spiller er i ferd med å få sendt kommandoene den viser og fullfører. Et navn som tas av listen, vises ikke, men virker fortsatt for en spiller som skriver det og har lov. Navn som ikke var der, legges ikke til.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `commands` | `list:str` | ja | Navnene på kommandoene, uten `/`. |
| `trees` | `list:nbt` | ja | Argumentene klienten viser for kommandoene dine i stedet for dem de ble registrert med: en liste, tom til å begynne med, der du legger til compounds med `commands`, handlene deres, og `nodes`. Uten noder viser klienten ingen av dem. En node med `names` vises som kommandoene med de navnene, uansett hvem de tilhører og om de finnes eller ikke. Serveren leser fortsatt en kommando slik den ble registrert. |

## client_options

En spiller i spillet endret innstillingene i klienten sin.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `options` | `nbt` | nei | Innstillingene, slik `connection_info` gir dem. |
| `before` | `nbt` | nei | Hva de var. |

## bucket_use

En spiller er i ferd med å fylle en bøtte fra en blokk, eller tømme en.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som tømmes, eller der det helles. |
| `clicked` | `block_pos` | nei | Blokken spilleren klikket på. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden spilleren klikket på. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden den er i. |
| `fills` | `bool` | nei | Om den fylles, og ikke tømmes. |
| `item` | `item` | nei | Bøtten. |
| `result` | `item` | ja | Det spilleren får for den. En spiller i kreativ modus beholder den som tømmes. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Kua, mooshroomen eller geita som melkes. Den er bare med da, og det skjer på en server med en plugin laget for Paper. `pos` og `clicked` er da stedet den står på. Valgfritt. |

## player_hit_block

En spiller klikket på en blokk for å grave den. Skjer én gang per klikk, før blokken får vite om det og før `player_break_check`. Avbrytes den, blir blokken stående. Blokker spilleren ikke kan grave, for eksempel under spawn-beskyttelsen, meldes ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden spilleren klikket på. |
| `item` | `item` | nei | Itemet i hovedhånden. Utelates hvis hånden er tom. Valgfritt. |
| `instant` | `bool` | ja | Om blokken knuses med en gang, slik gress gjør, og alle blokker i kreativ modus. Sett den til true for å knuse en som ellers ikke ville gjort det. False har ingen virkning. |
| `stays` | `bool` | nei | Om spilleren ikke kan hakke den ut, som i eventyrmodus, så det bare er et klikk. Bare plugins laget for Paper får vite om det; utelates ellers. Valgfritt. |

## player_dig_abort

En spiller slapp en blokk innen rekkevidde før den ble ødelagt, også en som spilleren ikke fikk grave i.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `item` | `item` | nei | Gjenstanden i hovedhånden, utelatt hvis den er tom. Valgfritt. |

## player_release_item

En spiller slapp en gjenstand vedkommende brukte, som en bue eller et skjold, før den gjør det den gjør da. En gjenstand som brukes opp, som mat, slippes ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden den er i. |
| `item` | `item` | nei | Gjenstanden. |
| `ticks` | `i32` | nei | Hvor mange ticks den ble brukt. |

## player_step

En spillers skritt er i ferd med å trykke ned en trykkplate, tråkke ned dyrket jord, knuse et skilpaddeegg eller vippe et stort dryppblad, eller er på redstonemalm. Avbrytes hendelsen, blir blokken som den er, og for en plate spilleren blir stående på, kommer spørsmålet igjen hvert tick. Et skritt på en snubletråd meldes ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |

## restart_handoff

En hot restart er i ferd med å lagre verdenen og overlate spillerne til den nye prosessen. `on_unload` kommer etter at den siste pluginens handler er ferdig. Det en handler endrer, blir lagret og tatt med over. Handlerne kjøres fra den sist lastede pluginen til den første. Mislykkes omstarten, fortsetter denne prosessen, og en plugin som har fått `whole_world`, får `on_reload` med sin egen versjon.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | nei | `core` |

## item_despawn

En gjenstand har ligget der i fem minutter og skal til å forsvinne. Avbryter du, blir den liggende like lenge til.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Gjenstanden. |
| `at` | `vec3` | nei | Der den ligger. |

## potion_splash

En kastet eliksir gikk i stykker, før den gjør noe med noen. Avbryter du, virker verken effektene eller vannet, og en dvelende eliksir etterlater ingen sky. Ild på stedet den traff, er slukket allerede.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Eliksiren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `at` | `vec3` | nei | Der den er. |
| `hit` | [`handle:entity`](README.md#handles) | nei | Entiteten den traff. Valgfritt. |
| `pos` | `block_pos` | nei | Blokken den traff. Valgfritt. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den blokken. Valgfritt. |
| `lingering` | `bool` | nei | Om det er en dvelende eliksir. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effektene, hvis den har noen: mober og spillere i nærheten. En håndterer kan legge til andre i samme verden. Tom for en dvelende eliksir. |
| `strengths` | `list:f64` | ja | En liste med desimaltall, ett for hver av `targets`: hvor sterkt den når dem, opptil 1. De med 0 får ingenting. |
| `hurt` | [`list:handle:entity`](README.md#handles) | ja | De som vannet skader. En håndterer kan ta ut noen og legge til andre mober. Valgfritt. |
| `put_out` | [`list:handle:entity`](README.md#handles) | ja | De som brenner og slukkes av vannet. Valgfritt. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | ja | Aksolotlene som får luft av vannet. Valgfritt. |
| `cloud` | [`handle:entity`](README.md#handles) | nei | Skyen en dvelende eliksir etterlater. Den er ikke i verdenen ennå, og en håndterer kan endre den. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## entity_birth

To dyr eller landsbyboere skal til å få en unge, som alt er laget, med alt den har fra dem. Avbryter du, blir den ikke født. `entity_breed` spør før den finnes og kommer først. `entity_coming` kommer etterpå. Sendes ikke for dem som legger egg eller gyter: skilpadder, frosker og snusere.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Ungen. Den er ikke i verdenen ennå, og en håndterer kan endre den. |
| `mother` | [`handle:entity`](README.md#handles) | nei | Den som får den. |
| `father` | [`handle:entity`](README.md#handles) | nei | Den andre. |
| `breeder` | [`handle:player`](README.md#handles) | nei | Spilleren som matet dem. Valgfritt. |
| `xp` | `i32` | ja | Erfaringen det gir, 0 for ingen. |

## player_totem

En spiller er i ferd med å dø hvis ikke en udødelighetstotem redder dem. Sendes enten de holder en eller ikke, men ikke for det en totem aldri redder noen fra, som tomrommet og `/kill`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder totemen, utelatt når ingen av dem gjør det. Valgfritt. |
| `saves` | `bool` | ja | Om de overlever, noe som bruker opp totemen. En håndterer kan redde dem uten en også. |

## slime_split

En slim, en magmakube eller en svovelkube døde og skal til å dele seg i mindre. Avbryter du, blir det ingen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `body` | `nbt` | nei | Hva den var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den var i. |
| `count` | `i32` | ja | Hvor mange den deler seg i, opptil 1024. |

## stand_swap

En spiller skal til å gi et rustningsstativ noe, ta noe fra det, eller begge deler. Avbryter du, blir begge som de er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Rustningsstativet. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden de bruker. |
| `slot` | `str` | nei | Hvor på stativet: `mainhand`, `offhand`, `feet`, `legs`, `chest` eller `head`. |
| `held` | `item` | nei | Det de holder. Valgfritt. |
| `has` | `item` | nei | Det stativet har der. Valgfritt. |

## vehicle_move

En båt eller en gruvevogn flyttet eller snudde seg. Utløses én gang når ticken slutter.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `from` | `vec3` | nei | Hvor den var. |
| `to` | `vec3` | nei | Hvor den er. |
| `from_yaw` | `f32` | nei | Hvor den vendte. |
| `from_pitch` | `f32` | nei | Hvor langt opp eller ned den pekte. |
| `yaw` | `f32` | nei | Hvor den vender. |
| `pitch` | `f32` | nei | Hvor langt opp eller ned den peker. |

## menu_drag

En spiller slapp etter å ha dratt en stabel over plassene i en meny, før den legges i dem. Én plass teller også.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `menu` | `i64` | nei | Tallet til menyen, slik `menu_info` gir det. |
| `kind` | `i32` | nei | 0 for å fordele den jevnt, 1 for én i hver, 2 for en full stabel i hver i kreativ modus. |
| `slots` | `nbt` | nei | Det hver plass ville hatt, etter nummeret i menyen. |
| `carried` | `item` | nei | Stabelen på pekeren. Valgfritt. |
| `left` | `item` | ja | Det som blir igjen på pekeren, utelatt for ingenting. Valgfritt. |

## creative_slot

En spiller i kreativ modus legger en stabel i inventaret sitt, eller slipper en, fra den kreative menyen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `slot` | `i32` | nei | Plassen i menyen til inventaret, eller -1 for å slippe den. |
| `item` | `item` | ja | Stabelen, utelatt for å tømme plassen. Valgfritt. |

## inventory_close

En spiller lukket sitt eget inventar, før det som ligger i håndverksrutenettet, legges tilbake.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## swap_hands

En spiller bytter det de holder, med det i den andre hånden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `main` | `item` | ja | Det som kommer i hovedhånden, utelatt for ingenting. Valgfritt. |
| `off` | `item` | ja | Det som kommer i den andre hånden, utelatt for ingenting. Valgfritt. |

## item_break

En gjenstand en spiller bruker eller har på seg, er utslitt og i ferd med å gå i stykker.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Stabelen. |
| `slot` | `i32` | nei | Plassen i inventaret til spilleren, eller -1 for pekeren. |

## menu_result

Det som ligger i et håndverksrutenett, en ambolt, et smibord, en slipestein, et kartografbord, en vevstol eller en steinsag, er endret, eller navnet i en ambolt er det, og resultatet blir funnet på nytt. Når ett klikk lager flere, kommer den før hver av dem. `menu_info` og plassene i menyen viser den slik den er nå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nei | Plassen til resultatet i menyen. |
| `result` | `item` | ja | Det den lager, utelatt for ingenting. Valgfritt. |
| `recipe` | `str` | nei | ID-en til oppskriften, for et håndverksrutenett eller et smibord som lager noe. Valgfritt. |

## item_move

En trakt, en gruvevogn med trakt, en utmater eller en håndverksmaskin er i ferd med å flytte en gjenstand fra én beholder til en annen. Avbryting lar den ligge, og en trakt venter før den prøver igjen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `from` | `nbt` | nei | Beholderen den forlater: `pos` for en blokk, den første halvdelen for en stor kiste, eller en `entity`. |
| `to` | `nbt` | nei | Beholderen den går inn i, på samme måte. |
| `item` | `item` | ja | Det som flyttes. Noe annet som settes her, går inn i stedet, og beholderen det ville forlatt, beholder sitt. På en server med en plugin laget for Paper brukes traktens eget opp likevel, som der. |
| `pushes` | `bool` | nei | Om det er beholderen den forlater som flytter den, og ikke den den går inn i. |

## hopper_pickup

En trakt eller en gruvevogn med en er i ferd med å ta inn en gjenstand som ligger på den eller over den. Avbryting lar gjenstanden ligge, og trakten spør igjen neste gang den prøver.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Trakten, eller blokken gruvevognen er i. |
| `minecart` | [`handle:entity`](README.md#handles) | nei | Gruvevognen med en trakt, der det ikke er en blokk. Valgfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Gjenstandsenheten. |
| `item` | `item` | nei | Stabelen dens. |

## furnace_burn

En smelteovn, en masovn eller en røykovn er i ferd med å brenne brensel. Avbryting lar brenselet ligge, og ovnen spør igjen neste tikk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Ovnen. |
| `item` | `item` | nei | Brenselet, før den tar ett. |
| `burn_time` | `i32` | ja | Hvor mange tikk det brenner. |
| `consume` | `bool` | ja | Om den tar ett av brenselet. |

## furnace_start

En smelteovn, en masovn eller en røykovn begynner på en gjenstand.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Ovnen. |
| `item` | `item` | nei | Det den tilbereder. |
| `recipe` | `str` | nei | ID-en til oppskriften. |
| `ticks` | `i32` | ja | Hvor mange tikk det tar. |

## furnace_smelt

En smelteovn, en masovn eller en røykovn er ferdig med en gjenstand. Avbryting lar gjenstanden ligge, og ovnen begynner på den igjen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Ovnen. |
| `item` | `item` | nei | Det den tilberedte, før den tar ett. |
| `result` | `item` | ja | Det det blir til. Hvis det ikke går sammen med det som alt ligger i ovnen, blir det ingenting. |
| `recipe` | `str` | nei | ID-en til oppskriften. |

## furnace_extract

En spiller tok det en ovn har laget, og får erfaringen for det. Den kommer én gang for hver oppskrift som ble brukt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Ovnen. |
| `recipe` | `str` | nei | ID-en til oppskriften. |
| `item` | `item` | nei | Det som ble tatt, alt sammen. |
| `amount` | `i32` | nei | Hvor mange som ble tatt. |
| `xp` | `i32` | ja | Erfaringen. |

## brew_fuel

Et bryggestativ er i ferd med å ta brensel. Avbryting lar brenselet ligge, og stativet spør igjen neste tikk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Bryggestativet. |
| `item` | `item` | nei | Brenselet, før det tar ett. |
| `power` | `i32` | ja | Hvor mange brygg det holder til. |
| `consume` | `bool` | ja | Om det tar ett av brenselet. |

## enchant_offers

Et fortryllelsesbord er i ferd med å vise en spiller hva det kan gjøre med en gjenstand. Avbryting viser ingen tilbud.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `item` | `item` | nei | Gjenstanden på bordet. |
| `offers` | `nbt` | ja | `offers`, en liste med tre sammensetninger med `enchantment`, ID-en, `level` og `cost`, erfaringsnivået som kreves. En tom sammensetning er ikke noe tilbud. |
| `shelves` | `i32` | nei | Hvor mange bokhyller bordet har. |
| `allowed` | `bool` | ja | Om bordet gir tilbud for gjenstanden. Kommer bare på en server med en plugin laget for Paper, og bare for en gjenstand bordet ikke tar imot, for eksempel en som er fortryllet allerede. Da er den usann: `offers` er tilbudene det ville gitt, og det viser ingen av dem før en handler setter den til sann. Valgfritt. |

## enchant_item

En spiller fortryller en gjenstand ved et fortryllelsesbord. Avbryting lar gjenstanden, nivåene og lapis lazulien være.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `item` | `item` | nei | Gjenstanden. |
| `cost` | `i32` | ja | Erfaringsnivået som kreves. Færre blir brukt opp. |
| `button` | `i32` | nei | Tilbudet de valgte, 0 til 2. |
| `enchantments` | `nbt` | ja | Nivået til hver fortryllelse den får, etter ID. |
| `hint` | `str` | nei | Fortryllelsen tilbudet viste. Valgfritt. |
| `hint_level` | `i32` | nei | Nivået det viste. Valgfritt. |

## trade_select

En spiller velger et tilbud i menyen til en handelsmann, som flytter betalingen inn fra inventaret. Avbryting lar den ligge.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `index` | `i32` | nei | Plassen til tilbudet, fra 0. Det kan være et som ikke finnes. |

## entity_add

En entitet kom inn i verdenen: den spawnet, ble lastet inn med chunken sin eller kom fra en annen verden. Utløses når ticken slutter, for de som fortsatt er der.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |

## merchant_offer

En landsbyboer eller en omreisende handelsmann skal til å få en ting til å handle med. Avbryter du, blir den utelatt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Landsbyboeren eller handelsmannen. |
| `offer` | `nbt` | ja | Tilbudet slik spillet lagrer det: `buy`, `buyB`, `sell` og resten. |

## xp_bottle

En erfaringsflaske gikk i stykker og skal til å gi erfaringen sin.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Flasken. |
| `hit` | [`handle:entity`](README.md#handles) | nei | Entiteten den traff. Valgfritt. |
| `pos` | `block_pos` | nei | Blokken den traff. Valgfritt. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den blokken. Valgfritt. |
| `xp` | `i32` | ja | Erfaringen, 0 for ingen. |
| `shows` | `bool` | ja | Om spruten synes og høres. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## item_merge

En gjenstand som ligger der, skal til å slå seg sammen med en annen av samme slag. Avbryter du, holdes de fra hverandre, og det spørres igjen så lenge de ligger nær hverandre.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Gjenstanden som går inn i den andre. |
| `target` | [`handle:entity`](README.md#handles) | nei | Den andre gjenstanden. |

## cloud_apply

En sky av effekter, for eksempel fra en dvelende eliksir, skal til å gi dem til de som er i den.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Skyen. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effektene. En håndterer kan ta bort noen og legge til andre i samme verden. Tom når ingen av dem som er i den, får dem. |

## entity_moved

En entitet som ikke er en spiller, skal til å være et annet sted med én gang: med `/teleport`, eller fordi en endermann, en shulker eller et kjæledyr gjør det selv. Utløses ikke for portaler og for det plugins teleporterer.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `from` | `vec3` | nei | Hvor den er. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Verdenen den skal til. |
| `to` | `vec3` | ja | Hvor i den. |

## portal_touch

En spiller eller en annen entitet er i en portal. Utløses når hver tick slutter så lenge de er der, med en av blokkene i den. Avbryter du, teller ikke den tiden med mot å gå gjennom.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Spilleren eller entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `pos` | `block_pos` | nei | Blokken i portalen. |
| `kind` | `str` | nei | `nether`, `end` eller `gateway`. |

## arrow_pickup

En spiller skal til å plukke opp en pil eller en trefork. Avbryter du, blir den liggende.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Pilen eller treforken. |
| `item` | `item` | ja | Det de får. |

## player_exhaustion

Noe en spiller gjorde, eller som skjedde med dem, skal til å gjøre dem mer sultne.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `why` | `str` | nei | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` eller `unknown`. |
| `amount` | `f32` | ja | Hvor mye. Ved 4 mister de et poeng metthet eller mat. |

## orb_pickup

En spiller skal til å ta en erfaringskule. Avbryter du, blir den der den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Kulen. |

## block_ignite

Ild er i ferd med å tennes der det ikke var noen, eller en spiller skal til å tenne et lys eller et bål. Det en plugin eller en kommando setter der, utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |
| `item` | `str` | nei | Det en spiller tenner det med, som `minecraft:flint_and_steel`. Valgfritt. |

## block_burn

Ild er i ferd med å brenne opp en blokk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## block_spread

En blokk er i ferd med å spre seg til et annet sted, slik ild, gress og sopp gjør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## block_formed

En blokk er i ferd med å dannes: snø og is i kulden, stein der lava og vann møtes, betong, eldre kobber, og det en snøgolem eller frostvandrer etterlater.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## block_fade

En blokk er i ferd med å smelte, dø, tørke ut eller slukne: is og snø, gress, koraller, åkerjord, løv og ild.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## block_grow

En plante er i ferd med å vokse et trinn eller en blokk. Trær og annet som vokser mange blokker på én gang, utløser den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## fluid_flow

Vann eller lava er i ferd med å flyte fra én blokk til den neste.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som endres. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Blokken det kommer fra, hvis det er noen. Valgfritt. |

## structure_grow

Noe er i ferd med å vokse mange blokker på én gang: et tre, en kjempesopp, eller det beinmel lager. Ingen av dem er der ennå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som vokser. |
| `feature` | `str` | nei | Featuren det er, for eksempel `minecraft:fancy_oak`, eller tom uten noen. |
| `meal` | `bool` | nei | Om beinmel gjør det. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## block_dispense

En dispenser eller dropper er i ferd med å gjøre noe med en gjenstand. Avbrytes den, blir gjenstanden liggende. Det en dropper flytter til en beholder, utløser `item_move` i stedet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Dispenseren eller dropperen. |
| `item` | `item` | ja | Én av gjenstanden den trakk. En annen som gjør det samme, brukes i stedet, for én av det som ble trukket. En som gjør noe annet, brukes for seg selv: Hendelsen utløses på nytt for den, og ingenting brukes opp. |
| `slot` | `i32` | nei | Plassen den ligger i, 0 til 8. |
| `count` | `i32` | nei | Hvor mange av den det er i plassen. |
| `behavior` | `str` | nei | Hva som gjøres med den, for eksempel `minecraft:shoot_projectile` eller `minecraft:drop_item`. |
| `to` | `block_pos` | nei | Blokken foran den. |
| `dropper` | `bool` | nei | Om det er en dropper. |
| `velocity` | `vec3` | ja | Hvor fort gjenstanden går, bare når den slippes. Valgfritt. |
| `wearer` | `nbt` | nei | Den som ville tatt den på, bare når noen gjør det, som et compound med `uuid` i fire heltall. Valgfritt. |

## sign_change

En spiller er i ferd med å skrive på et skilt. Avbrytes den, blir teksten som den var.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Skiltet. |
| `front` | `bool` | nei | Om det er forsiden av skiltet. |
| `lines` | `nbt` | ja | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## portal_create

En portal er i ferd med å dannes: tent i rammen sin, bygd der en annen leder, eller plattformen i End. Den som ville gått gjennom en som ikke blir bygd, blir stående.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Det laveste hjørnet inni en netherportal, eller midten av plattformen. |
| `reason` | `str` | nei | `fire`, `nether_pair` eller `end_platform`. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## sponge_absorb

En svamp er i ferd med å suge opp vannet rundt seg. Avbrytes den, blir vannet der, og svampen er tørr.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Svampen. |
| `states` | `nbt` | ja | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## cauldron_change

En gryte er i ferd med å fylles eller tømmes. Avbrytes den, blir den som den er, og det samme gjør gjenstanden som ble brukt på den.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Gryta. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `reason` | `str` | nei | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` for den som brant i den, eller `natural_fill`. Det er bøtta eller flasken som fylles eller tømmes, ikke gryta. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## tnt_prime

En TNT-blokk er i ferd med å tennes. Avbrytes den, blir blokken stående, også når en ild eller en eksplosjon ellers ville tatt den. Ilden prøver igjen og utløser hendelsen hver gang. Bryter en spiller blokken, er den borte uansett, og bare TNT-en forblir utent.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | TNT-en. |
| `reason` | `str` | nei | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` eller `dispenser`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |
| `from` | `block_pos` | nei | Dispenseren eller ilden som tente den, hvis det var en. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Entiteten som selv tente den, for eksempel en pil eller annen TNT som gikk av. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## chunk_view

En spiller fikk sendt chunker, eller gikk fra noen som klienten glemmer. Den kommer på slutten av ticken, så det en plugin da sender selv, kommer etter dem.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen chunkene er i. |
| `sent` | `bool` | nei | Om de ble sendt, og ikke forlatt. |
| `chunks` | `nbt` | nei | `chunks`, to heltall for hver: X-en og Z-en dens, i chunker. |

## game_event

Noe skjedde som sculk-sensorer, wardener og allayer kan høre, for eksempel et skritt eller en blokk som settes ut. Avbrytes det, hører ingen av dem det, og det som skjedde, blir som det er. Det kommer svært ofte, så gjør lite i den.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken det er i. |
| `at` | `vec3` | nei | Hvor nøyaktig. |
| `event` | `str` | nei | Spillhendelsen, for eksempel `minecraft:step`. |
| `radius` | `i32` | ja | Hvor langt det høres, i blokker. Høyst 128. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## rule_change

En kommando, en spiller eller en plugin er i ferd med å endre en spillregel. Avbrytes det, blir den som den er. Det plugins endrer, utløses når ticken er over.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen til den som endrer den. Regelen endres i alle verdener, men `pvp` og `spawn_mobs` bare i den hvis en plugin har laget den. |
| `rule` | `str` | nei | Regelen, for eksempel `keep_inventory`. |
| `was` | `i32` | nei | Hva den er nå. En av/på-regel er 1 eller 0. |
| `value` | `i32` | ja | Hva den skal bli. En verdi regelen ikke kan ha, blir den nærmeste den kan ha. |
| `reason` | `str` | nei | `command`, `screen` for regelskjermen i en klient, eller `plugin`. |
| `actor` | `nbt` | nei | Spilleren eller entiteten som endrer den, som et compound med `uuid` i fire heltall. Valgfritt. |

## time_skip

Klokken til en verden er i ferd med å hoppe, på grunn av en kommando, en plugin eller at alle sov. Avbrytes det, blir klokken som den er. Det plugins endrer, utløses når ticken er over.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen der spillerne sov eller som en plugin endrer, eller verdenen til den som kjørte kommandoen. |
| `clock` | `str` | nei | Klokken, for eksempel `minecraft:overworld`. |
| `reason` | `str` | nei | `command`, `sleep` eller `plugin`. |
| `time` | `i64` | nei | Tikkene klokken har nå. |
| `amount` | `i64` | ja | Hvor mange tikk den hopper, bakover når det er under 0. |

## chunk_entities

Entitetene i en chunk kom inn i verdenen, eller er i ferd med å lagres og forlate den sammen med chunken. De kan komme noen tikk etter `chunk_load`, og den utløses også for en chunk uten noen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `x` | `i32` | nei | X-en til chunken, i chunker. |
| `z` | `i32` | nei | Z-en til chunken, i chunker. |
| `loaded` | `bool` | nei | Om de kom, og ikke forsvinner. |
| `entities` | [`list:handle:entity`](README.md#handles) | nei | Entitetene i den. |

## fluid_change

Vann eller lava som ikke får mer tilsig, er i ferd med å synke eller tørke opp. Avbrytes det, blir den så høy som den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Væsken. |
| `was` | `u32` | nei | ID-en til blokktilstanden dens, under kjøring. |
| `state` | `u32` | ja | ID-en til blokktilstanden den får, under kjøring. |
| `cause` | `i32` | nei | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## world_load

En verden ble åpnet mens serveren kjører. Hendelsen utløses når kallet som åpnet den, er over, også for pluginen som gjorde det. Er verdenen lukket igjen innen da, utløses verken denne eller `world_unload`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `name` | `str` | nei | ID-en dens. |
| `plugin` | `str` | nei | ID-en til pluginen som åpnet den. |

## world_unload

En verden ble lukket mens serveren kjører, og er borte. Hendelsen utløses når kallet som lukket den, er over, også for pluginen som gjorde det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Handlet den hadde. |
| `name` | `str` | nei | ID-en dens. |
| `plugin` | `str` | nei | ID-en til pluginen som lukket den. |

## terrain_wanted

Chunker i verdener som en plugin åpnet med `made`, venter på den. Pluginen henter dem med `terrain_next` og svarer på hver med `terrain_make`. Hendelsen kommer mellom tickene, og midt i en når serveren ikke kommer videre uten chunken. En plugin som lar chunker vente, blir spurt om dem igjen et sekund senere.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `plugin` | `str` | nei | ID-en til pluginen de venter på. |

## map_ready

Et kart ble laget, eller lest for første gang siden serveren startet. Den kommer på slutten av ticken.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `map` | `i32` | nei | Kartets nummer. |

## map_wanted

En spiller har et kart som en plugin tegner, i inventaret eller i en ramme i nærheten. Den kommer på slutten av hver tick for hvert av dem, og hver tiende for et i en ramme.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `map` | `i32` | nei | Kartets nummer. |
| `whole` | `bool` | nei | Om de aldri har fått det. |
| `due` | `bool` | nei | Om det er deres tur til å få det som er på det, hver femte gang. |

## loot_generate

Looten til en kiste, en annen beholder eller et kistekjøretøy er trukket fra loot tablen, fordi noen åpner det eller noe ser i det, og skal legges i. Avbrytes den, er det tomt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Beholderen, eller blokken et kjøretøy er i. |
| `at` | `vec3` | nei | Stedet looten lages for: midten av beholderen, eller der kjøretøyet er. |
| `table` | `str` | nei | Loot tablen, som `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | ja | Det som kom ut av den, før det deles opp og spres over plassene. |
| `luck` | `f32` | nei | Hellet den ble trukket med. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Kjøretøyet, der det er et. Valgfritt. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## crafter_craft

En crafter er i ferd med å lage noe. Avbrytes den, blir det som er i den, der.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Crafteren. |
| `recipe` | `str` | nei | Oppskriften. |
| `result` | `item` | ja | Det den lager. |

## block_cook

Mat begynner å steke på et bål eller er ferdig der, eller et bryggestativ begynner å brygge. Avbrytes den, blir mat som er ferdig, liggende på bålet, der det spørres om den igjen neste tick, og for det som begynner, skjer ingenting. Ovner har `furnace_start` og `furnace_smelt`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Bålet eller bryggestativet. |
| `what` | `str` | nei | `campfire_start`, `campfire` for mat som er ferdig, eller `brewing_start`. |
| `item` | `item` | nei | Maten, eller ingrediensen i det som brygges. |
| `result` | `item` | ja | Det maten som er ferdig, blir til. Valgfritt. |
| `recipe` | `str` | nei | Oppskriften, eller tom for et bryggestativ. |
| `slot` | `i32` | nei | Plassen på bålet eller i bryggestativet den er i. |
| `ticks` | `i32` | ja | Hvor mange ticks det tar fra nå, for det som begynner. |
| `total` | `i32` | ja | Hvor mange ticks pilen i et bryggestativ regner som det hele. |
| `source` | `str` | nei | Typen til entiteten som la mat på et bål, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som la den der, som et compound med `uuid` i fire heltall. Valgfritt. |

## block_destroy

En blokk er i ferd med å ryke uten at noen hakker den ut, for eksempel en fakkel som mister veggen, en plante vannet når, eller en som en kommando ødelegger. Avbrytes den, blir blokken stående.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `was` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | nei | ID-en til blokktilstanden den etterlater seg, under kjøring: luft, eller vannet den sto i. |
| `effect` | `u32` | ja | ID-en til blokktilstanden, under kjøring, som partiklene og lyden er fra. Luft har ingen. |
| `drops` | `bool` | ja | Om den slipper gjenstandene sine. |
| `source` | `str` | nei | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som står bak, som et compound med `uuid` i fire heltall. Valgfritt. |

## block_ring

En noteblokk skal til å spille eller en klokke til å ringe, eller en klokke som har ringt, viser raiderne i nærheten. Avbrytes den, er de to første stille.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `what` | `str` | nei | `note`, `bell`, eller `resonate` for raiderne. |
| `instrument` | `str` | ja | Instrumentet til en noteblokk, slik blokktilstanden kaller det, som `harp`. Valgfritt. |
| `note` | `i32` | ja | Noten, fra 0 til 24. Valgfritt. |
| `side` | [`enum:Face`](types.md#face) | nei | Siden en klokke blir truffet på. Valgfritt. |
| `entities` | [`list:handle:entity`](README.md#handles) | ja | Raiderne som skal lyse. Bare de som alt er blant dem, kan bli igjen. Valgfritt. |
| `source` | `str` | nei | Typen til entiteten som ringer en klokke, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nei | Den som ringer den, som et compound med `uuid` i fire heltall. Valgfritt. |

## lectern_take

En spiller er i ferd med å ta boken ut av en lesepult. Avbrytes hendelsen, blir den liggende.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Lesepulten. |
| `item` | `item` | nei | Boken. |

## book_edit

En spiller har skrevet i en bok eller signert den, og serveren er i ferd med å lagre det. Avbrytes hendelsen, blir boken som den var.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `slot` | `i32` | nei | Plassen i hurtiglinjen der boken ligger, fra 0, eller 40 for den andre hånden. |
| `before` | `item` | nei | Boken slik den er. |
| `after` | `item` | ja | Boken slik den blir. |
| `signing` | `bool` | nei | Om spilleren signerte den, som gjør den til en skrevet bok. |

## player_game_mode

Spillmodusen til en spiller er i ferd med å endre seg. Avbrytes hendelsen, blir spilleren i den nåværende.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nei | Spillmodusen spilleren er i. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nei | Spillmodusen spilleren er i ferd med å få. |
| `cause` | `str` | nei | Hvorfor: `command`, `switcher` for klientens egen meny, `default` for en spillmodus serveren setter alle i, `hardcore` for en død i hardcore, eller `plugin`. |
| `message` | `text` | ja | Det den som ga kommandoen får vite hvis hendelsen avbrytes. Uten den får de ikke vite noe. Valgfritt. |

## player_jump

En spiller hoppet, før `player_move` for den samme bevegelsen. Avbrytes hendelsen, sendes spilleren tilbake og ser samme vei som før.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | `vec3` | nei | Hvor spilleren var. |
| `to` | `vec3` | nei | Hvor spilleren skal. |
| `from_yaw` | `f32` | nei | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nei | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nei | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nei | Loddrett synsvinkel etterpå. |

## elytra_boost

En spiller som svever, er i ferd med å bruke en fyrverkerirakett for å få mer fart. Avbrytes hendelsen, fortsetter spilleren som før med raketten i hånden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Stabelen raketten er fra. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder den. |
| `uuid` | `str` | nei | UUID-en raketten får som entitet. Den er ikke i verdenen ennå. |
| `entity_id` | `i32` | nei | Nummeret klientene kommer til å kjenne den under. |
| `nbt` | `nbt` | nei | Det raketten kommer til å lagre. |
| `spends` | `bool` | ja | Om raketten tas fra stabelen. |

## egg_throw

Et egg en spiller kastet, traff noe, enten det klekkes eller ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Den som kastet det. |
| `uuid` | `str` | nei | UUID-en egget har som entitet. |
| `entity_id` | `i32` | nei | Nummeret klientene kjente det under. |
| `nbt` | `nbt` | nei | Det egget lagrer. |
| `hatches` | `bool` | ja | Om noe klekkes. |
| `count` | `i32` | ja | Hvor mange som klekkes, høyst 127. |

## sign_open

En spiller er i ferd med å redigere et skilt, og klienten med å åpne redigeringen av det. Avbrytes hendelsen, åpnes den ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Skiltet. |
| `front` | `bool` | nei | Om det er forsiden det skrives på. |
| `cause` | `str` | nei | Hvorfor: `place` for et skilt spilleren nettopp satte ut, `use` for et som ble klikket på, eller `plugin` for et en plugin åpnet. |

## deep_sleep

En spiller har sovet lenge nok til å hjelpe natten med å gå. Avbrytes hendelsen, teller ikke spilleren med før de har stått opp og lagt seg igjen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## flower_pot

En spiller er i ferd med å sette en plante i en blomsterpotte eller ta en ut. Avbrytes hendelsen, blir potten og det spilleren holder, som de er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Potten. |
| `item` | `item` | nei | Planten. |
| `places` | `bool` | nei | Om den settes i, og ikke tas ut. |

## move_failed

Serveren er i ferd med å avvise en spillers bevegelse og sende spilleren tilbake.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `from` | `vec3` | nei | Hvor spilleren var. |
| `to` | `vec3` | nei | Hvor spilleren skal. |
| `from_yaw` | `f32` | nei | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nei | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nei | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nei | Loddrett synsvinkel etterpå. |
| `reason` | `str` | nei | Hvorfor: `too_quickly`, `wrongly` når serveren ender et annet sted enn klienten, eller `into_block`. |
| `allowed` | `bool` | ja | Sett den til true for å godta bevegelsen likevel. |
| `logged` | `bool` | ja | Om serveren logger advarselen sin. Den har ingen for `into_block`. |

## player_velocity

Serveren er i ferd med å fortelle spillerens klient hvordan spilleren beveger seg, for eksempel etter et slag, en eksplosjon eller et dytt fra en plugin. Avbrytes hendelsen, får klienten ikke vite det og fortsetter som før. Serveren beholder bevegelsen og spør igjen hver tick med det som er igjen av den, til den ikke avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `velocity` | `vec3` | ja | Bevegelsen, i blokker per tick. |
| `before` | `vec3` | nei | Hva den var før slaget dette gjelder. Utelates for alt annet. Valgfritt. |

## player_riptide

En spiller slipper en trefork med Strømdrag og er i ferd med å bli kastet av gårde. Klienten har allerede begynt på egen hånd, så avbrytes hendelsen, er det bare serveren som lar være.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Treforken. |
| `velocity` | `vec3` | nei | Det som legges til bevegelsen, i blokker per tick. |

## advancement_done

En spiller har fullført en advancement. Så får spilleren belønningene, og deretter får alle beskjed. Advancements som bare gir oppskrifter, kommer også hit.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `advancement` | `str` | nei | ID-en til advancementen. |
| `message` | `text` | ja | Det alle får beskjed om. Utelates hvis advancementen ikke kunngjøres. Feltet er her også når spillregelen `show_advancement_messages` er av, og da får ingen beskjed. Valgfritt. |

## advancement_criterion

En spiller fikk et av kriteriene i en advancement, eller mistet det igjen. Avbrytes hendelsen, gjøres det om, før advancementen kriteriet ville ha fullført, blir fullført.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `advancement` | `str` | nei | ID-en til advancementen. |
| `criterion` | `str` | nei | Navnet på kriteriet. |
| `granted` | `bool` | nei | Om spilleren fikk det. Usann når det tas tilbake. |

## block_harvest

En spiller er i ferd med å plukke bærene av en søtbærbusk eller huleranker, som blir stående. Avbrytes hendelsen, blir bærene hengende.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Busken eller ranken. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden spilleren bruker. |
| `items` | `list:item` | ja | Det som plukkes av. |

## bucket_entity

En spiller er i ferd med å ta en fisk, en aksolotl, et rumpetroll eller en svovelkube opp i en bøtte. Avbrytes hendelsen, blir den der den er, og bøtta er som før.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `item` | `item` | nei | Bøtta spilleren holder. |
| `result` | `item` | nei | Bøtta med moben i. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder bøtta. |

## recipe_discover

En spiller er i ferd med å få en oppskrift i oppskriftsboka som de ikke hadde. Avbrytes hendelsen, kommer den ikke inn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `recipe` | `str` | nei | ID-en til oppskriften. |
| `notify` | `bool` | ja | Om klienten viser det til spilleren. |

## inventory_slot_change

Det en plass i inventaret til en spiller holder, har endret seg, uansett hva som endret det. Serveren merker det når den oppdaterer klienten til spilleren, så en plass som endres to ganger før det, kommer én gang.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `slot` | `i32` | nei | Plassen, slik inventarkallene teller dem. |
| `raw_slot` | `i32` | nei | Plassen i menyen spilleren har åpen, eller i menyen til sitt eget inventar. |
| `old` | `item` | nei | Det plassen holdt. Utelates hvis den var tom. Valgfritt. |
| `item` | `item` | nei | Det plassen holder nå. Utelates hvis den er tom. Valgfritt. |
| `triggers` | `bool` | ja | Om advancements som ser på inventaret, får vite om det. |

## container_closing

Menyen en spiller har åpen, er i ferd med å lukkes, med alt fortsatt i plassene og på pekeren. Det en håndterer tar ut av den, får ikke spilleren tilbake.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `reason` | `str` | nei | Hvorfor den lukkes, som i `container_close`. |

## player_op_change

Operatørnivået til en pålogget spiller er et annet, uansett hva som endret det. Serveren har glemt det den har fått svar på om tillatelsene til spilleren, og det en handler sier med `player_set_permissions`, gjelder for kommandoene spilleren får tilsendt nå, og for om spilleren får høre om kommandoen som gjorde det. Hvis et kall fra en plugin kjørte kommandoen, kommer dette når kallet er over.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `old_level` | `i32` | nei | Nivået spilleren hadde, 0 for ingen. |
| `new_level` | `i32` | nei | Nivået spilleren har nå, 0 for ingen. |

## player_arriving

En spiller som er på vei inn, er i ferd med å få sendt sin første liste over kommandoer. Spilleren er pålogget nå, men ingen andre har hørt om det ennå, og `player_join` kommer senere. Det en handler sier med `player_set_permissions`, gjelder for den listen, som sendes én gang. Den utløses også for en spiller som en varm omstart tok med seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## entity_act

En mob, en spiller eller en annen entitet skal til å gjøre noe eller har nettopp begynt. `act` sier hva, og guiden om hendelser har en liste med hva de andre feltene betyr for hver av dem. Avbryter du, skjer det ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `act` | `str` | nei | Hva den gjør, for eksempel `fall_in_love` eller `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nei | Den andre entiteten i det, for eksempel spilleren som matet den. Valgfritt. |
| `at` | `vec3` | nei | Hvor, når det har et sted. Valgfritt. |
| `word` | `str` | ja | Et ord som hører til, for eksempel det nye yrket til en bygding. Tomt når det ikke er noe. |
| `amount` | `f64` | ja | Et tall som hører til, for eksempel i hvor mange ticks. 0 når det ikke er noe. |
| `was` | `f64` | nei | Hva tallet var før, når det endrer seg, for eksempel hvor sint en forvarer er. Valgfritt. |
| `data` | `nbt` | ja | Gjenstanden, byttehandelen eller teksten det gjelder, slik den lagres. Valgfritt. |

## entity_go

En mob skal til å bevege seg. `act` sier hvordan: `find_path`, `jump`, eller `wander`, `swim`, `chase` eller `turn` for en slim. Avbryter du, lar den være. Mobber gjør dette hele tiden, så lytt bare der du trenger det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `act` | `str` | nei | Hva den gjør. |
| `other` | [`handle:entity`](README.md#handles) | nei | Hvem den er ute etter, for en vei eller når en slim jager noen. Valgfritt. |
| `at` | `vec3` | nei | Hvor en vei fører. Valgfritt. |
| `amount` | `f64` | ja | Retningen en slim snur seg i, i grader. 0 for de andre. |

## player_statistic

En av statistikkene til en spiller gikk opp i den siste ticken. Tider og avstander, som går opp hele tiden, utløser den ikke. Avbryter du, blir det gjort om.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `kind` | `str` | nei | Hva slags statistikk, for eksempel `minecraft:mined` eller `minecraft:custom`. |
| `value` | `str` | nei | Hva som telles, for eksempel `minecraft:stone` eller `minecraft:jump`. |
| `was` | `i32` | nei | Hvor mange det var. |
| `now` | `i32` | nei | Hvor mange det er. |

## piglin_barter

En piglin skal til å kaste det den gir i en byttehandel. Avbryter du, gir den ingenting, og gjenstanden den fikk, er borte.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Piglinen. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen dens. |
| `item` | `item` | nei | Hva den fikk. |
| `items` | `list:item` | ja | Hva den gir for det. |

## merchant_trade

En spiller skal til å ta det en byttehandel gir, i menyen til en handler. Et skiftklikk utløser den én gang for hver handel. Avbryter du, blir byttehandelen og det de betaler med, som de er. I motsetning til `player_trade` utløses den også for en handler som en plugin har laget, og en håndterer kan endre byttehandelen. Den kommer først.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `merchant` | [`handle:entity`](README.md#handles) | nei | Bygdingen eller vandrehandleren. Mangler for en handler som en plugin har laget. Valgfritt. |
| `offer` | `nbt` | ja | Byttehandelen, slik en bygding lagrer den. Endrer du den, endres det som betales, ikke det som gis. |
| `gives_xp` | `bool` | ja | Om den gir erfaring, også til handleren. |
| `counts` | `bool` | ja | Om byttehandelen regnes som brukt. |

## player_spawn_set

Gjenoppstandelsespunktet til en spiller skal til å settes, av en seng, et livsanker, `/spawnpoint` eller en annen plugin. Avbryter du, blir det der det var.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `why` | `str` | nei | Hva som setter det: `bed`, `anchor`, `command` eller `plugin`. |
| `world` | [`handle:world`](README.md#handles) | ja | Verdenen det er i. |
| `to` | `vec3` | ja | Blokken. |
| `yaw` | `f32` | ja | Yaw-en de gjenoppstår med. |
| `pitch` | `f32` | ja | Pitch-en de gjenoppstår med. |
| `forced` | `bool` | ja | Om de gjenoppstår der uten seng eller livsanker. |
| `tells` | `bool` | ja | Om de får beskjed. |
| `message` | `text` | ja | Hva de får beskjed om. |

## vehicle_meet

En båt eller en gruvevogn kjørte på en entitet eller en blokk i den siste ticken, eller en entitet gikk på den. Den utløses hver tick de er borti hverandre. Avbryter du, dytter ikke de to hverandre i neste tick, og en mob kommer ikke opp i en gruvevogn. Et fartøy slipper ikke gjennom en blokk av det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen dens. |
| `other` | [`handle:entity`](README.md#handles) | nei | Den andre entiteten, som også kan være en spiller. Valgfritt. |
| `pos` | `block_pos` | nei | Blokken, når det er en. Valgfritt. |
| `motion` | `vec3` | nei | Hvordan den beveget seg da den kjørte på blokken. Valgfritt. |
| `boards` | `bool` | nei | Om den andre entiteten ville gått om bord. |

## mob_move

En mob eller et rustningsstativ flyttet eller snudde seg i den siste ticken. Avbryter du, settes den tilbake der den var. Den utløses hver tick for hver mob som beveger seg, så lytt bare der du trenger det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben eller rustningsstativet. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen dens. |
| `from` | `vec3` | nei | Hvor den var. |
| `to` | `vec3` | ja | Hvor den er nå. |
| `from_yaw` | `f32` | nei | Yaw-en den hadde. |
| `from_pitch` | `f32` | nei | Pitch-en den hadde. |
| `yaw` | `f32` | ja | Yaw-en den har nå. |
| `pitch` | `f32` | ja | Pitch-en den har nå. |

## vehicle_tick

En båt eller en gruvevogn hadde ticken sin, enten den beveget seg eller ikke. Den utløses hver tick for hver eneste en, så lytt bare der du trenger det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen dens. |

## entity_track

En entitet kom så nær at en spiller kan se den, eller forsvant ut av syne for dem. Utløses når ticken er over, og det de får se, vises da. Avbryter du det første, skjules den for dem til de har vært utenfor synsvidde av den. Det andre kan ikke avbrytes. Det utløses også for en som ble skjult slik, og for en som er borte fra verdenen, men ikke når spilleren selv forlater spillet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten, som også kan være en spiller. |
| `on` | `bool` | nei | True når de skal til å se den, false når de ikke gjør det lenger. |
| `gone` | `nbt` | nei | Hva entiteten var, hvis den er borte fra verdenen: en liste med ett compound, med `entity`, `world` og `body`, de lagrede dataene. Valgfritt. |

## equipment_change

Det en mob, et rustningsstativ eller en spiller holder eller har på seg, endret seg i den siste ticken, eller den kom inn i verdenen med noe. Slitasje på en gjenstand er også en endring.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Hvem det gjelder, som også kan være en spiller. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen dens. |
| `changes` | `nbt` | nei | En liste over det som endret seg. Hver har `slot`, for eksempel `mainhand` eller `chest`, gjenstanden `from` og gjenstanden `to`. En gjenstand mangler der plassen var eller er tom. |

## player_input

En spiller trykket på eller slapp en bevegelsestast. `player_state` gir fortsatt det de trykket på før.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `input` | `i32` | nei | Hva de trykker på nå, én bit for hver: 1 fram, 2 bak, 4 venstre, 8 høyre, 16 hopp, 32 snik, 64 sprint. |

## player_use_unknown

En spiller klikket på en entitet serveren ikke har, for eksempel en som en plugin bare har sendt i pakker. Virtuelle objekter utløser `virtual_interact` i stedet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `entity_id` | `i32` | nei | Nummeret klienten deres kjenner den under. |
| `attack` | `bool` | nei | Om de slo den i stedet for å bruke den. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden de brukte. Mangler for et slag. Valgfritt. |
| `at` | `vec3` | nei | Hvor de klikket, sett fra entiteten. Mangler for et slag. Valgfritt. |

## mob_totem

En mob er i ferd med å dø, med mindre en Totem of Undying redder den. Hendelsen kommer enten den holder en eller ikke, men ikke for det en totem aldri redder fra, som tomrommet og `/kill`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder totemet. Mangler hvis ingen av dem gjør det. Valgfritt. |
| `saves` | `bool` | ja | Om den overlever, noe som bruker opp totemet. En håndterer kan også redde den uten et totem. |

## object_damage

En entitet som ikke lever, som en gjenstand på bakken, en erfaringskule, en endekrystall, et shulkerprosjektil eller et rustningsstativ, er i ferd med å bli skadet. Båter og gruvevogner utløser `vehicle_damage`, det som henger utløser `hanging_break`, og mober og spillere utløser `entity_damage`. Et rustningsstativ utløser den også for skade som ikke gjør det noe, men ikke for `/kill` eller tomrommet. Avbryter du, blir den ikke skadet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Det som blir skadet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nei | Den som gjorde det. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `attacker`, for eksempel pilen. Valgfritt. |
| `amount` | `f32` | ja | Skaden. En endekrystall eller et shulkerprosjektil forsvinner uansett hvor stor den er. For et rustningsstativ er det bare om den er 0 som betyr noe, og da skjer det ingenting med det. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## slime_pieces

De mindre som en slim, en magmakube eller en svovelkube deler seg i, er laget og skal til å komme inn i verdenen, etter `slime_split`. Det en håndterer endrer på dem, kommer de med. Avbryter du, blir det ingen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `body` | `nbt` | nei | Hva den som delte seg var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den var i. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nei | De mindre. |

## item_spill

En gjenstand er i ferd med å falle fra en spiller som døde, uten at spilleren kaster den: det som var på pekeren eller i et arbeidsrutenett når spilleren tas ut av verdenen, eller en stabel en håndterer la til i `drops` i `player_death`. Avbryter du, får spilleren den tilbake.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | ja | Stabelen. |
| `uuid` | `str` | nei | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Valgfritt. |
| `entity_id` | `i32` | nei | Nummeret klientene kommer til å kjenne den under. Valgfritt. |
| `nbt` | `nbt` | ja | Det den enheten kommer til å lagre, slik `item_drop` har det. Valgfritt. |
| `spawns` | `bool` | ja | Sett til usann for å la stabelen forsvinne. Avbryting går foran. Valgfritt. |

## armor_stand_death

Et rustningsstativ er i ferd med å gå i stykker eller bli drept. Det har fortsatt på seg det det bærer. Avbryter du, blir det stående som det var.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Rustningsstativet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nei | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nei | Den som gjorde det. Valgfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nei | Det som traff, når det ikke er `attacker`, for eksempel pilen. Valgfritt. |
| `drops` | `list:item` | ja | Det som faller: selve stativet når en spiller eller en pil knuser det, så det det har på seg. Tomt når det blir drept, eller når en spiller i kreativ modus knuser det. Det loot-tabellen har, faller i tillegg. |
| `xp` | `i32` | ja | Erfaringen det legger igjen, 0 hvis ingen handler setter den. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## block_fall

En blokk skal til å falle: sand, grus, en ambolt, stillas, en stalaktitt og lignende. Den fallende blokken det blir, finnes ikke ennå, og `entity_coming` forteller om den. Avbrytes den, blir blokken som den er, til noe ved siden av den endres. `entity_change_block` forteller når den lander.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | ID-en til blokktilstanden som faller, under kjøring. |
| `left` | `u32` | nei | ID-en til blokktilstanden den etterlater, under kjøring, luft eller vann. |

## player_respawned

En spiller har respawnet og er der spilleren skal være. I en hardcore-verden settes spilleren i tilskuermodus rett etter.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |

## player_join_place

Hvor en spiller som er på vei inn, kommer inn i spillet, før chunkene der er lastet. De er ikke pålogget ennå, men håndtaket gir navnet og UUID-en deres så lenge. Den utløses ikke for en spiller som en varm omstart tok med seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen deres. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | ja | Verdenen de kommer inn i. |
| `at` | `vec3` | ja | Hvor i den. Et sted utenfor verdenens grenser endrer ingenting. |
| `yaw` | `f32` | ja | Hvilken vei de kommer til å se. |
| `pitch` | `f32` | ja | Hvor langt opp eller ned. |
| `first` | `bool` | nei | Om de ikke har lagrede data her, så det er et sted ved verdenens startpunkt. |

## login_profile

Det er avgjort hvem en klient er, av øktserveren, autentiseringsleverandøren, en proxy eller, i offline-modus, klientens eget navn, og ingenting annet er sjekket. Avbrytes hendelsen, avvises klienten med begrunnelsen. Profilen kan endres, og da går utestengelsene, hvitelisten, plassen, operatørlisten, spillerfilen og `player_login` etter den nye. En klient avvises også hvis en behandler feiler, eller etterlater et navn eller en UUID ingen spiller kan ha. En behandler som må vente på noe, for eksempel en database, setter `hold`: Da venter denne innloggingen, og ingenting annet, til pluginen kaller `connection_go_on`. Så får den samme behandleren hendelsen igjen, med det den etterlot første gang, og de etter den følger på. Den kan holde den på nytt. En innlogging varer i høyst 30 sekunder, og klienten avvises etter det, eller hvis pluginen som holder den, slås av eller lastes på nytt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. Håndtaket gir navnet og UUID-en de kom med. |
| `address` | `str` | nei | Klientens adresse, eller den videresendte bak en proxy. |
| `transferred` | `bool` | nei | Om den kom ved en overføring. |
| `name` | `str` | ja | Navnet, 1 til 16 skrivbare ASCII-tegn uten mellomrom. Bare en plugin med `auth` kan endre det. |
| `uuid` | `str` | ja | UUID-en som tekst. Bare en plugin med `auth` kan endre den. |
| `properties` | `list:nbt` | ja | Det øktserveren sier om dem, en liste over compounder med `name`, `value` og, hvis den er signert, `signature`. Skinnet er i den som heter `textures`. |
| `reason` | `text` | ja | Hvorfor den avvises, hvis hendelsen avbrytes. |
| `hold` | `bool` | ja | Om denne pluginen holder innloggingen. Hvert kall starter med false. |
| `left` | `bool` | nei | Om klienten forsvant mens en plugin holdt innloggingen. Behandlerne får likevel hendelsen helt til slutt, i opptil et minutt etter at innloggingen begynte, og det de etterlater, fører ikke til noe. |

## sign_written

En klient sendte det spilleren skrev i redigeringen av et skilt. Den utløses før noe er sjekket, så det trenger ikke å være noe skilt der, som når bare klienten ble vist et. Avbrytes hendelsen, skjer det ikke noe mer med teksten, og `sign_change` utløses ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen spilleren er i. |
| `pos` | `block_pos` | nei | Hvor skiltet er, slik klienten sier det. |
| `front` | `bool` | nei | Om det er forsiden av skiltet. |
| `lines` | `nbt` | nei | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## player_entering

Konfigurasjonen til en spiller er ferdig, og de er i ferd med å bli med. Hendelsen starter som avbrutt, med serverens begrunnelse, der serveren avviser dem nå: for en utestengelse som er gitt eller en plass som er tatt etter at de logget inn. Avbryter du, avvises de med begrunnelsen. Opphever du avbrytelsen, slipper de forbi kontrollen som avviste dem, og serverens øvrige kontroller gjelder fortsatt. De avvises også hvis en håndterer ikke fikk kjøre. Den utløses ikke for en spiller en varm omstart tok med seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `address` | `str` | nei | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nei | Om klienten kom via en overføring. |
| `reason` | `text` | ja | Hvorfor de avvises, hvis hendelsen avbrytes. |
| `waived` | `text` | nei | Hvorfor serveren ville ha avvist dem hvis ikke en plugin hadde sluppet dem forbi den kontrollen ved `player_login`. Valgfritt. |

## block_command

En kommandoblokk, eller en gruvevogn med en, er i ferd med å kjøre kommandoen sin. Avbryter du, kjøres den ikke, og den får 0 vellykkede kjøringer. Å endre `command` krever `console`, og gir `missing_capability` uten.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den er i. |
| `pos` | `block_pos` | nei | Kommandoblokken. Valgfritt. |
| `minecart` | [`handle:entity`](README.md#handles) | nei | Gruvevognen med en kommandoblokk. Valgfritt. |
| `name` | `str` | nei | Navnet den går under: navnet den har fått, eller `@`. |
| `command` | `str` | ja | Kommandoen slik den er skrevet, med eller uten en `/` først. |

## player_lunge

En spiller er i ferd med å gjøre et utfall med spydet sitt, etter det selve støtet gjorde. Avbryter du, blir de stående der de er, uten slitasjen, utmattelsen og lyden fra utfallet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `power` | `i32` | ja | Hvor kraftig det er: nivået på fortryllelsen på spydet. Dyttet og utmattelsen øker med det. Alle tall går an: 0 dytter dem ikke, og et tall under det dytter dem bakover. |

## player_effect_end

En spiller har ikke lenger en effekt. Ved død kommer den når spilleren tas ut av verdenen, før det som ligger i markøren og byggerutenettet faller, og ellers ved neste plugin-barriere. En bonus fra det spilleren har på seg, regnes ikke med.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten. |
| `duration` | `i32` | nei | Antall tick den hadde igjen, -1 for ubegrenset. |
| `amplifier` | `i32` | nei | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nei | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nei | Hvorfor den er borte: `expired`, `death`, `totem`, `consume`, `command`, `plugin` eller `other`. |
| `all` | `bool` | nei | Om alle effektene forsvant på én gang, som med melk. |

## player_effect_give

Serveren er i ferd med å gi en spiller en effekt: fra en kommando, et beacon, en conduit, en totem eller et vesen. Avbrytes den, blir effektene som de er. Potions, mat, skyer og piler med potion har `effect_apply` i stedet, og det en plugin gir har denne bare med `told` i sin `entity_act`.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten. |
| `duration` | `i32` | nei | Antall tick, -1 for ubegrenset. |
| `amplifier` | `i32` | nei | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nei | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nei | Hva som gir den: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (en spektralpil), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` eller `other`. |
| `replaces` | `bool` | nei | Om den endrer det spilleren har. Usann når effekten spilleren har av denne typen er sterkere eller varer lenger. |
| `source` | [`handle:entity`](README.md#handles) | nei | Entiteten den kommer fra, hvis det finnes en. Valgfritt. |
| `current_duration` | `i32` | nei | Gjenværende tick av effekten spilleren har av denne typen. Valgfritt. |
| `current_amplifier` | `i32` | nei | Forsterkningen til effekten spilleren har av denne typen. Valgfritt. |
| `current_flags` | `i32` | nei | Flaggene til effekten spilleren har av denne typen. Valgfritt. |

## player_effect_expire

En spillers effekt har løpt ut og er i ferd med å forsvinne. Avbrytes den, blir effekten værende uten tick igjen og gjør ingenting, og hendelsen kommer igjen på neste tick til den får forsvinne. En effekt som skjuler en lengre av samme type, viker for den uten denne hendelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten. |
| `duration` | `i32` | nei | Antall tick igjen: 0, eller flere når den slutter tidlig, slik absorpsjon gjør når den er brukt opp. |
| `amplifier` | `i32` | nei | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nei | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |

## block_shear

En spiller er i ferd med å bruke saks på en blokk: for å skjære ut et gresskar, ta voksplater fra en bikube eller hindre en plante i å vokse.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `item` | `item` | nei | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder den. |
| `items` | `list:item` | ja | Det som faller. |

## structure_locate

Serveren er i ferd med å lete etter den nærmeste strukturen, for en kommando, en delfin eller et enderøye. Avbryting finner ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `from` | `block_pos` | nei | Hvor den leter fra. |
| `structures` | `list:str` | ja | Strukturene den leter etter, som en liste av ID-er. |
| `radius` | `i32` | ja | Hvor langt ut den leter, i celler av strukturenes plassering, hver så bred som `spacing`. En kommando går videre forbi den hvis den ikke endres. |
| `found` | `nbt` | ja | Et svar som tas uten å lete: `structure`, og `pos` som tre heltall. Valgfritt. |

## difficulty_change

Vanskelighetsgraden ble endret. Den kommer for hver verden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `difficulty` | `i32` | nei | Vanskelighetsgraden: 0 fredelig, 1 lett, 2 normal, 3 vanskelig. |
| `reason` | `str` | nei | `command`, `player` for en operatørs egen meny, eller `plugin`. |
| `actor` | `nbt` | nei | Den som endret den, som et compound med `uuid` i fire heltall. Valgfritt. |

## beacon_change

En spiller er i ferd med å betale et fyrlys for effektene det gir. Avbryting lar fyrlyset og betalingen være som de er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Fyrlyset. |
| `primary` | `str` | ja | Den første effekten, for eksempel `minecraft:speed`, eller tom for ingen. |
| `secondary` | `str` | ja | Den andre effekten, eller tom for ingen. |
| `consume` | `bool` | ja | Om betalingen brukes opp. |

## raid_change

Et raid er i ferd med å starte eller bli verre, sendte en bølge eller tok slutt. Avbryting gjør bare noe for det første, og spilleren mister raidvarselet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `what` | `str` | nei | `trigger` for en spillers raidvarsel, `wave`, `finish` for et som er vunnet eller tapt, eller `stop` for et som er over og forsvinner. |
| `raid` | `nbt` | nei | Raidet, slik `raids` i `world_look` har det. |
| `reason` | `str` | nei | Hvorfor det stopper: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` eller `rule` for spillregelen. Tom for de andre. |
| `actor` | `nbt` | nei | Spilleren med varselet, som et compound med `uuid` i fire heltall. Valgfritt. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nei | Raiderne i bølgen. Valgfritt. |
| `leader` | [`handle:entity`](README.md#handles) | nei | Hvem av dem som bærer banneret. Valgfritt. |
| `winners` | `nbt` | nei | Spillerne som vant det, som en liste av UUID-er, hver i fire heltall. Tom for et tapt raid. Valgfritt. |

## border_change

En kommando eller en plugin er i ferd med å endre en verdens grense, eller grensen er ferdig med å vokse eller krympe. Avbryting av de to første lar den være som den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `what` | `str` | nei | `size`, `center`, eller `finish` når det er ferdig. |
| `was` | `f64` | nei | Hvor bred den er nå, eller var før den flyttet seg. |
| `size` | `f64` | ja | Hvor bred den blir. Holdes mellom 1 og 59999968. |
| `ticks` | `i64` | ja | Over hvor mange tick, eller 0 med en gang. |
| `from` | `vec3` | nei | Midten nå, med `y` lik 0. |
| `to` | `vec3` | ja | Midten den får. |

## beacon_effect

Et fyrlys er i ferd med å gi en spiller en effekt, slik det gjør hvert fjerde sekund.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Fyrlyset. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `effect` | `nbt` | ja | Effekten, slik en entitets lagrede data har den: `id`, `amplifier`, `duration`, `ambient`, `show_particles` og `show_icon`. |
| `primary` | `bool` | nei | Om det er fyrlysets første effekt og ikke den andre. |

## anvil_damage

En ambolt er i ferd med å bli slitt av det en spiller gjorde på den. Avbryting lar den være som den er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Ambolten. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `was` | `u32` | nei | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | ja | Blokktilstands-ID-en under kjøring den får. Luft der den går i stykker. |

## target_hit

Noe som ble kastet eller skutt traff en blink, som er i ferd med å gi signalet sitt. Avbryting holder den stille.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blinken. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Det som traff den. |
| `side` | [`enum:Face`](types.md#face) | nei | Siden det traff. |
| `signal` | `i32` | ja | Hvor sterkt signalet er, fra 0 til 15. |

## vault_change

Et hvelv er i ferd med å skifte tilstand eller vise en annen gjenstand. Avbryting lar det være som det er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Hvelvet. |
| `what` | `str` | nei | `state` eller `display`. |
| `was` | `str` | nei | Tilstanden nå, for eksempel `inactive`. |
| `state` | `str` | nei | Tilstanden det får. |
| `item` | `item` | ja | Gjenstanden det er i ferd med å vise. Valgfritt. |
| `actor` | `nbt` | nei | Spilleren som satte inn nøkkelen sin, som et compound med `uuid` i fire heltall. Valgfritt. |

## block_loot

Byttet som et hvelv eller en prøvelsesspawner gir, er trukket og er i ferd med å komme ut. Avbryting lar ingenting være igjen av det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `table` | `str` | nei | Byttetabellen, for eksempel `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | ja | Det som kom av den. |
| `actor` | `nbt` | nei | Spilleren som åpnet et hvelv, som et compound med `uuid` i fire heltall. Valgfritt. |

## block_hears

En spillhendelse når en skulksensor, en skulkskriker, en warden eller en allay som ikke er opptatt med en annen. Den kommer før det sjekkes om det er en vegg mellom dem.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Sensoren eller skrikeren, eller blokken øynene til en warden eller en allay er i. |
| `event` | `str` | nei | Spillhendelsen, for eksempel `minecraft:step`. |
| `hears` | `bool` | ja | Om den hører det. |
| `actor` | `nbt` | nei | Den som lagde det, som et compound med `uuid` i fire heltall. Valgfritt. |

## lock_check

En spiller er i ferd med å åpne en blokk som kan ha lås, for eksempel en kiste, en ovn eller et fyrlys. Den kommer før låsen og gjenstanden de holder blir sett på, én gang for hver halvdel av en stor kiste.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Beholderen. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | ja | Det som prøves som nøkkel, der den har lås. Valgfritt. |
| `result` | `i32` | ja | Om den åpnes: 0 etter låsen og nøkkelen, 1 uansett, 2 ikke i det hele tatt. |
| `message` | `text` | ja | Teksten de får der den forblir lukket, eller ingen. Valgfritt. |
| `sound` | `str` | ja | Lyden de hører da, eller tom for ingen. |

## egg_form

Drageegget er i ferd med å dukke opp, idet den første dragen dør.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Stedet. |
| `was` | `u32` | nei | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | ja | Blokktilstands-ID-en under kjøring den får. |

## block_break_block

Vann som renner inn eller et stempel ødelegger en blokk, og det blokken slipper er i ferd med å komme ut.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken som ryker. |
| `state` | `u32` | nei | Blokktilstands-ID-en dens under kjøring. |
| `from` | `block_pos` | nei | Vannet eller stempelet som ødelegger den. |
| `items` | `list:item` | ja | Det den slipper. |

## block_act

En blokk gjør noe av seg selv som ingen annen hendelse forteller om. Bare `bloom` kan avbrytes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken, eller for `bloom` stedet ladningen starter fra. |
| `what` | `str` | nei | `beacon_on` og `beacon_off` når et fyrlys begynner og slutter å virke, `dispense_fail` for en tom utskyter eller dropper, eller `bloom` for en sculk-katalysator som tar opp en ladning. |
| `effect` | `bool` | ja | Om klikket til `dispense_fail` høres. Valgfritt. |
| `from` | `block_pos` | nei | Katalysatoren til `bloom`. Valgfritt. |
| `charge` | `i32` | ja | Ladningen til `bloom`, høyst 1000. Valgfritt. |

## block_can_build

En spiller prøver å plassere en blokk, og serveren har funnet ut om den får plass. Den utløses før `block_place`, og også når blokken ikke får plass.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Hvor den skal stå. |
| `state` | `u32` | nei | Blokktilstands-ID-en dens under kjøring. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden som holder blokken. |
| `allowed` | `bool` | ja | Om den kan stå der. |

## block_crack

Sprekkene i en blokk noen hogger på, eller i en dør en zombie ødelegger, endrer seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `stage` | `i32` | nei | Hvor langt det er kommet, fra 0 til 10, eller -1 når sprekkene forsvinner. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som hogger. Valgfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Vesenet som ødelegger den. Valgfritt. |

## spawn_change

Startpunktet til en verden ble flyttet, eller en plugin satte det der det alt var.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen det er i nå. |
| `was_world` | [`handle:world`](README.md#handles) | nei | Verdenen det var i. |
| `was` | `block_pos` | nei | Hvor det var. |
| `was_yaw` | `f32` | nei | Hvilken vei det vendte. |
| `was_pitch` | `f32` | nei | Hvor langt opp eller ned det vendte. |

## brew_mix

Spør om en stabel i et bryggestativ, for en blanding `brew_mix_add` fikk med `calcite:asks`. Et svar gjelder den slags stabel i det stativet i ett sekund.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Bryggestativet. |
| `mix` | `str` | nei | ID-en til blandingen. La blandingene til andre plugins være. |
| `ingredient` | `bool` | nei | Om den er i plassen til ingrediensen, og ikke i en til flasker. |
| `item` | `item` | nei | Stabelen. Den mangler for en plass uten flaske, som en brygging som er ferdig, også fyller hvis blandingen tar den. Valgfritt. |
| `takes` | `bool` | ja | Om blandingen tar den. Til å begynne med er det usant. |

## custom_click

En klient i spill klikket på en tekst eller en knapp i en dialog med et klikk av typen `custom`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist. Klikk i virtuelle dialoger meldes ikke, og heller ikke dem en klient sender mens den konfigureres, før spilleren kommer inn.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `id` | `str` | nei | ID-en til klikket. |
| `payload` | `nbt` | nei | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Valgfritt. |

## whitelist_toggled

Hvitelisten er i ferd med å bli slått på eller av, med `/whitelist`, fra administrasjonsserveren eller av en plugin.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `on` | `bool` | nei | Om den er på etterpå. |

## whitelist_change

En spiller er i ferd med å bli satt på hvitelisten eller tatt av den, med `/whitelist`, fra administrasjonsserveren eller av en plugin. Avbryter du, blir hvitelisten som den er. Den utløses ikke når filen leses på nytt eller hele listen tømmes.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `name` | `str` | nei | Navnet deres, tomt hvis det ikke er kjent. |
| `uuid` | `str` | nei | UUID-en deres, med små bokstaver og bindestreker. |
| `add` | `bool` | nei | True hvis de blir satt på den, false hvis de blir tatt av. |

## query

Et program ba om statusen til serveren over GameSpy4-query, som slås på med `enable-query`. Endrer du feltene, endres svaret. En tick utløser høyst 16, og en forespørsel utover det får serverens eget svar. Den fulle statusen beholdes i 5 sekunder, slik Minecraft gjør, og sendes på nytt uten å spørre.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `address` | `str` | nei | Adressen den kom fra. |
| `full` | `bool` | nei | Om den ba om den fulle statusen. Den enkle har ikke med `game_version`, `server_version`, `players` og `plugins`. |
| `motd` | `str` | ja | Dagens melding. |
| `game_version` | `str` | ja | Minecraft-versjonen. |
| `map` | `str` | ja | Navnet på verdenen. |
| `online` | `i32` | ja | Antall spillere. |
| `max_players` | `i32` | ja | Hvor mange spillere det er plass til. |
| `port` | `i32` | ja | Porten til serveren. |
| `host` | `str` | ja | Adressen til serveren. |
| `server_version` | `str` | ja | Serverprogrammet og versjonen av det. Tom hvis `query-plugins` er av eller det ikke er noen plugins. |
| `players` | `list:str` | ja | Navnene på spillerne. |
| `plugins` | `list:str` | ja | Pluginene, hver med navn, et mellomrom og versjonen. |

## connection_configured

En klient er ferdig med konfigurasjonen, bortsett fra plassen spilleren får i verdenen, som gjøres klar etterpå. En plugin som setter `hold`, holder klienten her til den kaller `connection_go_on`. Holder flere plugins den, går den videre når alle har sluppet den. En plugin som slås av eller lastes på nytt, slipper alle tilkoblingene den holdt. Serveren sender fortsatt keep-alive og kobler fra en klient som ikke svarer. En klient som holdes, er ikke pålogget og regnes ikke med i `max-players`, som sjekkes ved innlogging og igjen når spilleren kommer inn. Holdes en klient i 5 minutter, står det én gang i loggen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som logger inn. De er ikke pålogget ennå. |
| `hold` | `bool` | ja | Om denne pluginen holder tilkoblingen. Hver plugin får false til å begynne med. |

## configuration_click

En klient under konfigurasjon klikket på en knapp i en dialog med et klikk av typen `custom`. I spill er det `custom_click`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som logger inn. De er ikke pålogget ennå. |
| `id` | `str` | nei | ID-en til klikket. |
| `payload` | `nbt` | nei | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Valgfritt. |

## cookie_answer

En klient svarte på en informasjonskapsel denne pluginen spurte etter med `connection_act`. Ingen andre plugins hører det.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen, under konfigurasjon eller i spill. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren til tilkoblingen. Under konfigurasjon er de ikke pålogget ennå. |
| `key` | `str` | nei | Nøkkelen til informasjonskapselen. |
| `value` | `nbt` | nei | Innholdet i informasjonskapselen, en rekke byte. Mangler hvis klienten ikke har den. Valgfritt. |

## code_of_conduct

En klient under konfigurasjon er i ferd med å få reglene for oppførsel, som spilleren må godta for å komme inn. Den utløses også når serveren ikke har noen, så en håndterer kan gi noen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nei | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som logger inn. De er ikke pålogget ennå. |
| `text` | `str` | ja | Teksten, på språket til klienten hvis serveren har den. Mangler hvis serveren ikke har noen. En tom ber ikke om noe, og en på over 32767 tegn endrer ingenting. Valgfritt. |

## player_loaded

Klienten til en spiller sier at den har lastet inn verdenen rundt spilleren, eller har ikke sagt det innen 60 ticks etter at spilleren kom inn eller gjenoppsto. Fram til da ser serveren bort fra hvordan spilleren beveger seg og hva spilleren gjør. Hendelsen kommer også når klienten har lastet inn en annen verden spilleren har reist til, og det venter serveren ikke på.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `timeout` | `bool` | nei | Om de 60 tickene er gått uten at klienten har sagt det. |

## bundle_select

En spiller gikk til en annen gjenstand i en bunt i menyen som er åpen, eller i inventaret. Den kommer ut først.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nei | Plassen til bunten i menyen. |
| `item` | `item` | nei | Bunten. |
| `from` | `i32` | nei | Plassen til gjenstanden som var valgt før, fra 0, eller -1 for ingen. |
| `to` | `i32` | nei | Plassen til den som er valgt nå, på samme måte. |

## trade_result

Det en handelsmann gir for betalingen i menyen ble funnet på nytt, fordi en betaling eller det valgte tilbudet endret seg.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren som handler. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `index` | `i32` | nei | Plassen til tilbudet betalingen kjøper, fra 0, eller -1 for ingen. |
| `result` | `item` | nei | Det den gir. Det mangler når betalingen ikke kjøper noe. Valgfritt. |

## hopper_transfer

En trakt eller en gruvevogn med trakt er i ferd med å lete gjennom en beholder etter en gjenstand å flytte. Den kommer før `item_move`, én gang for alle plassene i beholderen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Trakten, eller blokken gruvevognen er i. |
| `from` | `nbt` | nei | Beholderen den leter gjennom, som i `item_move`. |
| `to` | `nbt` | nei | Beholderen gjenstanden ville gått inn i, på samme måte. |
| `pushes` | `bool` | nei | Om det er den første beholderen som flytter den, og ikke den andre. |
| `blocked` | `list:i32` | ja | Plassene i den første beholderen som ingenting får forlate. Til å begynne med er den tom. |

## hopper_search

En trakt eller en gruvevogn med trakt ser etter en beholder å ta fra eller legge i. Den kommer ved hvert forsøk, så gjør lite her.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Trakten, eller blokken gruvevognen er i. |
| `pushes` | `bool` | nei | Om den ser etter en å legge i, og ikke en å ta fra. |
| `search` | `block_pos` | nei | Der den ser. |
| `found` | `nbt` | ja | Beholderen som er der, som i `item_move`, eller en tom compound for ingen. En blokk i denne verdenen som settes her, brukes i stedet. |

## item_cooldown

Gjenstander hos en spiller er i ferd med å kjøles ned. Avbryting lar dem være klare til bruk.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `group` | `str` | nei | Gruppen av gjenstander som kjøles ned: ID-en gjenstandene oppgir, eller gjenstandens egen. |
| `item` | `str` | nei | Gjenstanden som ble brukt. Den mangler når bare en gruppe ble oppgitt. Valgfritt. |
| `ticks` | `i32` | ja | I hvor mange ticks. |

## loom_select

En spiller velger et mønster i en vevstol. Avbryting lar det som var valgt før, stå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `pattern` | `str` | ja | ID-en til mønsteret. Et annet som settes her, veves i stedet. |

## stonecutter_select

En spiller velger en oppskrift i en steinsag. Avbryting lar den som var valgt før, stå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `recipe` | `str` | ja | ID-en til oppskriften. En annen for den samme gjenstanden som settes her, velges i stedet. |

## lectern_page

En spiller blar i en bok på en lesepult. Avbryting lar siden stå.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Lesepulten. |
| `item` | `item` | nei | Boken. |
| `from` | `i32` | nei | Siden den er åpen på, fra 0. |
| `to` | `i32` | ja | Siden den blir åpen på. |
| `jump` | `bool` | nei | Om spilleren valgte siden, og ikke bladde til den neste eller den forrige. |

## lectern_insert

En spiller legger en bok på en lesepult. Avbryting lar den bli i hånden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Lesepulten. |
| `item` | `item` | ja | Boken. En annen som settes her, legges på lesepulten i stedet. |

## map_fill

En spiller brukte et tomt kart, og et nytt kart ble laget.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Det tomme kartet, slik det var. |
| `map` | `item` | ja | Det nye kartet. En annen gjenstand som settes her, får spilleren i stedet. |

## item_pick

En spiller plukker en blokk eller en enhet med den midterste museknappen, for å få gjenstanden. Avbryting lar inventaret være som det er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. Valgfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Enheten. Valgfritt. |
| `item` | `item` | nei | Gjenstanden den plukkes som. |
| `data` | `bool` | nei | Om spilleren også ba om det blokken inneholder. |
| `to` | `i32` | ja | Plassen på hurtiglinjen den havner på, fra 0 til 8. |
| `from` | `i32` | ja | Plassen i inventaret den kommer fra, eller -1 når spilleren ikke har den. |

## equipment_swap

En spiller tar på seg det som er i hånden, ved å bruke det. Avbryting lar det bli i hånden.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `item` | `item` | nei | Det som er i hånden. |
| `slot` | `str` | nei | Der det havner: `head`, `chest`, `legs`, `feet`, `body`, `saddle` eller `offhand`. |
| `worn` | `item` | nei | Det spilleren har på seg der. Valgfritt. |

## recipe_place

En spiller klikket på en oppskrift i oppskriftsboken, som legger ingrediensene i rutenettet. Avbryting lar rutenettet være som det er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `info` | `nbt` | nei | Det `menu_info` sier om menyen. |
| `recipe` | `str` | ja | ID-en til oppskriften. En annen som settes her, brukes i stedet. |
| `all` | `bool` | ja | Om så mange som det er plass til, går inn, og ikke én til av hver. |

## recipe_book_settings

En spiller åpnet eller lukket en oppskriftsbok, eller endret om den bare viser det spilleren kan lage.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `book` | `str` | nei | Hvilken: `crafting`, `furnace`, `blast_furnace` eller `smoker`. |
| `open` | `bool` | nei | Om den er åpen. |
| `filtering` | `bool` | nei | Om den bare viser det spilleren kan lage. |

## compost

En gjenstand er i ferd med å havne i en kompostbinge, fra en spiller eller en trakt. Avbryting lar gjenstanden og kompostbingen være som de er. Det som kommer fra en trakt, kan ikke avbrytes, for da har gjenstanden alt forlatt den. Det en bonde legger i, meldes ikke.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Kompostbingen. |
| `item` | `item` | nei | Gjenstanden. |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren den er fra. Valgfritt. |
| `levels` | `i32` | ja | Hvor mange lag den legger til. Med 0 forsvinner gjenstanden, og kompostbingen blir som den er. |

## dispenser_shear

En dispenser skal til å klippe en mob foran seg. Avbryter du, blir moben og saksen som de er.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Dispenseren. |
| `item` | `item` | nei | Saksen. |
| `items` | `list:item` | ja | Det som klippes av. |

## entity_coming

En entitet er i ferd med å komme inn i verdenen sin. Avbryter du, slipper den ikke inn, og det samme skjer om du fjerner den. En håndterer kan lese og endre den gjennom håndtaket som enhver annen entitet, og ingen ser den før alle er ferdige. Utløses ikke for det som er lagret eller generert med en chunk eller en spiller, det som kommer fra en annen dimensjon, eller det en plugin spawner midt i sitt eget kall.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nei | Hvorfor entiteten spawner. |
| `why` | `str` | nei | Hvorfor den spawner, mer nøyaktig enn `reason`: et ord som `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` for en plugins, eller `default` når ingen av dem passer. Det kan komme flere. Valgfritt. |
| `kind` | `str` | nei | Typen, for eksempel `minecraft:zombie`. Valgfritt. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. Valgfritt. |
| `at` | `vec3` | nei | Hvor den kommer. Valgfritt. |
| `placer` | [`handle:player`](README.md#handles) | nei | Spilleren som setter den ned, for det som settes ned fra en gjenstand: et maleri, en ramme, en knute på et bånd, en båt, en gruvevogn, et rustningsstativ, en enderkrystall eller en pute. Valgfritt. |
| `on` | `block_pos` | nei | Blokken `placer` setter den ned på. Valgfritt. |
| `face` | [`enum:Face`](types.md#face) | nei | Siden av den blokken. Valgfritt. |
| `hand` | [`enum:Hand`](types.md#hand) | nei | Hånden `placer` bruker. Valgfritt. |
| `stack` | `item` | nei | Gjenstanden `placer` holder. Valgfritt. |
| `made_of` | [`handle:entity`](README.md#handles) | nei | Entiteten som blir til denne. `why` sier hvordan: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` eller `sheared`. Den er der fortsatt, og blir hvis dette avbrytes. Valgfritt. |
| `old_goes` | `bool` | ja | Om `made_of` forsvinner selv om dette avbrytes, så det ikke blir noen av dem. Usant til å begynne med, og bare med når `made_of` er det. Valgfritt. |
| `dropper` | [`handle:entity`](README.md#handles) | nei | Entiteten som slipper den, for en gjenstand. Valgfritt. |
| `bolt` | [`handle:entity`](README.md#handles) | nei | Lynet som gjør `made_of` til denne. Valgfritt. |
| `spawner` | `block_pos` | nei | Spawneren eller prøvespawneren den kommer fra, når det er en blokk. Valgfritt. |
| `thrower` | [`handle:player`](README.md#handles) | nei | Spilleren som kaster den, for det som kastes fra en gjenstand: en snøball, et egg, en enderperle, en eliksir, en erfaringsflaske, en vindladning, en trefork eller en fyrverkerirakett. `hand` og `stack` er da deres. Valgfritt. |
| `spends` | `bool` | ja | Om kastet bruker opp én av `stack`. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## entity_left

En entitet gikk ut av verdenen: drept, forkastet, despawnet, lastet ut eller på vei til en annen verden. Utløses når ticken slutter.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten. Den er borte, så bare `body` sier hva den var. |
| `reason` | `str` | nei | Vanillas grunn til fjerning: `killed`, `discarded`, `unloaded_to_chunk` eller `changed_dimension`. |
| `why` | `str` | nei | Hvorfor den ble borte, mer nøyaktig enn `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` eller `discard`. Valgfritt. |
| `body` | `nbt` | nei | Hva den var: de lagrede dataene med `id` og `UUID`. Valgfritt. |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen den var i. Valgfritt. |
| `at` | `vec3` | nei | Hvor den var. Valgfritt. |

## mob_target

En mob skal til å velge et mål, eller gir opp det den har. Avbryter du, blir det som før, og en behandler kan gi den et annet. Mober som styres av minner, som pigliner og landsbyboere, meldes det ikke om. Hendelsen kommer også før en mob følger etter maten en spiller har i hånden, hver gang den ser etter en, annethvert tick eller, for en som styres av minner, hvert tjuende, og før en erfaringskule beveger seg mot en spiller og når den har mistet spilleren. En mob med minner som alt følger etter, fortsetter når det avbrytes, og andre stopper.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben eller erfaringskulen. |
| `target` | [`handle:entity`](README.md#handles) | ja | Det nye målet. Utelates hvis moben ikke har noe mål. Valgfritt. |
| `was` | [`handle:entity`](README.md#handles) | nei | Målet den har. Utelates hvis den ikke har noe. Valgfritt. |
| `why` | `str` | nei | Hvorfor: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` eller `tempt`, for mat, eller `forgot_target` eller `target_died` når den gir opp målet. Valgfritt. |

## explosion_blocks

En eksplosjon har skadet og skjøvet det den nådde, og skal til å ødelegge blokker. Avbryter du, blir de stående, og eksplosjonen verken ses eller høres. Vil du stoppe hele, avbryt `explosion`, som kommer før noen blir skadet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `center` | `vec3` | nei | Midtpunktet. |
| `power` | `f32` | nei | Styrken. |
| `blocks` | `list:block_pos` | ja | Blokkene den ødelegger, uten luft. En håndterer kan ta noen ut og legge andre til. |
| `effect` | `str` | nei | Hva den gjør med dem: `destroy`, `destroy_with_decay`, der noe av det de slipper går tapt, eller `trigger`, slik en vindladning åpner dører. |
| `yield` | `f32` | ja | Hvor mye av det blokkene slipper som blir igjen, fra 0 for ingenting til 1 for alt. Med `destroy_with_decay` er det 1 delt på styrken. Et endelig tall på minst 0. |
| `source` | `str` | nei | Typen til entiteten som eksploderte, eller tom uten noen. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Valgfritt. |
| `uuid` | `str` | nei | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Valgfritt. |
| `actor` | `nbt` | nei | Den som utløste den, som et compound med `uuid` i fire heltall, når serveren vet det. Valgfritt. |
| `gone` | `nbt` | nei | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Valgfritt. |

## log_lines

Serveren har skrevet noe i loggen: egne linjer, som hvem som kom inn, det som sies i chatten, og advarsler, og linjene til plugins. Krever rettigheten `server_log`. Hendelsen kommer når en runde i serverens løkke er over, med alle linjene den skrev, altså litt etter det de handler om. Linjer som oppstår på grunn av denne hendelsen, som en som en behandler skriver, meldes ikke videre. Når ingen plugin lytter, koster det ingenting.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | nei | Linjene, den eldste først. Hver av dem er en compound med `level`, tallet til et `LogLevel`, `text`, `thread`, navnet på tråden, og `time`, i millisekunder siden 1970. En linje fra en plugin har også `plugin`, ID-en til pluginen, og `name`, det som står i klammer foran teksten i loggen. En plugin får også sine egne linjer. Hver kommando en spiller kjører, er en linje som `Alex issued server command: /home`, som ikke står i selve loggen. En tekst på mer enn 32 000 byte blir kuttet. |

## redstone_switch

Redstone er i ferd med å slå en blokk av eller på, eller gi den en annen strøm. Støv har `redstone_change` i stedet. Hendelsen kommer for spaker, knapper, trykkplater, snubletrådkroker, repeatere, komparatorer, observatører, lamper, fakler, skinner, kommandoblokker, blinker, dagslyssensorer, bjeller, dører, luker, grinder, noteblokker, kobberpærer, hyller, dragehoder, fellekister, lynavledere, lesepulter og sculk-sensorer. Den kommer ikke for utskytere, droppere, trakter, stempler, crafterblokker og platespillere.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | nei | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nei | Verdenen. |
| `pos` | `block_pos` | nei | Blokken. |
| `old_power` | `i32` | nei | Strømmen den har nå: 0 eller 15 for en blokk som bare er av eller på. |
| `new_power` | `i32` | ja | Strømmen den skal få, fra 0 til 15. Trykkplater, blinker, dagslyssensorer og sculk-sensorer tar det som settes her. Alle andre blokker forblir som de er når dette ikke lenger er strømmen de skulle få. En fellekiste gir hvor mange som har den åpen, uansett hva som settes. |

## block_uncover

Børsten til en spiller er i ferd med å avdekke itemet i mistenkelig sand eller grus, som deretter blir til vanlig sand eller grus. Den kommer ikke for en blokk uten noe i. Avbrytes den, faller ikke itemet, og det er tapt.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nei | Spilleren. |
| `pos` | `block_pos` | nei | Blokken. |
| `state` | `u32` | nei | ID-en til blokktilstanden den har nå, under kjøring. |
| `item` | `item` | ja | Det som faller. Med en tom stabel faller ingenting. |
| `item_data` | `nbt` | ja | Det et plugin har gitt itementiteten som faller. Det flettes inn i itemet når det kommer til verden, slik `nbt` i `item_drop` gjør, og itemet får dens `UUID`. Mangler til et plugin setter det. Valgfritt. |

## mob_pickup

En mob er i ferd med å plukke opp en itementitet. Den har fortsatt det den hadde, og itemet ligger der helt. Avbryter du, blir itemet liggende, og moben prøver igjen i neste tick så lenge det er innen rekkevidde, med denne hendelsen hver gang. Den kommer ikke mens spillregelen `mob_griefing` er av, siden mober da ikke plukker opp noe.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | nei | Moben. |
| `entity` | [`handle:entity`](README.md#handles) | nei | Itementiteten. |
| `item` | `item` | nei | Stabelen dens. |
| `remaining` | `i32` | nei | Hvor mange av dem som blir liggende. |
| `takes` | `bool` | ja | Om moben tar det av seg selv. Usann for noe den ville latt ligge, for eksempel et dårligere sverd enn sitt eget eller det en panda ikke spiser. Hendelsen kommer hvert tick for det også, og moben tar itemet hvis du setter den til sann. |

## mob_effect_end

En effekt på en mob eller et rustningsstativ er i ferd med å forsvinne: den har løpt ut, en kommando tar den, eller den går med døden. Avbrytes den, blir effekten værende. En som har løpt ut, har da ingen tick igjen og gjør ingenting, og hendelsen kommer igjen på neste tick til den får forsvinne. Ved død kommer hendelsen når kroppen tas ut av verdenen, og da gjør det ingenting å avbryte. En effekt som skjuler en lengre av samme type, viker for den uten denne hendelsen.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben eller rustningsstativet. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten. |
| `duration` | `i32` | nei | Antall tick igjen, 0 når den har løpt ut og -1 for ubegrenset. |
| `amplifier` | `i32` | nei | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nei | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nei | Hvorfor den forsvinner: `expired`, `command` eller `death`. |
| `all` | `bool` | nei | Om alle effektene forsvinner på én gang, som ved død. |
| `gone` | `nbt` | nei | Det den var, om en død alt har tatt den ut av verdenen: en liste med én compound, med `entity`, `world` og `body`, de lagrede dataene. Valgfritt. |

## mob_effect_give

En kommando er i ferd med å gi en mob eller et rustningsstativ en effekt. Avbrytes den, blir effektene som de er. Potions, skyer og piler med potion har `effect_apply` i stedet.

| ID | Siden | Kontekster | Kan avbrytes | Funksjon |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | ja | `core` |

| Felt | Type | Kan endres | Beskrivelse |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nei | Moben eller rustningsstativet. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nei | Effekten. |
| `duration` | `i32` | nei | Antall tick, -1 for ubegrenset. |
| `amplifier` | `i32` | nei | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nei | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nei | Hva som gir den. Foreløpig er det alltid `command`. |
| `replaces` | `bool` | nei | Om den endrer det entiteten har. Usann når effekten den har av denne typen er sterkere eller varer lenger. |
| `current_duration` | `i32` | nei | Gjenværende tick av effekten entiteten har av denne typen. Valgfritt. |
| `current_amplifier` | `i32` | nei | Forsterkningen til effekten entiteten har av denne typen. Valgfritt. |
| `current_flags` | `i32` | nei | Flaggene til effekten entiteten har av denne typen. Valgfritt. |
