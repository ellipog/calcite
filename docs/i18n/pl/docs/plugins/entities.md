---
title: Byty
description: Jak odczytywać położenie, prędkość i stan bytów, przywoływać je, przemieszczać, zadawać im obrażenia i zmieniać ich właściwości.
---

# Byty

Wtyczka odwołuje się do bytu za pomocą uchwytu `Entity`, a jego stan odczytuje w postaci struktury `EntitySnapshot`. Funkcje obsługujące byty działają w obrębie regionu, w którym je wywołano. [Instancja live](live-instance.md#entities) ma własne funkcje, które działają na dowolnym bycie na serwerze.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Podczas obsługi zwykłych zdarzeń regionalnych, w zadaniach podążających za graczem i w poleceniach regionalnych możesz odczytywać dane lokalnych bytów, a z uprawnieniem `world_write` także dodawać zmiany do kolejki. Odczyty zwracają migawkę stanu dostępną w bieżącej funkcji zwrotnej. Nie uwzględniają zmian z kolejki. Na koniec kroku serwer wprowadza zmiany w kolejności zgłoszeń. W razie błędu odrzuca wszystkie zmiany z danego wywołania. W przypadku [sztucznej inteligencji mobów](providers.md#mob-ai) i [walki](providers.md#combat) nadal obowiązują zasady danego dostawcy.

## Migawki {#snapshots}

Funkcja `entity_snapshot(entity)` zwraca strukturę `EntitySnapshot` z następującymi polami.

| Pole | Zawartość |
| --- | --- |
| `entity` | Uchwyt bytu. |
| `kind` | Wpis typu bytu w rejestrze, który można przekazać do `id_name`. |
| `uuid_most`, `uuid_least` | Identyfikator UUID bytu. |
| `x`, `y`, `z` | Położenie. |
| `vx`, `vy`, `vz` | Składowe prędkości w blokach na tick. |
| `yaw`, `pitch` | Kierunek, w którym patrzy byt. |
| `health` | Liczba punktów zdrowia lub 0, jeśli byt nie jest istotą żywą. |
| `flags` | 1 – stoi na ziemi, 2 – skrada się, 4 – biegnie sprintem, 8 – płonie, 16 – jest niewidzialny, 32 – ma efekt blasku, 64 – jest istotą żywą, 128 – jest graczem. |

Jeśli nie uda się znaleźć bytu, funkcja zwraca błąd `stale_handle`. Jeśli byt znajduje się w innym regionie, zwraca `out_of_region`.

## Dostęp do chunków i wyszukiwanie bytów {#chunk-access-and-entity-queries}

Od wersji API 1.154 funkcja `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` sprawdza wszystkie chunki między dwoma narożnikami, włącznie z nimi. Odwrócone granice, ponad 1024 chunki lub chunk wykraczający poza zakres `i32` współrzędnych bloków powodują błąd `bad_argument`. Nieaktualny uchwyt świata powoduje błąd `stale_handle`.

W regionie wynik jest prawdziwy tylko wtedy, gdy należą do niego wszystkie chunki. Liczą się też chunki udostępnione na czas wywołania. Dla poprawnego obszaru w kontekście serwera z `whole_world` wynikiem jest prawda, a w kontekście globalnym i na żywo fałsz. Wynik nie wskazuje właściciela ani nie gwarantuje wczytania chunków, prawa do zapisu czy dostępu podczas kolejnego wywołania.

W module `calcite.regions` funkcje `owns_chunk`, `owns_block` i `owns_location` sprawdzają kwadrat o promieniu od 0 do 15 chunków. Domyślna wartość to 0. Funkcja `owns_entity` zwraca fałsz dla `out_of_region`, a pozostałe błędy przekazuje dalej.

Do `ctx.entities_in_box_filtered(world, box, filter)` przekaż `BlockBox` i `Filter` zarejestrowany przez wtyczkę podczas bieżącego ładowania. Funkcja zachowuje test pozycji, migawkę i kolejność z `entities_in_box` bez zwiększania zakresu dostępu.

Funkcje SDK `entities` i `nearest` przyjmują opcjonalny filtr. Sprawdzają dokładne pozycje w `Aabb`, włączając dolne granice i wyłączając górne. `nearest` przyjmuje punkt `Vec3` i przy tej samej odległości wybiera pierwszy pasujący byt. Każdy wymiar musi być dodatni, a współrzędne punktu skończone.

`count_in_block` zwraca `none` poza regionem i `some(0)` dla dostępnego bloku bez pasujących bytów.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Broń używana w ataku {#attack-weapons}

Użyj `AttackWeapon.read(ctx, entity)` w regionie lub z uprawnieniem `whole_world`. Dla gracza przekaż wynik `ctx.player_entity(player)`. W instancji na żywo użyj `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). Wywołanie odczytuje bieżący stos. Zmiany w kolejce wchodzą w życie po zatwierdzeniu.

Pole `source` ma typ `WeaponSource`. U gracza pierwszeństwo ma ręka wykonująca pchnięcie, następnie trwający atak obrotowy, a na końcu główna ręka. Atak obrotowy może być wykonywany bez broni, nawet jeśli gracz trzyma przedmiot. Moby i stojaki na zbroję używają głównej ręki. Opcjonalne pole `item` to niezależna kopia typu `ItemEdit`. Zmiany w kopii nie wpływają na byt.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Zwykłe i widmowe strzały przechowują broń oddzielnie od przedmiotu do podniesienia. `saved_launcher()` rozpoznaje łuk lub kuszę po zapisanym identyfikatorze, a inne identyfikatory zachowuje jako `SavedLauncher.Other(id)`. Polecenie może ustawić ten stos, a trafienia mogą zużyć broń aż do jej zniszczenia. Sam identyfikator nie mówi, jak wystrzelono strzałę. Trójząb, śnieżka i kula lodu korzystają z własnych stosów. SDK zachowuje nieznane źródło jako `WeaponSource.Other(name)`. Rakiety fajerwerkowe nie mają miejsca na broń.

## Używany przedmiot {#active-item-use}

`ActiveUse.read(ctx, entity)` odczytuje przedmiot, którego gracz, żywy mob lub stojak na zbroję używał w chwili ostatniej aktualizacji. `ActiveUse.player(ctx, player)` znajduje byt za pomocą `player_entity`. Obie metody wywołują `entity_active_item` w `RegionCtx` lub `ServerCtx`. Funkcja zwrotna musi mieć dostęp do lokalnego bytu. Nie wymaga to dodatkowych uprawnień. W `LiveCtx` metoda `ActiveUse.live(ctx, entity)` wywołuje `live_entity_active_item` z uprawnieniem `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

Odczyt niczego nie zmienia i pomija oczekujące zmiany w slotach. Gdy byt niczego nie używa lub brakuje stosu, którego można użyć, bezimienny znacznik NBT typu Compound jest pusty i wynikiem jest `none`. W pozostałych przypadkach `hand` ma typ Int (`HAND_MAIN` = 0 lub `HAND_OFF` = 1), a `item` to Compound odczytywany jako osobna kopia typu `ItemEdit`. Użyj `item_id()` i `amount()`, aby sprawdzić stos.

`duration`, `remaining` i opcjonalne pole `block_delay` podają czas w tickach jako Int ze znakiem. Tylko `remaining` może być ujemne. `elapsed()` odejmuje `remaining` od `duration` w typie `i64`. Tylko gracze mogą mieć opóźnienie przed rozpoczęciem blokowania. Obliczenia uwzględniają wartości domyślne, nadpisania i usunięcia. `blocking()` zwraca true, gdy opóźnienie jest ustawione i już upłynęło. Nie przewiduje trafienia ani obrażeń. U graczy `duration` to czas ustalony na początku użycia. U mobów jest obliczany ze stosu, którego używają teraz.

Odczyt kończy się błędem, jeśli uchwyt jest nieaktualny, byt nie należy do żywych, brakuje powiązania, region jest niewłaściwy lub odpowiedź przekracza 1 MiB. W `entity_land` i `mob_item_damage` nie można odczytać moba, którego dotyczy zdarzenie, i odczyt zwraca `wrong_phase`.

## Sterowanie bytami {#actor-controls}

W `LiveCtx` metoda `ActorControls.read(ctx, entity)` z modułu `calcite.actor_controls` wywołuje `live_actor_controls` z uprawnieniem `live`. Zawsze zwraca `horizontal_collision` i `vertical_collision`. Jeśli brakuje danych o terenie lub blokach, `climbing` ma wartość `none`. Odczyt nigdy nie żąda wczytania chunków.

Dla gracza pole `source` zawiera wariant `ControlSource.Player` z ostatnim zgłoszonym stanem klawiszy w `PlayerKeys`. Bity `input_flags` odpowiadają metodom `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) i `sprint()` (64). Kierunek w lewo jest dodatni w `sideways_axis()`, a w przód w `forward_axis()`. Przeciwne kierunki się znoszą. Odczyt nie szacuje kąta obrotu gracza ani sygnału ruchu w górę.

Dla mobów i stojaków na zbroję wariant `ControlSource.Mob` zawiera `MobControls` z polami `body_yaw`, `sideways`, `upward`, `forward` i `jumping`. Odczyt nie mierzy przemieszczenia ani nie przewiduje ruchu. Kończy się błędem, gdy uchwyt jest nieaktualny, byt jest zdalny lub nie należy do żywych albo odpowiedź przekracza 1024 bajty.

## Upuszczone przedmioty {#dropped-items}

Użyj `calcite.dropped_items` dla `minecraft:item` w regionie lub z `whole_world`. Dwa opcjonalne identyfikatory UUID pełnią różne funkcje. `owner` pozwala podnieść przedmiot tylko jednemu graczowi. `thrower` wskazuje, kto go wyrzucił. `ready_for` sprawdza tylko właściciela i czas oczekiwania. Liczą się też przypisanie stosu do gracza, ochrona, zdarzenia i miejsce w ekwipunku. Leje ignorują właściciela i czas oczekiwania, a moby ignorują właściciela.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` umieszcza w kolejce jedną zmianę z użyciem `world_write`. Pominięte pola zachowują wartości. `clear_owner` i `clear_thrower` usuwają UUID. Przedmiotu utworzonego w tym samym wywołaniu nie można jeszcze zmienić, więc podaj jego pola w NBT przy tworzeniu. Odczyt pobiera całe NBT bytu, a zmiana ponownie wczytuje stos. Unikaj wykonywania tych operacji w każdym ticku.

`health` ustawia pozostałe zdrowie upuszczonego przedmiotu w zakresie od 1 do 32767. Nie zmienia wytrzymałości stosu.

`age` przyjmuje wartości od -32768 do 32767. Po 6000 tickach przedmiot znika. `FROZEN_AGE` zatrzymuje starzenie. `pickup_delay` przyjmuje od 0 do 32767 ticków. Niektóre moby też sprawdzają ten czas oczekiwania. `NEVER_PICKUP` zatrzymuje odliczanie. Obie wartości specjalne uniemożliwiają łączenie stosów. Ustaw odpowiednie pole na 0, aby od nowa liczyć czas życia lub zakończyć oczekiwanie. Instancja live może natychmiast zmienić te czasy za pomocą `live_set_age` i `live_set_pickup_delay`.

Użyj `DropEdit.spawn`, aby podać dokładną pozycję jako `Vec3`, lub `DropEdit.scatter`, aby wybrać losowy punkt w bloku wskazanym przez `BlockPos`. Druga metoda pobiera za pomocą `random_float` trzy wartości ze strumienia liczb losowych wtyczki, wybiera punkt w środkowej połowie każdej osi i obniża współrzędną Y o 0.125 bloku, czyli o połowę wysokości przedmiotu.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

W razie potrzeby podaj `owner` i `thrower`. Przy tworzeniu przedmiotu nie można użyć `clear_owner` ani `clear_thrower`. Domyślnie przedmiot można podnieść po 10 tickach.

Obie metody wymagają `world_write`. Przed zarezerwowaniem ID `world_drop_item` sprawdza, czy można zapisać podany stos i czy ani on, ani jego zawartość nie są przypisane do gracza. Nadal obowiązują reguły ochrony i anulowania z `entity_spawn`, więc zwrócony uchwyt jest tymczasowy. Żaden gracz nie traci przedmiotów i nie powstaje pokwitowanie. Wywołania nie uruchamiają zdarzeń `item_drop` ani `player_drop_result`.

## Chmury efektów obszarowych {#area-effect-clouds}

Użyj `CloudState.read` dla istniejącej encji `minecraft:area_effect_cloud` w regionie lub z uprawnieniem `whole_world`. Wywołanie odczytuje pełne dane NBT encji. UUID właściciela jest tu tylko do odczytu. Czas trwania zapisanych efektów jest podany przed skalowaniem. `custom_color` zawiera tylko jawnie ustawiony kolor.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` liczy ticki po zakończeniu oczekiwania. `-1` wyłącza limit czasu. Zmiana zachowuje wiek chmury. Promień musi być liczbą skończoną od 0 do 32. Czas oczekiwania i odstęp między kolejnymi zastosowaniami nie mogą być ujemne. Używaj tylko wbudowanych mikstur i efektów. Kurcząca się chmura o promieniu poniżej `0.5` zniknie w następnym aktywnym ticku.

`put_custom` domyślnie pomija istniejący typ. `replace: true` zastępuje pierwsze dopasowanie. `remove_custom` usuwa wszystkie dopasowania. `CloudEdit.apply` dodaje do kolejki jedno scalanie z uprawnieniem `world_write`. Pominięte pola pozostają bez zmian. `custom_effects` zastępuje całą listę, więc połącz zmiany przed zastosowaniem. Pusta lista usuwa wszystkie własne efekty. Sprawdź wynik w kolejnym wywołaniu zwrotnym.

W `CloudEdit` wartość `none` pozostawia `base` lub `custom_color` bez zmian. Nie można w ten sposób usunąć żadnej z tych wartości. Gdy dwie wtyczki zmienią niezależnie tę samą wyjściową listę efektów, oba wywołania mogą się powieść, a druga lista zastąpi pierwszą.

## Plotki osadników {#villager-gossip}

Odczytaj dane osadnika lub osadnika zombie w regionie albo z `whole_world`. W instancji na żywo użyj `VillagerGossip.live(ctx, entity)`. Oba wywołania odczytują cały złożony znacznik NBT bytu jeden raz. Zachowaj wynik, aby sprawdzić kilka UUID.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` przyjmuje wcześniej odczytany znacznik złożony. Brak pola `Gossips` daje `none`. Pusta lista daje pustą mapę `by_target`. Błędne wpisy dają `bad_layout`. Rodzaje plotek, których twoje SDK nie zna, są pomijane. Powyżej 1 MiB funkcje odczytu zwracają `budget_exceeded`.

Każda wartość `Reputation` zawiera surowe punkty. `weighted()` przypisuje wagę −5 polu `major_negative`, −1 polu `minor_negative`, 1 polu `minor_positive`, 5 polu `major_positive` i 1 polu `trading`. Wynik ma typ `i64`. Ceny zależą też od oferty i innych efektów.

## Przemiany mobów {#mob-conversions}

Używaj `calcite.conversions` w natywnej wtyczce z uprawnieniem `live`. Celem musi być żywy, lokalny mob z podstawowej wersji gry w całkowicie wczytanym chunku. `live_conversion_state` odczytuje stan jednego rodzaju przemiany bez przesuwania licznika ani losowania liczb. `live_conversion_edit` wprowadza zmianę od razu i zwraca `true` tylko wtedy, gdy coś się zmieniło. Ochrona może zablokować zmianę. Zajęty cel powoduje błąd `conflict`. Gdy serwer przetwarza byty w kilku wątkach, podczas `LIVE_CALL_ENTITY_TICK` każdy cel jest zajęty. Użyj wtedy `LIVE_CALL_TICK_END`.

Przykład skraca pozostały czas trwającego leczenia do maksymalnie 100 ticków i zachowuje UUID gracza.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Gdy odliczanie jest nieaktywne lub chodzi o zombifikację, `remaining` ma wartość `none`. SDK przyjmuje nieujemną liczbę ticków. Gdy licznik wskazuje zero, gra podejmie próbę przemiany w następnym ticku, w którym będą spełnione warunki. Nadal obowiązują zwykłe reguły pojawiania się mobów.

`water` sprawdza, czy `zombie`, `husk` lub `frostbite` ma oczy pod wodą. `powder_snow` sprawdza, czy `skeleton`, `zombie`, `husk` lub `drowned` znajduje się w sypkim śniegu bez wyposażenia chroniącego przed zamarzaniem. Przekaż `none`, aby zatrzymać odliczanie i wyzerować czas ekspozycji. Wyłączenie SI wstrzymuje obie przemiany. Po ustaniu ekspozycji następny tick SI zeruje postęp danej przemiany. Dotyczy to także przemiany rozpoczętej u moba, który nie jest na nią wystawiony.

`cure` rozpoczyna leczenie `zombie_villager` lub zmienia pozostały czas. Leczenie trwa nawet przy wyłączonej SI. Tylko rozpoczęcie leczenia usuwa Osłabienie i nadaje Siłę. Użyj `quiet`, aby wyciszyć dźwięk rozpoczęcia. Siła ma własny czas działania. Ponowne wczytanie moba w trakcie leczenia ponownie nakłada efekty początkowe i może przedłużyć działanie Siły.

`credit` pozwala zmienić gracza, któremu przypisano trwające leczenie. W `cure` i `credit` wartość `none` usuwa przypisanie. UUID złożony z samych zer też liczy się jako podany. `retime_cure` zachowuje gracza lub rozpoczyna leczenie bez przypisywania go komukolwiek. `stop_cure` przerywa leczenie i usuwa przypisanie.

Dla `piglin`, `piglin_brute` i `hoglin` metoda `zombification` ustawia liczbę ticków, które upłynęły (od 0 do 300), odporność lub obie wartości. `running` zależy od biomu pod stopami moba, jego SI i odporności. Po osiągnięciu 300 kolejny tick spełniający warunki wyzwala przemianę. W bezpiecznym biomie lub przy odporności następny tick SI zeruje licznik.

## Liczniki czasu mobów {#mob-timers}

W `calcite.mob_timers` obowiązują te same zasady dostępu `live` i ochrony co przy przemianach. Wybrane pola zmieniają się razem i od razu. Wywołanie zwraca `true` tylko wtedy, gdy coś się zmieniło. Przykład gasi ręcznie zapalony lont i zeruje czas palenia.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Wyłączenie samej flagi `ignited` sprawia, że creeper zaczyna się kurczyć. SI może ponownie wywołać pęcznienie. Lont pali się nawet przy wyłączonej SI. O wybuchu decyduje zwykły tick. `elapsed` nie może przekraczać nowej wartości `duration` (od 1 do 32767 ticków). Postęp i kierunek nie są zapisywane. Klienci nie otrzymują postępu ani czasu trwania, więc pokazywane pęcznienie może nie zgadzać się ze zmienionym lontem. Naładowanie podwaja podstawowy promień (od 0 do 64).

Przekaż `none` do `MobTimer.limit_vex`, aby usunąć limit życia. `age_endermite` ustawia liczbę ticków przeżytych przez endermita. Tylko trwałość wstrzymuje licznik. Po osiągnięciu 2400 następny tick usuwa endermita nawet przy włączonej trwałości lub wyłączonej SI. W `cooldown_allay` wartość -1 wstrzymuje powielanie, a 0 na nie pozwala. `reset_allay` ustawia czas oczekiwania na 6000 ticków.

Dla pszczół użyj `BeeTimers.read` i `BeeEdit`. Ustawienie `nectar` na `true` zeruje `without_nectar`. Jeśli pszczoła ma nektar, wartość dodatnia jest niedozwolona. Wyzerowanie `anger_ticks` kończy gniew, a pszczoła z włączoną SI porzuca cel w następnym ticku. SI może ponownie rozgniewać pszczołę. `since_sting` nie jest zapisywane. Po wyłączeniu SI liczniki czasu od użądlenia i czasu bez nektaru zatrzymują się. Czas oczekiwania na wejście do ula nadal maleje. Gdy czas gniewu jest dodatni, czas gry w chwili zakończenia gniewu też musi być dodatni i mieścić się w typie `i64`.

| Typ SDK | Odczyt | Zmiana |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Stany mobów {#mob-states}

Od wersji API 1.175 `calcite.mob_states` odczytuje i zmienia to, co robią moby. Dostęp i ochrona działają tak jak przy [licznikach czasu](#mob-timers). Zmiana działa od razu, jakby wprowadziła ją SI samego moba. Przy włączonej SI następny tick może ją znów zmienić. Mob z `NoAI` zachowuje pozę, ale jego liczniki nadal działają. W tym przykładzie panda siada i po około pół sekundy kicha.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` i `FoxEdit` zmieniają tylko wybrane pola. Stałą `LIVE_FIELD_*` z tabeli przekaż do `MobState`. Na przykład po `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` kot się kładzie. `is_on` odczytuje, czy coś jest włączone, a `count` odczytuje liczbę.

| Mob | Odczyt i zmiana | Tylko odczyt |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Lis | `FoxState`, `FoxEdit` | |
| Niuchacz | `SnifferState` | |
| Miedziany golem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Otuszek | `AllayDance` | |
| Nietoperz | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfin | `dolphin_treasure`, `lead_dolphin` | |
| Żaba | `frog_tongue`, `aim_frog_tongue` | |
| Kot | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Wilk | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Koń, osioł, muł, nieumarły koń | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Niedźwiedź polarny | `LIVE_FIELD_REARING` | |
| Wielbłąd | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Łodzik | `LIVE_FIELD_DASHING` | |
| Aksolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Magmołaz | `LIVE_FIELD_SHIVERING` | |
| Żółw | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Dorsz, łosoś, ryba tropikalna | | `School` |
| Owca, mooshroom, bagniak, śnieżny golem | | `LIVE_FIELD_SHEARABLE` |
| Kostka siarki | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Każdy mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Strażnik | `Laser` | `LIVE_FIELD_MOVING` |
| Przywoływacz | `Spell`, `wololo_target`, `set_wololo_target` | |
| Iluzjoner | `Spell` | |
| Wiedźma | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Wiedźma, illagerzy, dewastator | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Rozbójnik, dręczyciel, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Trzeszcz | | `LIVE_FIELD_ACTIVE` |

Panda przestaje się turlać po 32 tickach, a je tylko wtedy, gdy siedzi i coś trzyma. Lis z włączoną SI i bez żywego celu w następnym ticku przestaje się przyczajać i przekrzywiać głowę. Aksolotl z włączoną SI udaje martwego przez 200 ticków. Koń stoi na tylnych nogach, dopóki nie wyłączysz `LIVE_FIELD_REARING`, ktoś go nie dosiądzie albo sam nie stanie dęba. Włączenie `LIVE_FIELD_DASHING` rozpoczyna czas oczekiwania, ale nie nadaje rozpędu. Do tego użyj `live_entity_motion`. Przy `SnifferState.Digging` po 120 tickach wypada nasiono. `GolemState` porusza tylko ramionami miedzianego golema, a nie przedmiotami.

Aby tańczyć, otuszek potrzebuje włączonej SI i szafy grającej oddalonej o mniej niż 10 bloków. Szafa nie musi akurat grać. `AllayDance.start` daje `bad_argument` dla każdego innego bloku, a `conflict` dla otuszka z wyłączoną SI lub w panice. Otuszek sam przestaje, gdy szafa grająca ucichnie, zostanie zniszczona lub znajdzie się za daleko.

`Caravan.join` zabiera lamę z jej karawany i ustawia ją tuż za inną. Daje `conflict`, gdy stoi tam już jakaś lama, a `bad_argument`, gdy karawana utworzyłaby pętlę. Jeśli któraś ze zmienianych lam jest chroniona, nic się nie zmienia. Samo dołączenie nie sprawia, że lama rusza. Lama, która już idzie w karawanie, idzie dalej za nową poprzedniczką, dopóki pierwsza lama jest uwiązana.

Nietoperz często sam wybiera inny blok, więc aby go prowadzić, wywołuj `fly_bat` w każdym ticku. `aim_frog_tongue` tylko kieruje język i niczego nie zjada. Nakarmiony delfin, ruszając w drogę, szuka nowego skarbu.

Atak strażnika liczy się od -10. Jego laser włącza się przy 0 i trafia przy 80, a u prastrażnika przy 60. `Laser.set_ticks` przesuwa atak do przodu lub do tyłu, a `Laser.turn` tylko pokazuje lub ukrywa laser. Bez celu ustawienie ticków lub włączenie lasera daje `conflict`. `LIVE_FIELD_DRINKING_TICKS` wiedźmy można zmienić tylko wtedy, gdy pije.

`Spell.show` unosi ręce illagera w kolorze zaklęcia i niczego nie rzuca. `set_wololo_target` przyjmuje żywą owcę i liczy się tylko wtedy, gdy przywoływacz rzuca to zaklęcie. Piglin przestaje tańczyć wcześniej, jeśli znajdzie coś, z czym może walczyć. Boczne głowy withera strzelają do wskazanego celu, dopóki mają go w zasięgu wzroku nie dalej niż 30 bloków. Środkowa głowa w następnym ticku wraca do własnego celu withera.

`mob_target` daje none dla celu, którego mob nie może już atakować, na przykład gracza, który przełączył się na tryb kreatywny. Wither przechodzi przez portale dopiero po włączeniu `LIVE_FIELD_PORTALS`. To ustawienie nie jest zapisywane, więc po wyjściu withera po drugiej stronie znów jest wyłączone.

## Wywołania {#calls}

Każda funkcja, która przyjmuje uchwyt bytu, może też zwrócić `stale_handle`, jeśli byt już nie istnieje, lub `bad_handle`, jeśli uchwyt nie wskazuje na byt. Funkcje wprowadzające zmiany wymagają uprawnienia `world_write`. Przywołany byt możesz modyfikować jeszcze w tym samym wywołaniu wtyczki.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `entity_snapshot(entity)` | Odczytuje stan bytu zgodnie z opisem powyżej. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Odczytuje bieżące źródło i opcjonalny stos. | `out_of_region`, `bad_argument` dla innych typów, `unsupported` lub `wrong_phase` przy braku dostępu do widoku, `budget_exceeded` powyżej 1 MiB. Jeśli za ten byt odpowiada inny wątek, wywołanie zwraca `conflict`. |
| `entities_in_box(world, box)` | Zwraca najpierw graczy w kolejności dołączania do serwera, a następnie pozostałe byty w kolejności ich identyfikatorów. | `out_of_region`, jeśli choć jeden chunk w podanym obszarze leży poza regionem. `bad_argument`, jeśli granice obszaru podano w odwrotnej kolejności lub obszar obejmuje ponad 1024 chunki. `stale_handle`, jeśli świat nie jest wczytany. |
| `entity_filter(spec)` | Zwraca filtr odpowiadający `spec`, czyli tagowi złożonemu NBT z opcjonalnymi polami `types`, `type_tag` i `category`. Ten sam `spec` zawsze daje ten sam filtr. Funkcję wywołuje [`@entity_filter`](events.md#entity-filters). | `bad_argument` dla nieznanego klucza lub kategorii albo wartości niewłaściwego typu. `bad_layout`, jeśli bajty nie tworzą tagu złożonego NBT. `budget_exceeded` po przekroczeniu 64 filtrów w jednej wtyczce. `not_found` po zakończeniu ładowania dla filtra, którego wtyczka nie utworzyła. |
| `entity_matches(entity, filter)` | Informuje, czy byt, w tym gracz, spełnia warunki filtra. | `bad_handle` lub `stale_handle` dla filtra, który nie należy do wtyczki. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Dodaje do kolejki żądanie przywołania bytu w tym regionie, tak jak polecenie `/summon`, i zwraca jego uchwyt. W `nbt` przekaż tag złożony NBT z dodatkowymi danymi lub pusty ciąg bajtów. | `denied`, jeśli bytu tego typu nie można przywołać lub nie pozwala na to pokojowy poziom trudności. `bad_argument` dla położenia poza światem, `nbt` z `Passengers` lub tagu, który nie jest tagiem złożonym. `bad_layout`, jeśli bajty nie tworzą pojedynczego tagu NBT. `bad_handle`, jeśli `kind` nie jest typem bytu. `stale_handle`, jeśli świat nie jest wczytany. `out_of_region`. `wrong_phase` w wywołaniu `mob_ai` oraz podczas obsługi `"player_death"`, jeśli gracz zginął podczas aktualizacji bytów w danym ticku. |
| `entity_remove(entity)` | Usuwa byt inny niż gracz, nie powodując jego śmierci ani wypadnięcia przedmiotów. | `denied` w przypadku gracza. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleportuje byt z bieżącego regionu. Jeśli gracz trafia poza region, serwer przekazuje go do nowego regionu na barierze synchronizacyjnej. | `bad_argument`, jeśli położenie wypada poza światem lub kąt nie jest liczbą skończoną. `bad_handle` lub `stale_handle` dla uchwytu świata. `denied` podczas obsługi `"player_teleport"`. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Ustawia prędkość w blokach na tick. | `bad_argument`, jeśli którakolwiek składowa prędkości nie jest liczbą skończoną lub jej wartość bezwzględna przekracza 10. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Zleca wymach bez zerowania siły ataku. Główna ręka ma numer 0, druga 1. Rodzaj 0 bez animacji, 1 dla uderzenia, 2 dla pchnięcia. Czas w tickach. `to_self` pokazuje ruch również graczowi. W pierwszej połowie wcześniejszego wymachu, albo gdy przedmiot w ręce gracza na to nie pozwala, wywołanie kończy się powodzeniem bez wymachu. Wymachu nie można zakończyć wcześniej, więc długi przez połowę swojego czasu zasłania pozostałe wymachy bytu. | `bad_argument`, gdy byt nie jest żywą istotą, ręka lub rodzaj są nieznane albo czas jest ujemny. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Żąda trafienia pociskiem w inny byt. Przed `projectile_hit` serwer ponownie sprawdza oba byty, ich chunki, region i ochronę. Po anulowaniu pocisk mija cel. Nic się nie dzieje, gdy pocisk nie mógłby trafić celu w locie: przedmiotu lub znacznika, gracza, którego właściciel nie może zranić, albo gdy strzała tkwi w bloku lub trójząb zadał już obrażenia. Wskazany punkt ustala miejsce zdarzenia gry przy lądowaniu, bez przesuwania pocisku i bez dodatkowego taktu jego lotu. | `bad_argument`, gdy źródło nie jest pociskiem, trafia samo w siebie lub punkt jest nieprawidłowy. `out_of_region` dla różnych światów lub punktu poza regionem. |
| `entity_damage(entity, amount, source, attacker)` | Zadaje obrażenia zgodnie z zasadami serwera, tak jak `/damage`. Parametr `source` określa typ obrażeń, a `attacker` wskazuje moba w tym regionie. Jeśli nie ma napastnika, przekaż uchwyt zerowy. Funkcja nie przypisuje obrażeń żadnemu graczowi. Jeśli jednak gracz zranił moba w ciągu ostatnich 100 ticków, zabicie moba nadal zalicza się temu graczowi. | `bad_argument`, jeśli wartość obrażeń jest ujemna lub nie jest liczbą skończoną, `source` nie wskazuje typu obrażeń albo napastnikiem jest gracz lub oswojone zwierzę mające właściciela. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Dodaje do kolejki trafienie z `DamageSource`. Ustaw `damage_type` na uchwyt typu obrażeń, `direct` na bezpośrednie źródło, a `attacker` na atakującego. Flaga 512 oznacza położenie. Pozostałe flagi i `reserved` muszą być zerowe. Przekaż złożony znacznik NBT w formacie sieciowym do 4096 bajtów. Trafienie zadziała, nawet jeśli `direct` lub `attacker` już nie istnieje, jak śnieżka po własnym trafieniu. API 1.128. | `bad_argument` dla błędnego źródła, wartości lub długości. `bad_layout` dla błędnego NBT. `out_of_region`. Niedostępne w turze samego moba. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Dodaje do kolejki widoczne trafienie bez obrażeń ani odrzutu. Wskaż jednego odbiorcę na wywołanie albo użyj `none` dla wszystkich graczy śledzących byt. Gracz nie śledzi samego siebie, więc włącz `to_self`, aby pokazać trafienie także trafionemu graczowi. `yaw` to kierunek, z którego pada cios, w stopniach od przodu zgodnie z ruchem wskazówek zegara. Przechyla kamerę trafionego gracza, a pozostali widzą tę samą animację przy każdym kącie. | `bad_argument`, gdy byt nie jest żywą istotą lub kąt nie jest skończony. `stale_handle` dla odbiorcy, który wyszedł lub nie żyje. `out_of_region`, gdy byt lub odbiorca jest poza regionem. |
| `entity_heal(entity, amount)` | Przywraca podaną liczbę punktów zdrowia, nie przekraczając maksimum. | `bad_argument`, jeśli podana wartość jest ujemna lub nie jest liczbą skończoną. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Nakłada na byt efekt statusu. Parametr `duration` określa czas trwania w tickach, a -1 oznacza efekt bezterminowy. W polu `flags` wartość 1 oznacza efekt otoczenia, 2 włącza cząsteczki, a 4 włącza ikonę. | `bad_argument`, jeśli czas trwania wynosi 0 lub mniej niż -1, poziom wzmocnienia wykracza poza zakres od 0 do 255 lub ustawiono inną flagę. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Usuwa efekt statusu z bytu. | `bad_argument`, jeśli wskazany wpis nie jest efektem statusu. `out_of_region`. |
| `entity_nbt_read(entity)` | Zwraca dane NBT bytu w takiej postaci, jaką pokazuje `/data get entity`. | `out_of_region`. `budget_exceeded` po przekroczeniu 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Scala podane dane NBT z danymi bytu, tak jak `/data merge entity`. | `denied` w przypadku gracza. `bad_layout`, jeśli bajty nie tworzą pojedynczego tagu NBT, `bad_argument`, jeśli nie jest to tag złożony. `out_of_region`. `budget_exceeded` po przekroczeniu 1 MiB. |
| `entity_nbt_remove(entity, name)` | Usuwa jedno pole w chwili wprowadzenia zmiany. Na przykład `CustomName` usuwa nazwę. Kropki są częścią nazwy. Brak pola niczego nie zmienia. Przy kolejnym zapisie byt może przywrócić wartość domyślną. Usunięcie `Item` z upuszczonego przedmiotu powoduje jego zniknięcie. | `denied` dla gracza oraz dla `id`, `UUID` lub `Pos`. `bad_argument` dla pustej nazwy lub nazwy dłuższej niż 65535 bajtów. `out_of_region`. |

Próba zmiany bytu zwraca również `wrong_phase`, jeśli w danym wywołaniu nie wolno modyfikować bytów, np. podczas sprawdzania uprawnień. W wywołaniu `"mob_ai"` spośród istniejących już bytów można zmieniać tylko moba, który właśnie wykonuje akcję (zob. [Sztuczna inteligencja mobów](providers.md#mob-ai)).

Odczyt obejmuje również dane NBT graczy i zachowane klucze bytów zdefiniowanych przez wtyczki. Scalanie zachowuje UUID bytu i podobnie jak samo polecenie nie pozwala zmieniać danych graczy. W selektorach możesz używać zarejestrowanych typów, np. `@e[type=my_plugin:wisp]`. Jeśli zachowany klucz ma taką samą nazwę jak własne pole danych bytu, jego wartość trafia do tego pola, o ile akceptuje ją kodek pola.

Gdy gracz kliknie dzwon, poniższa wtyczka nakłada efekt blasku na wszystkie moby w odległości do 8 bloków od dzwonu.

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Wtyczka wymaga uprawnień `events` i `world_write`. Jeśli dzwon stoi blisko granicy regionu, sprawdzany obszar może poza nią wykraczać. Funkcja `entities_in_box` zwraca wtedy błąd `out_of_region`.

## Szablony bytów {#entity-templates}

`EntityTemplate.parse(ctx, text)` odczytuje do 64 KiB danych SNBT o maksymalnie 64 poziomach zagnieżdżenia. Jeśli masz już tag złożony, użyj `EntityTemplate.from_nbt(ctx, tag)`. Obie metody wyszukują typ bytu na podstawie tekstu w polu `id`. `id()` zwraca pełną nazwę, a `nbt()` nową kopię. Szablon można zachować między wywołaniami.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Podaj pozycję przy tworzeniu bytu. Szablony odrzucają `Pos`, `leash` i `RaidId` na najwyższym poziomie. Klucze `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` i `RootVehicle` są zarezerwowane na każdym poziomie, również w danych własnych. Inne odwołania, takie jak właściciel, drużyna czy wspomnienia mózgu, są kopiowane bez zmian.

`spawn` ponownie wyszukuje nazwę i uruchamia `entity_spawn` w regionie albo na serwerze z `whole_world`. Wymaga uprawnienia `world_write`. Sam identyfikator zachowuje zwykłe wartości domyślne. Odczyt nie sprawdza, czy dany typ można przywołać. Każde przyjęte żądanie rezerwuje nowy uchwyt. Świat może jeszcze odrzucić utworzenie bytu po wywołaniu.

## Byty wyświetlające i interaktywne {#displays-and-interactions}

`calcite.displays` zmienia zapisywane byty dla wszystkich graczy, którzy je widzą. Użyj `RegionCtx` lub `ServerCtx` z `whole_world`. Tworzenie i zmiany wymagają `world_write` i wchodzą w życie z końcem kroku. Dla obiektu widocznego tylko dla jednego gracza użyj obiektu wirtualnego.

`DisplayState.read` zwraca przekształcenie, oświetlenie i zawartość. Szerokość i wysokość bytu wyświetlającego decydują o tym, kiedy klient pomija jej rysowanie. W bycie interaktywnym zmieniają pole trafienia. `Interaction.read` zwraca też ostatni atak i ostatnie użycie, o ile je zapisano, każde z UUID gracza i numerem taktu gry.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

Ostatni argument `DisplayEdit.apply` wyznacza nowe opóźnienie rozpoczęcia interpolacji w taktach. Serwer wysyła je do obserwatorów i pomija przy zapisie. `teleport_duration` przyjmuje od 0 do 59 taktów. `Brightness` ustawia światło bloków i nieba, każde od 0 do 15. `clear_brightness` usuwa to ustawienie i przywraca oświetlenie świata. Edytor odrzuca ujemne wymiary i czasy trwania, przekształcenia z wartościami nieskończonymi lub NaN oraz kwaterniony obrotu o zerowej długości.

`DisplayEdit.update` używa `entity_display_update`, aby umieścić w kolejce zmianę ustawień jednego istniejącego bytu wyświetlającego bez ponownego wczytywania zawartości. Wymaga `world_write`. Ten przykład zwraca poprzednie opóźnienie startu i zastępuje przekształcenie dwukrotnym skalowaniem we wszystkich osiach.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Podaj co najmniej jedno ustawienie. Pomiń `text`, `block`, `style` i `item_display`. Jeśli używasz `matrix`, przekaż 16 wartości `f32` wierszami i pomiń `transformation`. Użyj `clear_brightness`, aby przywrócić oświetlenie świata. Ustaw `glow_color_override` na `some(-1)`, aby usunąć ustawiony kolor poświaty.

`interpolation_delay` wywołuje `entity_display_delay`, aby odczytać śledzone przez serwer opóźnienie startu w taktach jako liczbę ze znakiem. Ta wartość nie wskazuje, ile czasu pozostało po stronie klienta. Bez `start_interpolation` klient zachowuje czas startu. Zmiany `width`, `height`, `view_range`, `glow_color_override` i `teleport_duration` nie wpływają wtedy na trwającą animację. Zmiana transformacji, `billboard`, `brightness`, ustawień cienia lub `interpolation_duration` powoduje jej przeskok. Aby zmienić je w trakcie animacji, podaj `some(0)` jako opóźnienie i ustaw `interpolation_duration` na liczbę pozostałych taktów. `DisplayEdit.update` działa też na bycie wyświetlającym utworzonym w tym samym wywołaniu lub przekazanym funkcji obsługi zdarzenia `entity_spawn`. Jawne podanie opóźnienia rozpoczyna ją od nowa, nawet gdy ponownie podasz zero. Po ustawieniu `teleport_duration` poczekaj na jedną aktualizację śledzenia bytu, zanim go przesuniesz.

`entity_display_update` przyjmuje złożony tag NBT bez nazwy o rozmiarze do 4096 bajtów. Użyj nazw pól z zapisu i opcjonalnie pola `start_interpolation` typu int. `interpolation_duration`, `teleport_duration` i `glow_color_override` mają typ int. `billboard` jest ciągiem znaków. `view_range`, `shadow_radius`, `shadow_strength`, `width` i `height` to skończone, nieujemne wartości typu float. W polu `brightness` przekaż złożony tag z polami `block` i `sky` typu int lub bajt `0b`, aby usunąć ustawienie. `transformation` przyjmuje listę 16 wartości typu float ułożonych wierszami albo złożony tag z czterema listami wartości typu float. `translation` i `scale` zawierają po 3 wartości, a `left_rotation` i `right_rotation` po 4.

Dla `ItemEdit` użyj `DisplayEdit.spawn` z `DisplayKind.Item(some(stack))`. Potem możesz zmienić `item_display` i zachować stos. Scalanie komponentów przedmiotu nie gwarantuje zastąpienia całego stosu. Aby wyświetlić blok, podaj ustalony stan `BlockData`.

## Dla całego serwera {#for-the-whole-server}

Wtyczka z [`whole_world`](calling-the-host.md#the-whole-world) może w swoich wywołaniach serwera zapytać o więcej: więcej o tym, czym jest byt, i zrobić z nim większość tego, co robi gra. Te wywołania przyjmują byt w dowolnym świecie, także gracza, i odczytują obecny stan serwera. Gdzie indziej zwracają `wrong_phase`.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `entity_body(entity)` | To, czym jest byt, a czego nie ma w jego zapisanych danych, jako złożony tag NBT opisany niżej. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Atrybut jako złożony tag NBT: `base`, `value` z wszystkimi modyfikatorami i `modifiers`, każdy z `id`, `amount` i `operation`. | `not_found` dla atrybutu, którego byt nie ma. |
| `world_entities(world)` | `EntitySnapshot` każdego bytu wczytanego w świecie: najpierw graczy w kolejności dołączenia, potem pozostałych według ID bytu. | `stale_handle` dla niewczytanego świata. |
| `entity_act(entity, act, with)` | Wykonuje na bycie jedną z [czynności](#acts) opisanych niżej. | `bad_argument` dla nieistniejącej czynności. `denied` dla bytu chronionego przez `set_guards`. |
| `world_act(world, act, with)` | Wykonuje czynność dotyczącą świata. | `bad_argument`. |

`entity_act` i `world_act` wymagają `world_write`. To polecenie zabiera graczowi dwa serca niezależnie od tego, co nosi, a napastnikiem jest ten, kto je wykonuje:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.900")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### Czym jest byt {#what-an-entity-is}

`entity_body` ma te klucze i pomija te, które nie dotyczą bytu:

| Klucz | Zawartość |
| --- | --- |
| `number` | ID bytu w pakietach. |
| `box` | Bryła ograniczająca: `x`, `y` i `z` najniższego narożnika, a potem najwyższego. |
| `eyes` | Wysokość oczu nad stopami. |
| `pose` | Poza, np. `standing`. |
| `ticks` | Jak długo żyje, w tickach. |
| `vehicle`, `passengers` | Na czym jedzie i co jedzie na nim, według UUID. |
| `target` | Kogo ściga mob, według UUID. |
| `killer` | Gracz, który ostatnio go zranił i któremu zostałaby przypisana jego śmierć, według UUID. |
| `camera` | Z czyich oczu patrzy obserwator, według UUID. |
| `item`, `hand`, `using`, `used` | Używany przedmiot, ręka, 0 główna i 1 druga, oraz liczba ticków, które pozostały, a dla gracza także tych, które minęły. |
| `last_damage`, `no_damage_ticks` | Jak mocno ostatnio go zraniono i przez ile ticków nie mocniejszy cios nic nie robi. |
| `attack_ticks` | Liczba ticków od ostatniego uderzenia gracza. Jeśli jest mała, następne uderzenie jest słabsze. |
| `arrows`, `stingers` | Ile ich w nim tkwi. |
| `flags` | Lista tego, co zachodzi: `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` i `invisible`. |

### Czynności {#acts}

Czynność to słowo i złożony tag NBT z potrzebnymi danymi, których klucze można pominąć, jeśli nie podano inaczej. Byt w nim to jego uchwyt jako long, `at` i `to` to listy trzech wartości double, `pos` to tablica trzech wartości int, a tekst to NBT komponentu.

Czynność następuje od razu, więc to, co wywołanie odczyta później, już ją uwzględnia, a przed nią wykonywane jest to, co wywołanie zleciło dla bytów wcześniej. Pozostaje, jeśli wywołanie później się nie powiedzie, a wtyczki nie otrzymują jej zdarzeń. Wyjątkiem jest to, co utworzyła: dla tego po zakończeniu wywołania następuje `"entity_coming"`. Jeśli inna wtyczka obsługuje `"entity_damage"`, `hurt` też na to czeka, aby mogła je zatrzymać. Tak samo czeka `break_block`, jeśli inna wtyczka obsługuje `"block_break"`. Z `after` w złożonym tagu czynność następuje po zakończeniu wywołania, a wtyczki otrzymują zdarzenia.

W funkcji obsługi zdarzenia serwer jest w trakcie kroku, więc czynność następuje na jego końcu, a odpowiedź to `{later:1b}`. Inaczej jest w `"server_started"`, `"server_stopping"`, `"restart_handoff"` i `"player_join"`: tam czynności następują od razu. Tak samo `break_block` w `"block_break"`, które można jeszcze anulować, gdy żadna inna wtyczka nie nasłuchuje niszczenia: ten blok znika pierwszy. Czynności wtyczki natywnej zawsze czekają na koniec jej wywołania.

Te dotyczą każdego bytu:

| Czynność | Działanie | Dane |
| --- | --- | --- |
| `set` | Zmienia zapisane dane bytu. | `patch`, czyli złożony tag, który zostaje w nie włączony, i `remove`, czyli lista kluczy usuwanych najpierw, więc klucz podany w obu zostaje zastąpiony. Dla gracza tylko to, co gra przechowuje oddzielnie od przedmiotów, miejsc i zdolności, np. `Health`, `Fire`, `Air`, `Tags` i `data`. Gdy `lasts` ma wartość 1, zmiany gracza wykonane przez `set` pozostają po odrodzeniu, tak samo jak prędkość chodzenia i latania oraz czas oczekiwania na portal. |
| `attribute` | Zmienia atrybut. | `attribute` i jedno z: `base`, czyli double, `reset`, `add`, czyli ID modyfikatora z `amount` i `operation`, lub `remove`, czyli ID modyfikatora. Modyfikator dodany z `keep` równym 0 nie jest zapisywany. `register` daje bytowi atrybut, którego nie ma jego typ, z domyślną wartością atrybutu. Posiadany już zaczyna od nowa. Z `resend_health` równym 1 klient gracza dostaje w tym ticku jeszcze raz jego zdrowie, głód i doświadczenie, także gdy nic się nie zmieniło. |
| `hurt` | Zadaje obrażenia. Odpowiada `hurt` i `dead`. | `amount`, `type`, czyli typ obrażeń, `by`, czyli napastnik, `direct`, czyli to, co trafiło, np. strzała, i `at`, czyli skąd to przyszło. `final` to ostateczna liczba odejmowana niezależnie od ochrony. Z `told` własne funkcje obsługi `"entity_damage"` wtyczki nie są dla tego wywoływane. |
| `kill` | Zabija byt. Z `quiet` nie otrzymuje on wcześniej obrażeń, więc wtyczki dowiadują się o śmierci, a nie o obrażeniach. | `type` oraz `quiet`, 0 lub 1. |
| `heal` | Przywraca zdrowie. Najpierw pytane są pozostałe wtyczki przez `"entity_heal"` i mogą to zmienić lub zatrzymać. | `amount`, największe możliwe zdrowie `most`, obecne zdrowie `health`, jeśli byt nie jest mobem ani graczem, oraz `reason`, domyślnie `plugin`. |
| `teleport` | Przenosi byt, który nie jest graczem. Najpierw pytane są pozostałe wtyczki przez `"entity_moved"` i mogą wybrać inne miejsce lub to zatrzymać. `entity_teleport` przenosi bez pytania. | `to` jako trzy liczby, `world`, `yaw` i `pitch`. |
| `effect`, `remove_effect` | Nadaje efekt statusu lub go usuwa. Odpowiada `changed`. | `id`, `duration` w tickach, `amplifier` i `flags`, tak jak w `entity_add_effect`. `remove_effect` bez `id` usuwa wszystkie. Z `told` najpierw pytane są pozostałe wtyczki, które mogą to zatrzymać: `"player_effect_give"` dla gracza i `"effect_apply"` dla moba. |
| `air` | Ustawia zapas powietrza. Najpierw pytane są pozostałe wtyczki przez `"entity_air"` i mogą to zmienić lub zatrzymać. | `air`, w tickach. |
| `ride` | Sprawia, że wsiada na coś lub zsiada. Zwraca `conflict`, jeśli to niemożliwe. | `on` lub nic, aby zsiąść. Z `told` najpierw pytane są inne pluginy przez `"entity_mount"`, także o to, na co wsiada zaraz potem, `next`. `leaves` podaje się razem z nim, gdy zsiada gracz. Jeśli `leaves` to uchwyt tego, na czym siedzi, a to samo wywołanie to usuwa, znika to dopiero wtedy, gdy pozostałe się o tym dowiedzą. Z `quiet` żaden plugin się o tym nie dowiaduje. Z `free` wsiada tylko ktoś, kto na niczym nie jedzie. `goes` jest dla gracza, który zaraz po zejściu jest teleportowany. |
| `state` | Zmienia to, co byt robi. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` oraz `visual_only` pioruna, 0 lub 1, `no_physics`, aby przechodzić przez bloki, w przypadku gracza do jego następnego ticka, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` i `stingers`, `velocity`, czyli ruch jako lista trzech liczb, do którego trafienie dodaje swoje pchnięcie, jeśli ustawiono go w zdarzeniu trafienia, oraz słowa z sekcji [Stany](#states). |
| `swing` | Macha ręką. | `hand` oraz `kind` i `duration`, jak w `entity_swing`. |
| `raid` | Oznacza najeźdźcę jako należącego do najazdu albo do żadnego. Nie dołącza on do żadnej fali, więc pasek najazdu i lista najeźdźców się nie zmieniają. Najeźdźca, który jest w fali, najpierw ją opuszcza. Zwraca `conflict`, gdy teraz nie może jej opuścić. | `raid`, numer najazdu. Bez niego najeźdźca nie należy do żadnego najazdu. |
| `sight_range` | Sprawia, że byt jest widoczny z tej odległości, najwyżej tak daleko, jak sięga widok gracza, do wyładowania jego chunku. Bez `blocks` znów obowiązuje odległość jego typu. | `blocks`. |
| `event`, `animate`, `hurt_look` | Pokazuje widzącym byt zdarzenie bytu, animację lub czerwone przechylenie przy zranieniu. | `event`, `action` lub `yaw`. |
| `by_default` | Czy widzą go gracze, którym żadna wtyczka go nie pokazała ani nie ukryła, co zostaje z nim zapisane. Zwraca `changed`, czyli UUID graczy, dla których widoczność się zmieniła, w kolejności dołączenia. | `on`, 0 lub 1. |
| `target`, `attack` | Sprawia, że mob coś ściga lub raz to uderza. Przy `attack` uderza też gracz, według zasad własnego kliknięcia, ale z dowolnej odległości. | `to`. Bez tego `target` sprawia, że mob odpuszcza. |
| `shoot` | Sprawia, że mob, który strzela lub rzuca, zrobi to w kogoś w swojej następnej turze. | `entity` i `power`, czyli naciągnięcie łuku, domyślnie 1. |
| `blink` | Teleportuje endermana. Odpowiada `moved`. | `entity`, aby znalazł się blisko kogoś, lub nic dla dowolnego miejsca w promieniu 32 bloków. |
| `burst` | Rozbija rzuconą miksturę lub rozrywa ładunek wiatru w jego miejscu, po czym on znika. | |
| `arrows` | Ustawia, ile strzał tkwi w mobie lub graczu. Z `told` inne pluginy są najpierw pytane przez `"entity_act"`. Bez tego żaden plugin się o tym nie dowiaduje. | `count` i `told`, 0 lub 1. |
| `hit` | Sprawia, że strzała, coś rzuconego, kula ognia lub haczyk wędki trafia w byt, jakby w niego wleciał. | `entity` i `at`, czyli miejsce trafienia, trzy liczby, domyślnie tam, gdzie jest pocisk. |
| `pull` | Przyciąga to, co złapał haczyk wędki, do tego, kto go zarzucił. Odrzucane, jeśli nic nie złapał. | |
| `retrieve` | Sprawia, że ten, kto zarzucił haczyk wędki, go zwija. Odpowiada `wear`, czyli jak bardzo zużyłoby to wędkę, która się przez to nie zużywa. | `hand`, czyli ręka z wędką, 0 główna i 1 druga, domyślnie 0. |
| `explode` | Wysadza od razu wagonik z TNT. | `power`, czyli siła wybuchu, domyślnie 4. Albo `speed` w blokach na tick: wtedy wybuch jest taki, jaki sam wagonik powoduje, gdy uderzy w coś z tą prędkością. |
| `sleep`, `wake` | Kładzie osadnika do łóżka lub go budzi. Odpowiada `slept` lub `woken`. | `pos`, czyli blok łóżka. |
| `drink` | Sprawia, że czarownica pije miksturę. | `item`. |
| `swallow`, `ignite_cube` | Sprawia, że kostka siarki połyka przedmiot, lub zapala trzymany przez nią blok. Odpowiada `did`. | `item` lub `soon`, 1 dla krótkiego lontu. |
| `disturb` | Sprawia, że strażnik, który na nikogo nie jest zły, idzie obejrzeć blok. | `pos`. |
| `rouse` | Ożywia skrzypiącego przeciwko graczowi lub znów go unieruchamia. | `entity` lub nic. |
| `school` | Sprawia, że dorsz, łosoś lub ryba tropikalna płynie za inną albo przestaje. | `entity` lub nic. |
| `walk` | Sprawia, że mob dokądś idzie. | `to` i `speed`. Bez `to` się zatrzymuje. Odpowiada `goes`, czyli czy jest droga. |
| `look` | Sprawia, że mob gdzieś patrzy. | `at` oraz `turn` i `tilt`, czyli o ile stopni na tick się obraca i jak bardzo najwyżej przechyla głowę. |
| `use` | Sprawia, że używa tego, co trzyma. | `do`, czyli `start`, `stop` lub `finish`, `hand` i `ticks`, czyli ile jeszcze pozostało. |
| `wear` | Zużywa to, co trzyma lub nosi, tak jak przy używaniu. | `amount` i `slot`: 0 główna ręka, 1 druga ręka, od 2 do 5 od stóp do głowy, 6 ciało, 7 siodło. |
| `pickup` | Pokazuje, jak podnosi przedmiot, który pozostaje na miejscu. | `entity`, czyli przedmiot, i `amount`. |
| `shear` | Strzyże moba, który upuszcza to, co zwykle. | |
| `zombify` | Zamienia osadnika w osadnika zombie. Odpowiada jego `uuid`. | |
| `trades` | Zmienia oferty osadnika. Odpowiada `added`, czyli liczbą nowych ofert. | `do`, czyli `restock`, `demand`, aby tylko przeliczyć ceny, `add` lub `levels`, oraz `amount`, czyli liczba ofert z jego poziomu lub liczba poziomów w górę. `make` sprawia, że osadnik lub wędrowny handlarz, którego nikt jeszcze nie pytał, tworzy teraz swoje oferty, a `added` to ich liczba. |
| `memory` | Sprawia, że mózg moba, który go ma, coś zapamiętuje lub zapomina. | `name`, np. `minecraft:home`, `value` w postaci z zapisów świata lub nic, aby zapomnieć, oraz `ticks`, czyli jak długo pamięta, domyślnie na zawsze. |
| `combat` | Zmienia obrażenia z trwającej walki pamiętane przez gracza lub moba, z których powstaje komunikat o jego śmierci. | `reset`, 1, aby zapomnieć wszystkie, `entries`, czyli te, które zachować zamiast nich, i `add`, czyli jeszcze jedno, każde takie jak w `get_combat`. |
| `goals_out` | Usuwa zadania moba, dopóki jest wczytany: te o danym `name`, te, które zajmują jedno z `controls`, lub wszystkie. | `name`, tak jak w `get_goals`, i `controls`: 1 ruch, 2 patrzenie, 4 skakanie i 8 cel ataku, zsumowane. Z `priority` tylko te o tym priorytecie. |
| `goal` | Zajmuje wśród zadań moba miejsce dla zadania, które wykonuje sama wtyczka. Dopóki chce ono działać (`wants`) i ma swoje sterowanie, nie dostanie go żadne zadanie o większej liczbie `priority`. | `id`, czyli liczba wybrana przez wtyczkę, `priority`, `controls` i `wants`. `gone` zwalnia miejsce. `firm` nie pozwala innym przejąć jego sterowania, gdy działa. Z `name` jest to jedno z zadań Minecrafta, np. `PanicGoal`, wykonywane przez serwer i tworzone z `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` oraz wartości tak lub nie w `level`, `checks_idle`, `follows_unseen`, `alerts` i `must_see`. `of` wymienia rodzaje, których szuka, `mobs` oznacza każdy. |
| `move` | Natychmiast przesuwa moba, na ile pozwalają bloki na drodze. | `by`, trzy wartości double. |
| `travel` | Porusza moba tak, jak porusza się w swoim ticku, przez wodę i powietrze oraz na stopnie, z jego `speed`. | `by`, trzy wartości double: w bok, w górę i do przodu. |
| `jump` | Sprawia, że mob wyskakuje z ziemi na sposób swojego rodzaju, gdziekolwiek jest. | |
| `run` | Wykonuje teraz jedną część tury moba, dla wtyczki, która wyłącza jego AI przez `NoAI` i sama nim porusza, a potem używa `travel`. | `part`: `navigation`, `moves`, `look`, `jump` lub `body`. Z `as` część `moves` działa jako `walking`, `flying` (`tilt` i `hovers`) lub `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` i `held_up`), a `look` jako `walking` lub `swimming` (`turn`), zamiast sposobu jego rodzaju. |
| `gets_about` | Sprawia, że mob szuka drogi w inny sposób niż jego rodzaj, do ponownego wczytania. Porzuca obecną drogę. | `way`: `ground`, `flying`, `swimming`, `amphibious` lub `climbing`. `costs`, czyli koszt typów drogi podczas jej szukania, np. `{walkable: 0.0f}`. `way` może też być `own`, czyli znów sposób jego rodzaju. |
| `path_costs` | Zmienia koszt typów drogi dla moba, do ponownego wczytania. | `costs`, czyli złożony tag z typami drogi, np. `water_border`, i wartościami float. Poniżej 0 całkiem ich unika. |

Te dotyczą graczy:

| Czynność | Działanie | Dane |
| --- | --- | --- |
| `kick` | Rozłącza gracza. | `reason`. |
| `say` | Mówi coś na czacie w imieniu gracza, więc wtyczki się o tym dowiadują, z `by_plugin`. Klienty dostają to jako wiadomość bez nadawcy i nigdy nie liczy się to jako spam. Z `told` własne funkcje obsługi `"player_chat"` tej wtyczki nie są pytane, a gdy żadna inna wtyczka nie nasłuchuje, wiadomość pada, zanim wywołanie pójdzie dalej. | `text`, do 16 384 znaków, `told`, 0 lub 1, a z nim `shown` i `excluded_recipients` takie jak w zdarzeniu. |
| `unknown_command` | Mówi graczowi, że polecenie, które miał wpisać, nie istnieje albo jest niepełne. Z `told` własne funkcje obsługi `"unknown_command"` tej wtyczki nie są pytane, a pozostałe są pytane wcześniej. | `line` bez `/`, `told`, 0 lub 1, oraz `message`, komponent tekstowy, taki jak podaje `command_check` w `unknown`. Bez niego nic nie jest mówione. |
| `respawn` | Odradza gracza po zakończeniu wywołania, jeśli nie żyje. Aby nastąpiło to podczas wywołania, użyj najpierw `ask`: ustala ono miejsce i odpowiada `world`, `at`, `yaw`, `pitch`, `kind` i `missing`, tak jak `player_respawn`, lub `later`, jeśli musi to poczekać na koniec wywołania. Potem `go` tam go umieszcza. Twoja własna funkcja obsługi `player_respawn` nie jest wtedy pytana, tylko te z innych wtyczek. | `ask` lub `go`. Z `go` także `world`, `at`, `yaw` i `pitch`, aby umieścić go gdzie indziej. |
| `respawn_point` | Ustawia miejsce odrodzenia gracza lub je usuwa. Z `told` pozostałe wtyczki są najpierw pytane przez `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` i `told`. |
| `sleep`, `wake` | Kładzie gracza spać lub go budzi. `sleep` odpowiada `slept`. | `pos` i `forced`, aby spać niezależnie od pory. |
| `sleep_ignored` | Pozwala, by noc minęła bez niego. | `on`. |
| `open_sign` | Po zakończeniu wywołania otwiera edytor tabliczki w jego świecie. | `pos` i `front`, 0 dla tyłu. |
| `camera` | Sprawia, że obserwator patrzy oczami czegoś. | `to` lub nic dla własnych oczu. |
| `stat` | Ustawia statystykę. | `kind`, `value` i `count`. |
| `cooldown` | Ustawia, jak długo nie można używać przedmiotu. | `group` i `ticks`. |
| `mend` | Naprawia doświadczeniem to, co gracz ma na sobie. Odpowiada `left`, czyli ile pozostało. | `amount`. |
| `active` | Liczy się jako aktywność gracza dla `player-idle-timeout`. | |
| `break_block` | Niszczy blok tym, co gracz trzyma, jakby sam go wydobył. Odpowiada `broke`. Z `told` własne funkcje obsługi `"block_break"` tej wtyczki nie są pytane, a gdy nasłuchują inne wtyczki, blok zostaje zniszczony po zakończeniu wywołania, bez odpowiedzi. Z `holds` to, co wypada, jest wstrzymywane w trakcie wywołania: odpowiedź zawiera numer `held` i przedmioty `drops`, aż do `drop_held` lub końca wywołania. Gdy blok zostaje zniszczony po wywołaniu, funkcje obsługi wtyczki są wtedy pytane o to, co wypada, z `told` w zdarzeniu. Z `wears`, 0 lub 1, wstrzymywane jest także zużycie narzędzia: odpowiedź podaje je jako `wear`, przed zaklęciami, aż do `wear_held`. | `pos`, `told`, 0 lub 1, `holds`, 0 lub 1, oraz `freed`, 1, aby zniszczyć go bez względu na to, co gracz trzyma, gdy `get_break` podaje dla niego `refused`. `drops` i `xp` to wynik własnych funkcji obsługi wtyczki i zastępują to, co daje blok. |
| `drop_held` | Pozwala wypaść temu, co wstrzymał `break_block`. To, co nadal jest wstrzymane na końcu wywołania, wypada bez zmian, razem z doświadczeniem. | `held`, czyli numer, a jeśli mają to być inne przedmioty, `drops` i `drop_data` takie jak w `"block_break"`. |
| `wear_held` | Zużywa narzędzie za blok zniszczony przez `break_block` z `wears`, gdy własne funkcje obsługi wtyczki zostały już zapytane. Inne wtyczki nasłuchujące zużycia są pytane na końcu wywołania i wtedy narzędzie się zużywa. To, co nadal jest wstrzymane na końcu, następuje potem. | `held`, czyli numer, oraz `amount`, czyli ile zostało ze zużycia, 0 dla żadnego. |
| `view_distance` | Ustawia, z ilu chunków wokół otrzymuje dane, najwyżej tyle, ile wysyła serwer. | `chunks` lub 0 dla wartości serwera. |
| `simulation_distance` | Ustawia, na ile chunków wokół niego świat wykonuje ticki, niezależnie od wartości serwera. | `chunks`, od 2 do 32, lub 0 dla wartości serwera. |
| `save` | Zapisuje go teraz. | |
| `commands` | Ponownie wysyła mu listę poleceń. | |
| `show_slots` | Od razu mówi klientowi gracza, co jest w slotach jego ekwipunku, tak jak robi to Paper, gdy plugin je ustawia. To, co naprawdę się zmieniło, jest wysyłane jeszcze raz po wywołaniu. Dla pluginu, który nie działa jak na Paperze, nic nie robi. | `slots`, tablica int: od 0 do 40, 41 dla ciała, 42 dla siodła i -1 dla kursora. Z `open` mówi o tym otwarte menu i nic nie jest wysyłane ponownie. |
| `hide` | Ukrywa przed nim gracza lub byt albo go pokazuje. Trwa to do zakończenia działania wtyczki albo do wyjścia lub wyładowania ukrytego. Z nazwą w `by` liczy się dla wtyczki o tej nazwie i pozostaje po zakończeniu działania twojej wtyczki. Zwraca `changed`, czyli czy zmieniło to jego widok. | `uuid`, `on` i ewentualnie `by`. |
| `list` | Usuwa gracza z jego listy graczy lub go na nią wpisuje. | `uuid` i `on`. |
| `tab_name`, `tab_order` | Ustawia jego nazwę na liście graczy lub miejsce. | `name` lub `order`. |
| `display_name` | Ustawia nazwę, pod którą pokazują go czat i inne wtyczki, aż wyjdzie z serwera, a bez `name` przywraca jego własną. | `name` oraz `end`, czyli kody `§`, którymi kończy się tekst. |
| `tab_text` | Ustawia tekst nad i pod jego listą graczy, dopóki nie wyjdzie, wspólny dla wszystkich wtyczek. Gdy brakuje jednego z nich, ten znika albo zostaje przy `keep` równym 1, a pusty compound go usuwa. Z `again` jest tylko wysyłany jeszcze raz, jeśli ustawiono go dokładnie tyle razy. Zwraca `count`, czyli ile razy go ustawiono. | `header` i `footer`, `keep` oraz `again`. |
| `transfer` | Przenosi go na inny serwer. | `host` i `port`. |
| `store_cookie` | Zostawia bajty u jego klienta. | `key` i `value`, do 5120 bajtów. |
| `completions` | Zmienia podpowiedzi czatu dla niego. | `action`, 0 dodaj, 1 usuń i 2 ustaw, oraz `words`. |
| `add_pack`, `remove_pack` | Proponuje paczkę zasobów lub ją usuwa. | `id`, `url`, `hash`, `required` i `prompt`. Bez `id` znikają wszystkie. |

Te dotyczą graczy utworzonych przez wtyczkę za pomocą `player_add`, którzy [nie mają klienta](players.md#players-without-a-client). Dla każdego innego gracza zwracają `bad_argument`. Wszystkie oprócz `leave` następują po zakończeniu wywołania, w kolejności z innymi zleceniami dla tych graczy, więc wtyczki otrzymują wynikające z nich zdarzenia.

| Czynność | Działanie | Dane |
| --- | --- | --- |
| `tick` | Tick gracza, który innym daje połączenie ich klienta: porusza się, oddycha, je i otrzymuje obrażenia. Czeka, dopóki jego chunk nie jest wczytany. | Klawisze, które w nim trzyma: `forward` i `sideways`, wartości float od -1 do 1, w lewo powyżej 0, i `jump`, 0 lub 1. |
| `place` | Gracz jest w innym miejscu swojego świata lub inaczej obrócony i porusza się dalej tak jak przedtem. Bez zdarzenia. | `at`, trzy wartości double, `yaw` i `pitch`. To, co pominięte, pozostaje bez zmian. |
| `options` | To, co klient powiedziałby o sobie. Chunki, które gracz utrzymuje wczytane, zależą od `view_distance`, równego 2, dopóki go nie ustawisz, i od wartości serwera. Zmiana wywołuje `"client_options"`. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` lub `hidden`, `chat_colors`, `skin_parts`, po bicie na każdą część, `main_hand`: `left` lub `right`, `text_filtering`, `server_listing` i `particles`: `all`, `decreased` lub `minimal`. To, co pominięte, pozostaje bez zmian. |
| `click` | Kliknięcie lub klawisz, jakby pochodziły od klienta gracza: te same reguły i te same zdarzenia. Klient próbuje obiema rękami na tym, na co wskazuje, a potem bez tego, aż któraś próba coś da. Zleć wszystkie w tej kolejności, a te po pierwszej skutecznej zostaną pominięte. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` dla towarzyszącego machnięcia, `dig`, aby zacząć kopać blok, `stop_digging`, `dug`, gdy jest wykopany, `release`, aby puścić używany przedmiot, np. łuk, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab` lub `loaded`, bo bez niego nic innego nie liczy się w pierwszych trzech sekundach gracza. `pos` i `face` dla bloku, `cursor`, czyli kliknięty punkt, liczony od narożnika bloku lub stóp bytu, `entity` i `hand`, 1 dla drugiej. |
| `leave` | Gracz wychodzi i jest zapisywany. Na czacie nikt się o tym nie dowiaduje, choć `"player_quit"` zawiera komunikat. Wywołanie już go nie znajduje, a zdarzenie następuje w następnym ticku. | |

A te zmieniają tylko to, co pokazuje klient gracza, dopóki serwer nie wyśle następnym razem prawdziwego stanu:

| Czynność | Pokazuje | Dane |
| --- | --- | --- |
| `show_block`, `show_blocks` | Inne bloki. | `pos` i `state` lub `blocks`, czyli tablica wartości int z `x`, `y`, `z` i stanem każdego. |
| `show_tile` | Inne dane w bycie blokowym. | `pos`, `type` i `data`. |
| `show_sign` | Edytor tabliczki, która nie musi istnieć. To, co gracz napisze, wraca jako `"sign_written"`. | `pos` i `front`, 0 dla tyłu. |
| `show_crack` | Blok w trakcie niszczenia. | `pos`, `id`, czyli liczba dla każdego pokazywanego bloku, i `stage` od 0 do 9. |
| `show_level_event` | Zdarzenie poziomu. | `pos`, `event` i `data` lub `record`, czyli przedmiot płyty, której utworu używa zdarzenie. |
| `show_map` | Zawartość mapy. | `map`, `scale`, `locked`, `icons`, każda z `type`, `x`, `y`, `rotation` i ewentualnie `name`, oraz `x`, `y`, `width`, `height` i `colors`, czyli zmieniana część obrazu. |
| `show_experience` | Inny pasek doświadczenia. | `progress`, `level` i `total`. |
| `show_health` | Inne serca i głód lub znów własne. | `health`, `food` i `saturation`. |
| `health_scale` | Pełne zdrowie jako tyle punktów, po dwa na serce, do wyjścia gracza. | `scale` i `on`. |
| `compass` | Inne miejsce wskazywane przez kompasy. | `pos`, `dimension` i `yaw`. |
| `show_effect` | Efekt lub, z `gone`, jego brak. | `entity`, `id`, `amplifier`, `duration` i `flags`. |
| `show_event`, `show_hurt` | Zdarzenie bytu lub przechylenie przy zranieniu. | `entity` oraz `event` lub `yaw`. |
| `show_sound` | Dźwięk, który podąża za bytem. | `entity`, `sound`, czyli ID, oraz opcjonalnie `category` o numerach jak w `player_sound`, `volume`, `pitch` i `seed`. Z `at`, trzema liczbami, dźwięk zostaje w tym miejscu. |
| `show_equipment` | Co byt trzyma i nosi. | `entity` i `slots`, czyli złożony tag z przedmiotami. |
| `stop_sound` | Zatrzymuje dźwięki. | `sound` i `category`. |
| `game_event` | Zdarzenie gry, np. deszcz. | `event` i `param`. |

`world_act` ma dwie, które coś robią. `explode` przyjmuje `at`, `power`, do 128, `fire`, `breaks`, 0, aby nie ruszać bloków, i `source`. Bez `source` każdy zniszczony blok upuszcza przedmioty. Gdy jest podane, decydują reguły gry dla TNT lub mobów, a wybuch nie rani źródła, chyba że `hurts_source` wynosi 1. Druga, `save`, zapisuje każdy świat tak jak `save-all flush`, a po powrocie z wywołania pliki są kompletne. `forget_uuid`, z `name` świata, który nie jest otwarty, usuwa UUID zapisany przez Paper w jego folderze. Wymaga też `whole_world`. `put_player`, z `player`, czyli UUID, i `data`, wszystkim, co zwraca `get_saved`, zapisuje to dla gracza, który nie jest online. Zapis następuje po tym, co jeszcze zapisuje wyjście gracza. To, co serwer trzyma w tym pliku dla siebie, na przykład przedmioty, które ma jeszcze oddać, pozostaje takie jak w pliku. Kończy się błędem `conflict`, jeśli gracz jest online lub właśnie dołącza, `not_found`, jeśli nigdy tu nie był, i `bad_argument`, jeśli dane należą do innego gracza lub logowanie nie mogłoby ich odczytać. Wymaga też `player_admin`.

### Odczyty {#looks}

Czynność o nazwie zaczynającej się od `get_` tylko odczytuje i odpowiada tym, co znalazła, także w funkcji obsługi zdarzenia. Wtyczce natywnej zwracają one `wrong_phase`.

| Odczyt | Odpowiedź | Dane |
| --- | --- | --- |
| `get_data` | Zapisane dane bytu. | `keys`, czyli lista, aby otrzymać tylko te. |
| `get_state` | Te ze słów z sekcji [Stany](#states), które byt ma. | `of`, czyli lista słów. |
| `get_synced` | `values`, czyli tablica bajtów dla każdej wartości bytu znanej klientom: jej ID, 1, jeśli nie jest domyślna, lub 0, a potem ID serializatora i wartość w postaci z `set_entity_data`. | |
| `get_sight_range` | Z jakiej odległości jest widoczny, w blokach: `blocks` sam i `reach` z tym, co na nim jedzie. Puste, jeśli nie jest jeszcze śledzony. | |
| `get_path` | Droga, którą idzie mob, lub ta, którą by znalazł: `nodes`, czyli tablica wartości int z `x`, `y` i `z` każdego węzła, `next`, czyli węzeł, do którego idzie, i `reached`, czyli czy kończy się na miejscu. Puste, jeśli jej nie ma. | `to` i `reach`, czyli odległość w blokach, która wystarcza. |
| `get_goals` | `goals`, czyli złożony tag dla każdego zadania moba: `name` lub `id` dla zadania wtyczki, `priority`, `controls` i `running`. `targets` mówi, czy wybiera ono, kogo ściga mob. Obok nich `chooses`, czyli czy zadania zaczynają się i kończą w jego następnym ticku, co dzieje się w co drugim. | |
| `get_dig` | Dla węszyciela: `can`, czyli czy może kopać tam, gdzie jest, lub `at`, czyli blok, przy którym mógłby kopać, za każdym razem inny i pomijany, jeśli go nie znajdzie. | `finds`, 1 dla `at`. |
| `get_memory` | `value`, czyli co mózg moba pamięta pod daną nazwą, pomijane, jeśli nic. | `name`. |
| `get_combat` | Walka, w której jest gracz lub mob. `entries` to jego obrażenia, od najstarszych: `type`, czyli typ obrażeń, `cause` i `direct`, czyli UUID sprawcy i tego, co trafiło, `amount`, `distance`, czyli z jakiej wysokości spadł, i `fall`, czyli skąd spadł: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` lub `water`. `significant` to miejsce najgorszego upadku wśród nich, `hurting` i `fighting` mówią, czy walka jeszcze trwa i czy z kimś, `duration`, ile ticków trwała, `last`, ile miał ticków przy ostatnim zranieniu, a `falling`, skąd spadłby teraz. | `message`, aby otrzymać też `message`, jaki miałaby teraz jego śmierć. |
| `get_reward` | `experience`, czyli ile mob upuściłby teraz. Część jest za każdym razem losowana. | |
| `get_hangs` | 1 lub 0, jeśli obraz lub ramka na przedmiot spadłyby po tej zmianie. | `Facing` dla ramki, `facing` lub `variant` dla obrazu, w postaci, w jakiej są zapisywane. |
| `get_viewers` | `viewers`, czyli UUID graczy, których klienci mają byt, i `by_default`. | |
| `get_guards` | `guards`, czyli ile z obrażeń odjąłby każdy rodzaj ochrony. | `type` i `amount`. |
| `get_sees` | 1 lub 0, jeśli wtyczka ukrywa coś przed graczem. | `uuid`. |
| `get_client` | Co serwer wie o kliencie gracza, np. `brand`, `address`, `input` i `idle_ms`. `loaded` ma wartość 1, gdy klient ma już świat wokół siebie. `made` jest obecne, z wartością 1, dla gracza utworzonego przez wtyczkę, który klienta nie ma. `display_name` i `display_end` są obecne, dopóki wtyczka nazywa go inaczej, a z `only` równym `display_name` odpowiedź zawiera tylko te dwa pola. `header` i `footer` to teksty jego listy graczy, a `tab_count` mówi, ile razy je ustawiono. Z `only` równym `tab_text` odpowiedź zawiera tylko te pola. | `only`. |
| `get_respawn` | Gdzie gracz odrodziłby się dzięki łóżku lub kotwicy: `dimension`, `at`, `yaw` i `pitch`. | |
| `get_break` | Co nie pozwoliłoby graczowi zniszczyć bloku; każde z wartością 1 i tylko wtedy, gdy zachodzi: `refused`, że nie może tego zrobić to, co trzyma w trybie kreatywnym, na przykład miecz, `stays`, że mogą to tylko mistrzowie gry, oraz `barred`, czyli jego tryb gry. Z `xp` także ile doświadczenia daje blok, `xp`, ustalone przez próbę, gdy nic nie stoi na przeszkodzie, blok może je dać i serwer nie jest w połowie kroku. Z `drops`, w `"block_break"`, także co daje teraz blok tego zdarzenia, `drops`, gdy gracz trzyma już coś innego, na przykład gdy narzędzie zużyło się przy niszczeniu innych bloków w tym zdarzeniu. | `pos` oraz `xp` i `drops`, 0 lub 1. |
| `get_stat`, `get_cooldown` | `count` lub `ticks`. | `kind` i `value` lub `group`. |

A dla świata, przez `world_act`:

| Odczyt | Odpowiedź | Dane |
| --- | --- | --- |
| `get_ray` | Blok, na który najpierw trafia linia: `at`, `block` i `face`. | `from`, `to`, `solid`, 1 tylko dla tego, co przeszkadza w ruchu, i `fluids`, 1 dla źródeł i 2 dla dowolnych. |
| `get_near` | `entities`, czyli uchwyty tego, co jest w prostopadłościanie, i `boxes`, po sześć wartości double. | `box`, sześć wartości double. |
| `get_structure` | ID najbliższej struktury, `found`, i jej miejsce, `at`, lub nic. | `pos`, `of`, czyli lista ID struktur, `radius`, czyli na ile kwadratów, w których jest rozmieszczana, szukać, domyślnie 100, i `unexplored`, 1 dla takiej, do której nie prowadziła jeszcze żadna mapa odkrywcy. |
| `get_biome` | ID najbliższego biomu, `found`, i jego miejsce, `at`, lub nic. | `pos`, `of`, czyli lista ID biomów, `radius` w blokach oraz kroki szukania, `across` i `up`, domyślnie 32 i 64. |
| `get_biome` z `natural` | Co mówi sam generator świata, niezależnie od zawartości chunków: `found`, czyli ID biomu w danym miejscu dla `biome` lub lista wszystkich, które może utworzyć, dla `all`, albo `climate`, czyli temperatura, wilgotność, kontynentalność, erozja, głębokość i dziwność w danym miejscu w dziesięciotysięcznych. Dla `block` jest to, jaki jest blok bez ładowania jego chunku: jego biom jako `found`, początek komórki o boku czterech bloków, która ma ten biom, jako `at`, `temperature` i `downfall` oraz światło nieba, `light`. | `natural`, jedno z `biome`, `all`, `climate` i `block`, `pos` dla miejsca, a dla `block` także `of`, lista z jednym ID biomu, aby otrzymać klimat w tym biomie. |
| `get_poi` | Typy punktów zainteresowania w okolicy, `found`, i miejsce każdego, `at`. | `pos`, `of`, czyli lista ID typów, `radius` w blokach, najwyżej 4096, i `taken`, 0 dla tych z wolnym miejscem i 1 dla zajętych. |
| `get_attributes` | `attributes`, czyli atrybuty, z którymi zaczynają byty danego typu, każdy z wartością bazową. | `of`, czyli ID typu. |
| `get_burn` | Przez ile `ticks` przedmiot pali się jako paliwo, 0 dla takiego, który się nie pali. Piec hutniczy lub wędzarnia zużywa go szybciej. | `item`, czyli stos przedmiotów. |
| `get_left` | Czym był byt w chwili opuszczenia świata: to, co zapisał, jako `data`, jego bryła `box`, wysokość oczu `eyes` i przez ile `ticks` istniał. Nic dla bytu, którego serwer nie zachował: zachowuje kilka tysięcy ostatnich, o które pytała wtyczka, i tylko wtedy, gdy działa wtyczka zachowująca się jak w Paper. | `entity`, czyli uchwyt, który miał. |
| `get_synced_type` | `values`, czyli co klienci mają o świeżo utworzonym mobie danego typu, tak jak w `get_synced`. | `of`, czyli ID typu. |
| `get_path_type` | Czym jest miejsce dla chodzącego moba, `type`: nazwa z Minecrafta małymi literami, np. `walkable`. | `pos`. |
| `get_saved` | Zapisane `data` gracza, `count` statystyki lub czas, kiedy przyszedł po raz pierwszy, wyszedł poprzednim razem, ostatnio się zalogował i był ostatnio widziany. Nie musi być online. Z `stored` 1 `data` to także dla gracza online to, co jest w jego pliku, wraz z zapisami, które są jeszcze w drodze, a nie jego obecny stan. | `uuid` oraz `kind` i `value` lub `times`. |
| `get_player_entity` | `entity` gracza. W przeciwieństwie do `player_entity` odpowiada też dla gracza, który zginął i jeszcze się nie odrodził, a jego atrybuty i dane nadal można odczytać. | `player`. |

### Stany {#states}

Czynność `state` zmienia te słowa, a odczyt `get_state` je odczytuje. Nie są zapisywane, z wyjątkiem `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself` i `stays_invisible`: gdy któreś z nich raz zmieniono, jest zapisywane razem z bytem pod nazwą, jaką ma dla niego Paper, np. `Bukkit.Aware`. Słowo, którego byt nie ma, jest ignorowane, a odczyt je pomija. Gracz po odrodzeniu zachowuje `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage` i `stays_invisible`.

Tak lub nie to 1 lub 0. Inny byt to w czynności jego uchwyt lub 0, jeśli żaden, a w odczycie jego UUID. Jeśli takiego bytu nie ma, odczyt pomija słowo.

| Dla | Słowa |
| --- | --- |
| Gracze | `ticks`, czyli jak długo gracz tu jest. `exp_ticks`, czyli za ile znów może zbierać doświadczenie. `affects_spawning`, 0, aby nic się z jego powodu nie odradzało. `flying_fall_damage`, 1, aby upadki go raniły, nawet jeśli może latać, -1, dopóki wtyczka tego nie ustawi. `floating_ticks`, czyli jak długo wisi w powietrzu, za co jest rozłączany. `full_regen_every`, czyli ile ticków mija między leczeniem całkiem najedzonego gracza, zwykle 10, `regen_every`, to samo dla nie całkiem najedzonego, zwykle 80, i `starve_every`, czyli po ilu głód znów go rani, zwykle 80. `hurt_yaw`, czyli z której strony przyszło ostatnie trafienie, w stopniach względem kierunku, w którym patrzył. Tylko do odczytu: `view_chunks`, czyli to, co ustawiło `view_distance`, i `simulation_chunks`, czyli to, co ustawiło `simulation_distance`. `sent_chunks`, też tylko do odczytu, to chunki, które ma jego klient, każdy jako `z << 32 \| (x & 0xffffffff)`. |
| Gracze, moby, stojaki na zbroję | `most_air`, czyli na ile ticków byt może wstrzymać oddech. `collides`, 0, aby inne go nie popychały, a pociski przez niego przelatywały. `most_no_damage_ticks`, czyli od ilu `no_damage_ticks` zaczyna po ciosie, zwykle 20. `pose_locked` i `freeze_locked`, 1, aby poza lub stopień zamarznięcia pozostały bez zmian. `stays_invisible`, 1, aby pozostał niewidzialny bez względu na efekty i tryb gry, gdy `invisible` już go takim uczyniło. Tylko do zmiany: `stance`, czyli numer pozy. `exempt`, czyli lista UUID, dla których `collides` działa odwrotnie. Tylko do odczytu: `slots`, czyli których miejsc na wyposażenie może teraz używać, zsumowane: główna ręka 1, druga ręka 2, stopy 4, nogi 8, klatka piersiowa 16, głowa 32, ciało 64, siodło 128. |
| Wszystkie oprócz graczy | `ticks`, czyli jak długo byt żyje. `saved`, 0, aby nie zapisywać go ze światem. `no_physics`, 1, aby przepuścić go przez bloki. `incendiary`, czyli czy jego wybuch zostawia ogień, pomijane, dopóki wtyczka tego nie ustawi. `blast_power`, czyli jak silny jest wybuch kuli ognia lub czaszki Withera, pomijane, dopóki wtyczka tego nie ustawi. `shot_from`, czyli dozownik, z którego wyleciał, tablica trzech wartości int. `size`, czyli szerokość i wysokość, dwie wartości float. Obowiązuje, dopóki nie zmieni się w nim coś, co decyduje o rozmiarze. Pusta lista przywraca zwykły rozmiar. Tylko do odczytu: `controller`, czyli kto nim kieruje, `can_be_shot`, czyli czy pocisk może go trafić, i `lets_through`, czyli czy kula ognia mimo to przez niego przelatuje. `ticks_itself`, 0, aby serwer nie wykonywał jego ticków: pozostaje bez zmian, dopóki nie zmieni go wtyczka. `step_height`, czyli na jaką wysokość wchodzi bez skoku. Istoty żywe mają to zamiast tego ze swojego atrybutu. `friction`, 0, aby nie spowalniało go ani powietrze, ani ziemia, 1, aby zawsze to robiły, -1 tak jak u jego rodzaju. Przedmiot zachowuje tylko prędkość poziomą, a wagonik się tym nie kieruje. `needs_sync`, 1, aby klienci dowiedzieli się w tym ticku, jak się porusza. Tylko do odczytu: `was_at`, czyli gdzie był na początku ostatniego ticka, trzy wartości double, i `collided`, czyli na co wtedy wpadł, zsumowane: 1 dla ściany, 2 dla czegoś nad nim lub pod nim, 4 dla ziemi. Również tylko do odczytu: `depths`, czyli jak głęboko jest w wodzie i w lawie, dwie wartości double, i `was_in_snow`, czyli czy w poprzednim ticku był w sypkim śniegu. |
| Moby | Tylko do odczytu: `seats`, czyli gdzie siedzą jego jeźdźcy, zanim się obróci, lista trzech wartości double dla każdego. `moves_to`, czyli dokąd idzie w linii prostej i jak szybko, cztery wartości double, lub pusta lista, aby się zatrzymał. `operation`, 0, gdy czeka, 1 w drodze, 2, gdy idzie bokiem, i 3, gdy wskakuje na blok. `behaviors`, czyli czy jego mózg ma co robić, 0, aby wszystko z niego usunąć. Tylko do zmiany: `behaving`, 0, aby zakończyć to, czym mózg jest zajęty, tak że zacznie od nowa przy następnym myśleniu, `path_next`, czyli do którego węzła swojej drogi pójdzie teraz, `strafes`, czyli jak daleko idzie do przodu i w bok, dwie wartości float, i `jumps`, 1, aby skoczył. Tylko do odczytu: `moves` i `looks`, czyli czy idzie w linii prostej i czy gdzieś patrzy, oraz `looks_to`, czyli gdzie. |
| Moby, stojaki na zbroję | `arrow_ticks` i `stinger_ticks`, czyli za ile wypadnie następna strzała lub żądło. `body_yaw` i `head_yaw`, czyli w którą stronę zwrócone są ciało i głowa. `uses_portals`, 0, aby nie wchodził do portali. `riptiding`, czyli czy wiruje jak ktoś używający torpedy, także u gracza. `forwards`, `sideways` i `upwards`, czyli jak steruje, i `speed`, czyli jak szybko się tam porusza. `travels`, 0, aby sterował, ale sam się nie poruszał, dla wtyczki, która porusza nim przez `travel`. `hurt_ticks`, czyli jak długo jeszcze wygląda na zranionego. `steps_heard`, 0, aby wyciszyć kroki. Tylko do zmiany: `step_sound`, czyli dźwięk kroków. Tylko do odczytu: `steps`, czyli ile zrobił cichych. `fire_immune` i `fall_immune`, czyli czy ogień i upadki nic mu nie robią. `jumps_itself`, 0, aby nie odrywał się od ziemi, gdy miałby skoczyć, dla wtyczki, która każe mu skakać przez `jump`, a do tego, tylko do odczytu, `jumps_tried`, czyli ile razy by skoczył. `eyes_in_water` i `dismounts_underwater`, czyli czy jego oczy liczą się jako będące pod wodą i czy jeźdźcy muszą tam zsiąść: 1, 0 lub -1 dla zwykłego zachowania. Tylko do zmiany: `shown_as`, czyli typ, za jaki biorą go gracze, którzy zobaczą go od tej chwili, lub pusty tekst dla jego własnego. Byt utworzony z `CalciteShownAs` w danych ma go od początku. Tylko do odczytu: `swims_from`, czyli jak głęboki musi być płyn, aby pływał, zamiast chodzić, wartość double, a u mobów `head_turn`, czyli jak daleko głowa obraca się względem ciała, w stopniach. |
| Moby | `aware`, 0, aby sam nic nie robił, choć nadal spada i jest popychany. `turns_body`, `moves_itself` i `looks_itself`, 0, aby obrót ciała, ruch i kierunek patrzenia zostawić wtyczce, która wykonuje je przez `run`. `aggressive`, czyli czy wygląda na gotowego do ataku. `idle_ticks`, czyli jak długo nie ma w pobliżu gracza, po czym może zniknąć. `burns_in_day`, czyli czy pali go światło dzienne. `raid_ticks_outside`, czyli jak długo jest z dala od swojego najazdu. Tylko do odczytu: `stays_in_peaceful` i `sunlight`, czyli jak prawdopodobne jest, że słońce podpali go w danym ticku, gdyby należał do tych, które płoną. `eye_light`, także tylko do odczytu, czyli jak jasno jest przy jego oczach, od 0 do 1, a u kilku typów zawsze 1. `floats`, `opens_doors` i `passes_doors`, czyli czy jego drogi prowadzą przez wodę, zamknięte drzwi i otwarte drzwi. `path_reach`, czyli jak daleko co najmniej szuka się dla niego dróg, w blokach, gdy to więcej niż jego zasięg podążania. `goes_in_peaceful`, czyli czy opuszcza świat w trybie pokojowym, -1 tak jak jego typ. Tylko do zmiany: `ambient_sound`, `hurt_sound` i `death_sound`, czyli ID dźwięków zamiast jego własnych lub pusty tekst, aby żadnego nie było. `synced`, czyli lista wartości w postaci z `get_synced`, tych właściwych jego rodzajowi od 8 w górę oprócz zdrowia, ale nie takich, które wskazują coś innego, np. wariant lub przedmiot. |
| Konie i podobne | `rearing`. `most_temper`, czyli jak wysoko rośnie jego temperament, 100 lub 30 dla lamy. |
| Lamy | `caravan_head` i `caravan_tail`, czyli za kim idzie i kto idzie za nią. |
| Świnie, magmołazy | `boost_ticks`, czyli jak długo trwa przyspieszenie, i `boosted_ticks`, czyli ile z niego minęło. Magmołaz ma też `shivering`. |
| Wilki | `interested`, czyli czy przechyla głowę. Tylko do odczytu: `wet`. |
| Lisy | `interested`, `pouncing`, `faceplanted` i `defending`. |
| Koty | `lying` i `head_up`. |
| Wielbłądy, wielbłądy posuchów | `sitting`, 1, aby usiadł, i 0, aby wstał, od razu. |
| Wilki, koty, papugi, łodziki | `tame`, niezależnie od właściciela. Bez właściciela nie jest zapisywane. |
| Pandy | `sitting`, `on_back`, `rolling` i `sneezing`. `unhappy`, `sneeze` i `eating` w tickach. Tylko do odczytu: `thunder`, czyli czy boi się burzy. |
| Osadnicy, wędrowni handlarze | `unhappy`, czyli przez ile ticków kręci głową. |
| Otuszki | `dancing` i `can_duplicate`. `keeps_dancing`, 1, aby tańczyła dalej bez szafy grającej. `jukebox`, czyli miejsce tej, do której tańczy, tablica trzech wartości int. |
| Moby, które można strzyc | Tylko do odczytu: `shearable`, czyli czy jest teraz co ostrzyc. |
| Szlamy, kostki magmy, kostki siarki | `wanders`, 0, aby pozostawał na miejscu, dopóki nikogo nie ściga. |
| Wędrowni handlarze | `drinks_potions` i `drinks_milk`, 0, aby ich nie pił. |
| Pancerniki | `pose`: 0 bezczynny, 1 zwija się, 2 przestraszony, 3 rozwija się. |
| Węszyciele | `pose`: 0 bezczynny, 1 zadowolony, 2 czuje zapach, 3 węszy, 4 szuka, 5 kopie, 6 wstaje. |
| Miedziane golemy | `pose`: 0 bezczynny, 1 bierze przedmiot, 2 nie znajduje żadnego, 3 zostawia przedmiot, 4 nie zostawia żadnego. |
| Aksolotle | `playing_dead`. |
| Nietoperze | `flies_to`, tablica trzech wartości int. |
| Pszczoły | `rolling` i `sting_ticks`, czyli ile minęło od użądlenia. `keeps_rolling`, 1 lub 0, aby wirowała lub nie, -1, aby zostawić to pszczole. |
| Kostki siarki | Tylko do odczytu: `can_explode`, czyli czy trzyma coś, co wybucha i nie jest jeszcze podpalone. |
| Fantomy | Tylko do odczytu: `came_for`, czyli UUID gracza, po którego sam przyleciał. |
| Dorsze, łososie, ryby tropikalne | Tylko do odczytu: `school_size` i `school_most`, czyli ile jest w ławicy i ile może być, oraz `school_leader`, czyli za kim płynie. |
| Wielbłądy | `dashing`. |
| Delfiny | `treasure`, tablica trzech wartości int. |
| Żaby | `tongue_target`, czyli kogo chce złapać językiem. |
| Papugi | Tylko do odczytu: `ride_ticks`, czyli jak długo nie siedzi na ramieniu. |
| Niedźwiedzie polarne | `standing`. |
| Żółwie | `laying`. Tylko do odczytu: `going_home`. |
| Skrzypiące | `active`. |
| Creepery | `swell`, czyli jak blisko jest wybuchu: 0 wcale, 30 wybucha. `igniter`, czyli UUID tego, kto go podpalił, w postaci, w jakiej jest zapisywane. |
| Endermany | `screaming` i `stared_at`. |
| Ghasty, dręczyciele | `charging`. |
| Strażnicy | `moving` i `beam_target`, czyli na kogo skierowany jest promień. `beam_ticks`, czyli jak blisko promień jest zranienia, od -10 do 80 lub 60 dla prastrażnika. |
| Pigliny | `charging_crossbow` i `dancing`. `barter_items` i `loved_items`, czyli listy ID przedmiotów, za które się wymienia i których pożąda oprócz tych z gry, zapisywane razem z nim. Tylko do zmiany: `dance_ticks`, czyli jak długo tańczy od teraz. |
| Zombie | `drowning`, czyli czy trzęsie się, zamieniając się w utopca. |
| Uczestnicy najazdu | `celebrating`. |
| Przywoływacze, iluzjoniści | `spell`: 0 żaden, 1 dręczyciele, 2 szczęki, 3 wololo, 4 znikanie, 5 ślepota. Przywoływacz ma też `wololo`, czyli owcę, którą chce zmienić na czerwoną. |
| Czarownice | `drinking` i `using_ticks`, czyli za ile mikstura będzie pusta. |
| Withery | `head_0`, `head_1` i `head_2`, czyli na kogo poluje każda głowa, najpierw środkowa. `boss_bar`, czyli złożony tag z jego paskiem bossa, taki jak w `raids` świata, także z `add` i `remove`. Tylko do odczytu: `head_turns`, czyli w którą stronę zwrócone są dwie boczne głowy, a potem jak bardzo w dół, cztery wartości float. |
| Smoki Endu | `podium`, czyli blok, wokół którego krąży i na którym ląduje, tablica trzech wartości int, 0, 0, 0, jeśli nie zmieniła go wtyczka. Tylko do odczytu: `parts`, czyli lista z `id`, `uuid`, `pos`, `width` i `height` każdej części ciała, i `gone`. |
| Stojaki na zbroję | `moves`, 0, aby pozostał na miejscu. `ticks_itself`, 0, aby nic się z nim nie działo. |
| Przedmioty | `mob_pickup`, 0, aby moby go nie podnosiły. |
| Spadające bloki | `expires`, 0, aby spadał tak długo, jak trzeba. |
| Wyświetlacze bloków, przedmiotów i tekstu | `start_interpolation`, czyli liczba ticków do rozpoczęcia ruchu, nigdy nie zapisywana. Tylko do odczytu: zmień ją przez `start_interpolation` w danych bytu. |
| Wagoniki | `damage`, czyli jak blisko jest rozpadnięcia się. `max_speed` w blokach na tick. `slows_empty`, czyli czy zwalnia, gdy nikt w nim nie siedzi. `in_air` i `derailed`, trzy wartości double, przez które jego prędkość jest mnożona w każdym ticku w powietrzu i poza torami. |
| Łodzie | Tylko do odczytu: `status`: 0 na wodzie, 1 pod wodą, 2 pod płynącą wodą, 3 na lądzie, 4 w powietrzu. |
| Haczyki wędki | `hooked`, czyli kogo złapał. `wait_ticks`, czyli za ile przypłynie ryba, i `bite_ticks`, za ile weźmie. `least_wait`, `most_wait`, `least_bite` i `most_bite`, czyli z czego są losowane. `least_angle` i `most_angle`, czyli skąd przypływa ryba. `lures`, `sky` i `rain`, 0, aby pominąć wpływ przynęty, zasłoniętego nieba i deszczu na czas czekania. Tylko do odczytu: `hook_state`, 0 leci, 1 zahaczony, 2 unosi się na wodzie, a także `bites` i `open_water` oraz `angler`, czyli UUID tego, kto go zarzucił. `most_distance`, czyli ile bloków od tego, kto go zarzucił, może się znajdować, zwykle 32. |
| Fajerwerki | `attached`, czyli kogo ciągnie. |
| Pioruny | `visual_only`, `flashes`, czyli ile błysków pozostało, `bolt_ticks`, czyli jak długo trwa ten, i `cause`, czyli gracz, który go przywołał. |
| Oka Endera | `eye_ticks`, czyli jak długo leci. `drops_item`, czyli czy spada jako przedmiot. `target_at`, trzy wartości double, czyli dokąd leci. |
| Trójzęby | `loyalty` i `glint`. |

## Polecenia dla mobów {#mob-orders}

Wtyczka może powiedzieć mobowi, co ma zrobić, bez zastępowania jego sztucznej inteligencji. Funkcje `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` i `mob_attack` działają w zdarzeniach, zadaniach i poleceniach serwera dla dowolnego moba w regionie. Wymagają uprawnienia `providers` i hosta w wersji co najmniej 1.45. Ta wtyczka wysyła żelazne golemy za graczem, który zaatakował innego gracza:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. Jego własne cele lub Brain działają dalej i mogą potem zmienić ścieżkę albo cel ataku, więc wydaj polecenie ponownie, jeśli mob ma się go trzymać. Liczy się ostatnie polecenie każdego rodzaju. Jeśli [dostawca `"mob_ai"`](providers.md#mob-ai) zastępuje lub opakowuje dany typ, polecenia z jego `act` mają pierwszeństwo przed poleceniem tego samego rodzaju wydanym tutaj.

Polecenie przepada, jeśli mob w swojej następnej turze nie podejmuje decyzji, np. z `NoAI`, lub jeśli jego chunk nie aktualizuje bytów. Czeka, dopóki działa `/tick freeze`. Byt, który nie jest mobem, zwraca `unsupported`, podobnie jak smok Endu i manekin. Mob w innym regionie zwraca `out_of_region`. To, jakie cele mob przyjmuje i co może trafić `mob_attack`, opisuje sekcja [Sztuczna inteligencja mobów](providers.md#mob-ai).

## Wyposażenie mobów {#mob-equipment}

`WornEquipment.read` odczytuje wyposażenie żywej istoty innej niż gracz, także stojaka na zbroję lub manekina. W instancji live użyj `live`. Przedmioty są niezależnymi kopiami. `ItemEquipment.read` uwzględnia zmiany stosu. Dla nowego przedmiotu użyj `ItemEquipment.defaults(ctx, id)`. Przy braku preferencji `preferred_slot()` wybiera główną rękę. Przykład zlicza pasujące modyfikatory, także ukryte. Liczba ta nie określa wartości pancerza. Lista pokazuje też modyfikatory, które nie zadziałają: późniejszy z tym samym atrybutem i ID zastępuje wcześniejszy, a zepsuty przedmiot nie stosuje żadnego.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Użyj `ModifierEdits`, aby zmienić kilka modyfikatorów w niezależnej kopii przedmiotu typu `ItemEdit`. Przykład usuwa poprzednią premię do pancerza, jeśli istnieje, i dodaje jeden punkt pancerza w slocie na buty. Operacja kończy się błędem, jeśli dla `armor` istnieje już `trail:boots`. Aby zmienić ekwipunek, zapisz przedmiot z powrotem w osobnym kroku.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

Każdy wpis identyfikuje para złożona z atrybutu i ID modyfikatora. Nazwy bez przestrzeni nazw oraz nazwy zaczynające się od `:` używają `minecraft`. Różne atrybuty mogą mieć ten sam identyfikator. `insert` dopisuje nowe wpisy na końcu w podanej kolejności. `update` wymaga istniejącej pary i zmienia wartość, działanie oraz slot, zachowując sposób wyświetlania i pozycję na liście. `ItemEdit.modifier` nadal pozwala dodać lub zaktualizować jeden wpis.

`remove` przyjmuje pary. `remove_slots` usuwa w całości każdy wpis, który dotyczy przynajmniej jednego z wybranych slotów. `any` obejmuje wszystkie sloty, `hand` obie ręce, a `armor` uwzględnia tułów i pomija siodło. Kolejność pozostałych wpisów zostaje zachowana. Zmiany pojedynczych wpisów są odrzucane, jeśli pary się powtarzają, aktualizacja dotyczy wpisu usuwanego przez wybór slotu lub w oczekującym wpisie albo jego ustawieniach wyświetlania jest nieznane pole. Użyj samego `replace`, aby podać uporządkowaną listę, usunąć duplikaty lub wyczyścić wszystkie modyfikatory za pomocą `some([])`. Dostępne są tryby wyświetlania `Default`, `Hidden` i `Override(Tag)` z własnym tekstem i opcjonalnym stylem.

`apply` najpierw sprawdza cały przedmiot po zmianach. W razie błędu poprzednie zmiany pozostają nienaruszone. Zwraca true tylko wtedy, gdy zmienia się wynikowa lista. Pusta zmiana, usuwanie bez dopasowań lub równoważna lista zwracają false i zachowują odziedziczone wartości oraz oczekujące zmiany.

`MobEquipment.read(ctx, mob)` tworzy migawkę zapisanego wyposażenia moba i podstawowych szans na jego upuszczenie. Użyj `RegionCtx` lub `ServerCtx` z uprawnieniem `whole_world`. Dane bytu muszą zmieścić się w 1 MiB. To losowanie nie dotyczy graczy, stojaków na zbroję ani manekinów. `occupied()` wylicza zajęte miejsca w kolejności używanej przez grę, najpierw obie ręce, potem zbroję od stóp do głowy, pancerz tułowia i siodło. `item(ctx, slot)` zwraca niezależną kopię przedmiotu lub `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

Przy podstawowej szansie `0` gra pomija zwykłe losowanie wyposażenia. Dla wartości do `1` włącznie zabicie musi zostać przypisane graczowi, a przedmiot może ulec uszkodzeniu. Powyżej `1` udział gracza nie jest wymagany, a przedmiot zachowuje dotychczasowe uszkodzenia. Zaklęcia, klątwa znikania i własne reguły łupów moba nadal mogą wpływać na wynik. Ta szansa decyduje też o tym, czy mob upuści dotychczasowy przedmiot, gdy podniesie lepszy. Przy `0` stary przedmiot ulega zniszczeniu.

Używaj skończonych wartości nieujemnych. `set_drop_chance(slot)` przywraca wartość domyślną `0.085`. Dla każdego miejsca liczy się ostatnia zmiana. `apply(ctx)` dodaje do kolejki jedną operację scalania z uprawnieniem `world_write`, obejmującą tylko zmienione szanse. Odczytaj wynik w późniejszym wywołaniu zwrotnym. Instancja na żywo używa `MobEquipment.live(ctx, mob)` i `apply_live(ctx)` do natychmiastowego wprowadzenia zmian.

Oba wywołania ponownie odczytują dane moba. Jeśli w którymkolwiek edytowanym miejscu zmienił się przedmiot, liczba sztuk lub komponenty, cała operacja kończy się błędem `STATUS_CONFLICT`. W regionie wyposażenie może się jeszcze zmienić między sprawdzeniem a wykonaniem operacji scalania z kolejki.

`EquipmentEdit.live(ctx, entity)` zapisuje świat, UUID, typ i zachowane wyposażenie żywej istoty innej niż gracz. W tym przykładzie strażnik dostaje hełm i miecz w jednej operacji.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Użyj `set`, aby edytować dowolne z ośmiu miejsc. Przekaż `none`, aby je opróżnić. `replace_armor` przyjmuje `ArmorContents` i zastępuje zawartość czterech miejsc od stóp do głowy. `clear_armor()` opróżnia te cztery miejsca, a `clear()` wszystkie osiem.

`apply` (`live_equipment_apply`) sprawdza, czy świat, UUID i typ nadal się zgadzają. Porównuje zapisane przedmioty tylko w edytowanych miejscach. Konflikt lub nieobsługiwany stos powoduje błąd. Metoda od razu wprowadza wszystkie zmiany albo pozostawia całe wyposażenie bez zmian. Zwraca `true`, jeśli coś się zmieniło, i `false`, jeśli wszystko już się zgadzało.

Domyślna wartość `quiet` to `false`. Przekazanie `true` wycisza tylko dźwięki zakładania wyposażenia, które wywołałaby ta operacja. O tym, co pasuje do danego miejsca, decydują zwykłe reguły poleceń. Mob może nie używać przedmiotu. Szansa na jego upuszczenie pozostaje bez zmian.

## Stojaki na zbroję {#armor-stands}

`ArmorStand.read(ctx, stand)` zwraca obroty sześciu części ciała, w tym niezerowe wartości domyślne dla rąk i nóg, oraz flagi `small`, `arms`, `base_plate`, `visible` i `marker`. Użyj `RegionCtx` lub `ServerCtx` z uprawnieniem `whole_world`. Zmiany wymagają `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Podaj skończone wartości kątów w stopniach. Dla każdej wskazanej części ciała ustawiane są wszystkie trzy kąty. Pominięte osie przyjmują wartość zero. Pozostałe części ciała i wyposażenie nie zmieniają się. Aby utworzyć nowy stojak, użyj `edit.spawn(ctx, world, at)`. Odczytaj go lub edytuj w kolejnym wywołaniu. Pełne obroty są pomijane, więc 405 zostanie odczytane jako 45.

`state.locked(slot, lock)` sprawdza konkretną blokadę miejsca na przedmiot w dłoni lub na element zbroi. `Disabled` pomija to miejsce przy wyborze miejsca na przedmiot. `Add` uniemożliwia zajęcie pustego miejsca, a `RemoveOrReplace` chroni zajęte miejsce. Ukryte ręce i tryb znacznika również wpływają na interakcję gracza ze stojakiem. Polecenia nadal mogą zmieniać wyposażenie. Dozowniki sprawdzają tylko `Disabled`, a ta blokada nie zatrzymuje przedmiotu w głównej ręce: użyj do tego `RemoveOrReplace`. Przekaż `false` do `set_lock`, aby usunąć blokadę. Zmień wszystkie blokady w jednej edycji, ponieważ są zapisane w jednej liczbie. Druga edycja w tym samym wywołaniu wychodzi od starych blokad i cofa zmiany blokad z pierwszej.

## Własne typy bytów {#custom-entity-types}

Gdy wtyczka [zarejestruje](registries.md) własny typ bytu, możesz przywoływać byty tego typu funkcją `entity_spawn`. Możesz też użyć polecenia `/summon`, jeśli typ ma ustawioną flagę `summonable`. Taki byt ma położenie, orientację, tagi i wszystkie pozostałe właściwości wspólne dla bytów. Jego rozmiar zależy od typu i może wynosić nawet 0 × 0. Byt pozostaje w miejscu, chyba że jego typ ma [funkcję zwrotną `physics`](registries.md#callbacks), która porusza nim w każdym ticku. Przy zapisie zachowuje wszystkie klucze, których serwer nie odczytuje, w tym klucze wtyczki.

Klient, który zna własny typ bytu dzięki [mapowaniu rejestrów](raw-packets.md#registry-remapping), otrzymuje ten typ. Pozostali klienci widzą standardowy typ wskazany przez `template`, który serwer wysyła w pakiecie `add_entity`. Jeśli nie podano szablonu, ci klienci nie widzą bytu. Bez uprawnienia `modded_clients` wartości `width`, `height` i `eye_height` muszą być takie same jak w szablonie, inaczej rejestracja zwróci `bad_argument`. Własne pole `data` na pozycji objętej szablonem musi korzystać z tego samego serializatora co pole szablonu o tym indeksie. Serwer nie wysyła pól spoza szablonu klientom bez modyfikacji. W zapisie pozostaje identyfikator własnego typu.

### Moby {#mobs}

Typ, którego definicja ma klucz `mob`, jest mobem: jednym ze standardowych, ale z własnym typem, własnymi wartościami i własnymi łupami. Chodzi, walczy, rozmnaża się, otrzymuje efekty, nosi zbroję i jest zapisywany tak jak mob, na którym się opiera.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` tworzy takiego moba, podobnie jak `entity_spawn`. Klucz `mob` jest dostępny od wersji 1.48 API. Starszy serwer nadal wczyta wtyczkę, ale pominie `mob` i utworzy zwykły byt. Jeśli wtyczka nie może tak działać, sprawdź podczas wczytywania, czy `ctx.abi_version()` wynosi co najmniej `0x10030`, czyli 1.48.

| Klucz w `mob` | Znaczenie |
| --- | --- |
| `base` | Mob, na którym się opiera: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` lub od API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` albo `minecraft:iron_golem`. Od API 1.55 także `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` i `minecraft:guardian`. |
| `attributes` | Wartości bazowe atrybutów (domyślnie takie jak u moba bazowego). Mob zaczyna z pełnym zdrowiem. `minecraft:scale` nadaje mu inny rozmiar, który widzą też klienci bez modyfikacji. Serwer odrzuca atrybut, którego nie ma mob bazowy ani nie daje cel z `goals`, oraz wartość spoza zakresu. |
| `experience` | Doświadczenie za zabicie go przez gracza, najwyżej 1 000 000 (domyślnie takie jak u moba bazowego). |
| `name` | Jego nazwa, gdy klient nie ma tłumaczenia dla tego typu. |
| `goals` | Co robi: `'base'` (domyślnie), `'none'` lub [lista celów](#goals-of-its-own). |
| `sounds` | Jak brzmi: `ambient`, `hurt`, `death` i `step`, każdy to ID dźwięku lub `'none'` (domyślnie takie jak u moba bazowego), oraz `ambient_interval`, ile ticków co najmniej milczy po dźwięku otoczenia. ID spoza `minecraft:` słyszą gracze, których paczka zasobów je zawiera. Od API 1.51. |
| `spawns` | Gdzie [pojawia się sam](#spawning-by-itself) (domyślnie nigdzie). Od API 1.53. |

Oprócz `mob` taki typ może mieć `callbacks` (tylko `interact`), `category`, `summonable`, te same wartości `width`, `height` i `eye_height` co mob bazowy oraz [`template` i `data`](#what-its-shown-as). Rejestracja z innym kluczem, także wewnątrz `mob`, zwraca `bad_argument`.

- **Za co jest uważany:** za moba bazowego. Żelazny golem atakuje moba opartego na zombie, a osadnik zabity przez takiego moba może zmienić się w osadnika zombie. Należy do każdego tagu typów bytów, do którego należy mob bazowy, a paczka danych może dodać go do kolejnych.
- **Selektory i predykaty** kierują się jego własnym typem: `@e[type=zombie]` nie znajduje moba opartego na zombie.
- **Cele, ścieżki i AI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) oraz rejestracje dostawców `"mob_ai"`, `"pathfinding"` i `"combat"` przyjmują jego ID, a rejestracje `"physics"` nie. Typ musi być już zarejestrowany, więc jego część umieść we wtyczce przed nimi. Zmiany dotyczące moba bazowego nie zmieniają jego.
- **Gdy użyje go gracz,** robi to samo co mob bazowy, chyba że interakcję obsłuży jego [funkcja zwrotna `interact`](registries.md#callbacks). Jedno kliknięcie może wywołać ją dla głównej ręki, a potem dla drugiej, więc sprawdzaj `hand`.
- **Łupy** pochodzą z tabeli łupów `<namespace>:entities/<path>`, jeśli ma ją paczka danych wtyczki lub świata, a w przeciwnym razie z tabeli moba bazowego.
- **Pozostaje tym, czym jest.** Woda, sypki śnieg i pioruny nie zmieniają go w innego moba, nie wzywa posiłków i nie pojawia się na grzbiecie innego moba. Rozmnaża się tylko z mobami własnego typu.
- **Limity mobów** liczą go w jego `category` (domyślnie takiej jak u moba bazowego). Sam pojawia się tylko tam, gdzie wskazuje [`spawns`](#spawning-by-itself).
- **Klienci** widzą jego [`template`](#what-its-shown-as) (domyślnie moba bazowego), chyba że znają ten typ dzięki mapowaniu rejestrów.

Wywołania i rejestracje przyjmujące jego ID oraz funkcja zwrotna `interact` są dostępne od API 1.49.

Atrybuty są zapisywane z każdym mobem, więc zmieniona definicja dotyczy tylko mobów utworzonych później.

### Własne cele {#goals-of-its-own}

`goals` może wymieniać cele z gry vanilla. Mob ma wtedy tylko je i żadnego z celów moba bazowego:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Każdy ma `priority` od 0 do 1000 (najniższy idzie pierwszy) oraz te klucze:

| Cel | Klucze i wartości domyślne |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Brak. Bez `FloatGoal` mob tonie. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, jak często idzie w dowolne miejsce zamiast na ląd |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Daje mobowi `minecraft:attack_damage`, 2, gdy mob bazowy go nie ma. Nie na creeperze, którego ciosy nic nie robią. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, prędkość w odległości do 7 bloków |
| `TemptGoal` | `items`, tag z tym, za czym moby z vanilla chodzą lub co jedzą, np. `#minecraft:wolf_food` (domyślnie jedzenie moba bazowego, jeśli jest zwierzęciem); `speed` 1.2. Daje mobowi `minecraft:tempt_range`, 10, gdy mob bazowy go nie ma. |
| `BreedGoal` | `speed` 1. Tylko na krowie, świni, owcy, kurczaku lub wilku. |
| `FollowParentGoal` | `speed` 1.1. Tylko na krowie, świni, owcy, kurczaku lub wilku. |
| `HurtByTargetGoal` | `alert` false, czy dołączają inne moby tego rodzaju |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` to `minecraft:player` lub jeden z mobów z vanilla i nigdy nie obejmuje własnego typu moba. Prędkości mnożą jego szybkość ruchu, najwyżej przez 3. Cele działają bez wywoływania wtyczki, a `goal_add`, `goal_remove` i `goal_move` działają obok nich, z nazwami podanymi tutaj. `goals` jest dostępne od API 1.50.

Ograniczenia: `distance` wynosi od 1 do 64, `interval` od 0 do 1200 ticków, a `chance` od 0 do 1. Typ może mieć najwyżej 32 cele. Typ, który przekracza któreś z nich, nie zostanie zarejestrowany: `bad_argument`.

Mob oparty na dręczycielu, fantomie, ghaście, kałamarnicy lub świecącej kałamarnicy porusza się tylko dzięki celom moba bazowego, więc jego `goals` to `'base'` albo `'none'`. Mob oparty na delfinie lub strażniku nie może mieć `FloatGoal`, `WaterAvoidingRandomStrollGoal` ani `PanicGoal`, które są dla mobów chodzących.

### Jak widzą go klienci {#what-its-shown-as}

Klient, który nie zna typu, widzi jego `template`: moba bazowego albo innego moba z vanilla, którego podasz.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

Dla serwera to nadal mob bazowy i ma jego rozmiar, więc wybierz moba podobnej wielkości. Klient widzi nazwę, zdrowie, efekty, ogień, ekwipunek i śmierć, a także to, że mob jest młody, jeśli oba mogą takie być. Nie widzi tego, co ma tylko mob bazowy, na przykład obroży wilka lub promienia strażnika. Smok Endu nie może być `template`, podobnie jak nic, co nie jest mobem.

`data` daje mobowi własne wartości, które serwer wysyła tylko klientom znającym typ. Zapisuje się je jak w [przykładzie zwykłego typu](registries.md#callbacks), ale ich `index` jest liczony dalej od ostatniego w mobie bazowym:

| Mob bazowy | Pierwszy `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

Mob zapisuje je według nazw w `calcite:data` w swoich danych NBT. `entity_nbt_merge` z `{"calcite:data":{"brutes:mood":2}}` zmienia jedną z nich. Jeśli wartości brakuje lub nie pasuje do kodeka, obowiązuje domyślna. Kodeki, które potrzebują rejestrów serwera, takie jak `item` i `text`, są odrzucane.

`data` i `template` inny niż mob bazowy są dostępne od API 1.55.

### Samoistne pojawianie się {#spawning-by-itself}

`spawns` wymienia biomy, w których mob pojawia się sam, tak jak moby z vanilli:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Klucz | Znaczenie |
| --- | --- |
| `biomes` | Biom, tag biomów z `#` na początku albo ich lista. To, czego nie ma w świecie, jest pomijane. |
| `weight` | Jak często jest tam wybierany spośród mobów swojej `category`, od 1 do 10 000. Świnia z vanilli ma na równinach 10. |
| `min`, `max` | Ile pojawia się w grupie, od 1 do 64 (domyślnie 1, a dla `max` tyle co `min`). Poza nowymi chunkami grupa kończy się na największej liczbie moba bazowego, zwykle 4. |

- **Światło, podłoże i miejsce** są takie jak u moba bazowego: oparty na zombie potrzebuje ciemności, a oparty na krowie trawy i światła. Jego `scale` nie jest brana pod uwagę.
- **Jego `category`** decyduje, jak często następuje próba. `monster` może pojawić się w każdym ticku, a `creature` w nowych chunkach i potem co 400 ticków. Nic z `misc`, kategorii żelaznego golema, nie pojawia się samo, więc typ oparty na nim potrzebuje innej `category`. Jeśli jest inna niż u moba bazowego, decyduje też o tym, czy zostaje: `creature` zostaje, a każdy inny znika, gdy w pobliżu nie ma gracza.
- **Struktury** z własnymi mobami, na przykład forteca w Netherze, dostają tylko te moby.

Typ może mieć najwyżej 32 wpisy. Typ z wartością spoza zakresu albo bez flagi `summonable` nie zostanie zarejestrowany: `bad_argument`. `spawns` jest dostępne od API 1.53.

### Jaja przywołujące i spawnery {#spawn-eggs-and-spawners}

Od Calcite 1.2 jaja przywołujące, spawnery i spawnery prób przyjmują ID typów twojej wtyczki z ustawioną flagą `summonable` tak samo jak ID typów z vanilli. Pozostałe typy się nie pojawiają.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **Mob** pojawia się tam, gdzie pojawiłby się mob bazowy: oparty na zombie potrzebuje przy spawnerze ciemności, a na trybie pokojowym jego jajo nic nie robi. Każdy inny typ potrzebuje tylko miejsca na swój rozmiar.
- **`MaxNearbyEntities`** liczy byty jego własnego typu, a nie typu bazowego.
- **Środkowy przycisk myszy** daje graczowi w trybie kreatywnym jajo moba bazowego z własnym ID moba.
- **Klienci vanilla** otrzymują moba bazowego albo `template`, a gdy nie ma żadnego z nich, `minecraft:marker`. Jajo ma wtedy ID typu w `custom_data` pod kluczem `"calcite:entity"`. Ten klucz należy do serwera, więc nie ustawiaj go.
- **Bez twojej wtyczki** spawner zachowuje typ i czeka, a jajo traci go i odtąd jest zwykłym jajem.

### Gdy wtyczka nie jest wczytana {#while-the-plugin-isnt-loaded}

Jeśli wtyczka z jakiegokolwiek powodu nie jest wczytana, zapisane byty jej typów pozostają w zapisie świata. Nie ma ich w samym świecie: gracze ich nie widzą, selektory ich nie znajdują, a limity mobów ich nie uwzględniają. Wracają razem z wtyczką, ze wszystkim, co miały.

- **Pasażerowie:** to, co jechało na takim bycie, wraca na nim. Jeśli sam byt jechał na czymś innym, wraca obok.
- **Zmienione typy:** każdy byt staje się tym, co wtyczka rejestruje wtedy pod jego identyfikatorem. Mob zachowuje zapisane zdrowie i atrybuty, a zwykły byt wszystkie swoje klucze. Byty o identyfikatorze, którego już nie rejestrujesz, pozostają w zapisie.

Zobacz też [opis funkcji API dla bytów](api/entity.md).
