---
title: Slik lager du en Minecraft-plugin uten Java
description: Fire måter å utvide en Minecraft-server på uten å skrive Java, med datapacks, Skript, Kotlin eller Calcite, og en første plugin med en kommando og en melding når noen kommer inn.
---

# Slik lager du en Minecraft-plugin uten Java

| Måte | Virker på | Du skriver |
| --- | --- | --- |
| [Datapack](#data-packs) | Alle Java Edition-servere | Minecraft-kommandoer og JSON |
| [Skript](#skript) | Paper | Setninger på engelsk |
| [Calcite-plugin](#a-plugin-for-calcite) | Calcite | Calx, eller et annet språk som kan lage WebAssembly |
| Kotlin | Paper | Kotlin, med samme API som Java-plugins |

Hvis Minecrafts egne kommandoer kan gjøre det, bruker du en datapack. Den virker på alle servere og trenger ikke noe annet program.

## En plugin for Calcite {#a-plugin-for-calcite}

Denne pluginen endrer meldingen når noen kommer inn, og legger til en kommando som kaster en terning. Serveren bygger den for deg når den starter. Pluginen er prøvd på Calcite 1.0.0 på Linux.

### Gjør klart {#get-ready}

1. [Installer Calcite](start.md) og start serveren én gang.
2. [Installer Calx](https://calxlang.com/guide/install/), språket Calcite er skrevet i, på samme maskin. Åpne en ny terminal etterpå.
3. Hent filene plugins bygges med. Gjør det i mappen til serveren, og bytt ut `1.0.0` med din Calcite-versjon begge steder:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Sett disse to i `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Skriv den {#write-it}

Lag en mappe `plugins/greeter` med disse tre filene.

`plugin.toml` sier hva pluginen er, og hva den har lov til:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` sier hva den bygges med:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` er selve pluginen:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Kjør den {#run-it}

Skriv `restart` i konsollen. I loggen står det:

```text
Lastet inn pluginen greeter 0.1.0 (native)
```

Skriv `roll` i konsollen, eller `/roll` i spillet:

```text
You rolled 3
```

### Endre den {#change-it}

Endre `You rolled {n}` til noe annet og lagre filen. Skriv så:

```text
plugin reload greeter
```

Den nye versjonen er på plass omtrent et sekund senere, og spillerne holder seg tilkoblet. Hvis den ikke lar seg bygge, fortsetter den gamle å kjøre, og loggen sier hva som er galt.

### Gå videre herfra {#go-on-from-here}

- [Hva en plugin kan gjøre](../../plugins/api/HOST_API.md), med en guide for hver del: [kommandoer](../plugins/commands-and-permissions.md), [hendelser](../plugins/events.md), [lagrede data](../plugins/data-and-config.md), [menyer](../plugins/inventories.md).
- [Eksempelplugins](../../plugins/samples/README.md): hjem, teleportforespørsler, et chatfilter og supply drops.
- [Pakk den](../plugins/packaging.md) for andre servere og [plugin-butikken](https://calcitemc.com/nb/plugins).

### Andre språk {#other-languages}

En Calcite-plugin kan også være en [WebAssembly-modul](../plugins/wasm.md), og alle språk som kan lage en slik og kalle C-funksjoner, kan brukes. [Ridgeline](https://github.com/nyxiereal/Ridgeline) er skrevet i C. Funksjonene står i `plugins/sdk/include/calcite_v1.h`.

## Datapacks {#data-packs}

En datapack er en mappe med tekstfiler i `datapacks`-mappen til verdenen. Den kan legge til oppskrifter, loot, advancements og funksjoner, som er lister med kommandoer som kjøres når noe skjer. Minecraft Wiki har [en guide](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Datapacks virker på Calcite også.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) er en plugin for Paper som kjører skript skrevet som setninger, for eksempel `send "Hello" to player`. Legg skriptene i `plugins/Skript/scripts` og skriv `skript reload all`. 27. desember 2026 var den nyeste versjonen for Minecraft 26.3.
