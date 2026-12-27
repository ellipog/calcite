---
title: Calcite network
description: Progetto di una rete di server Calcite dietro una sola porta, dichiarata in network.toml.
---

# Calcite network

**Stato:** bozza di progetto, scritta in parte. Funzionano:

- il file `network.toml` ([sezione 3](#3-il-file)), con i profili decisi da chi lo scrive ([sezione 6](#6-profili)). Lo prova `src/test/network_file.calx`;
- il processo che avvia tutti i server e ne tiene la porta e la console ([sezione 4](#4-i-processi)). Lo prova `src/test/network_host.calx`;
- il cambio di server ([sezione 5](#5-il-cambio-di-server)) e il comando `/server`. Li prova `src/test/server_switch.calx`;
- il ritorno su `entry` di chi viene tolto da un altro server ([sezione 5](#chi-viene-tolto-da-un-server)). Lo provano `src/test/server_switch.calx` e, col programma vero, `src/rig/network_live.calx`;
- lo spegnimento dei server vuoti, che ripartono quando ci va qualcuno ([sezione 4](#server-che-dormono)). Lo provano `src/test/network_host.calx`, `src/test/server_switch.calx` e `src/rig/network_live.calx`.

Come si usa lo dice la [guida](guide/network.md), in inglese come le altre.

Mancano la sala d'attesa, le code, i modelli e le modifiche a rete accesa. I messaggi della rete sono solo in inglese.

## 1. Obiettivo

Un solo `./calcite` avvia più server Minecraft dietro una sola porta. I server si dichiarano in `network.toml`. I giocatori passano dall'uno all'altro senza disconnettersi.

Fuori dalla prima versione:

- **Windows**, che oggi non ha il gate.
- **Server su altre macchine** (fase 5).
- **Inventari condivisi.** Ogni server ha i suoi file dei giocatori.
- **Client di altre versioni tradotti da un plugin.** Il gate non conosce i loro pacchetti e non può spostarli.

Senza `network.toml` Calcite deve comportarsi esattamente come oggi.

## 2. Parole usate

| Parola | Significato |
| --- | --- |
| Supervisore | Il processo che avvia un server, lo controlla e lo riavvia dopo un crash. Esiste oggi: `src/server/supervisor.calx` |
| Gate | La parte che tiene la porta e le connessioni dei giocatori. Esiste oggi, per un server solo: `src/server/proxy.calx` |
| Rete | Il nuovo processo principale. Legge `network.toml`, tiene il gate e avvia i server |
| Membro | Un server della rete, con un id fisso e una cartella `servers/<id>/` |
| Profilo | Un insieme di impostazioni con un nome, scritto in `network.toml` da chi gestisce la rete. Più server possono usare lo stesso |
| Sala d'attesa | Dove sta un giocatore quando non c'è un server che possa accoglierlo |

## 3. Il file

Il minimo:

```toml
entry = "lobby"

[servers.lobby]
[servers.survival]
```

Un esempio completo di ciò che funziona oggi:

```toml
entry = "lobby"
port = 25565
online-mode = true
motd = "La nostra rete"
icon = "icona.png"

[menu]
icon = "compass"
button = "Cambia server"
title = "Dove vuoi andare?"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
view-distance = 6

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
profile = "hub"
max-players = 50

[servers.survival]
name = "Survival"
max-players = 100
difficulty = "hard"
rules = { keep_inventory = true }
level-seed = "42"
deep-sleep = true
deep-sleep-after-seconds = 300
```

Per le fasi dopo:

```toml
[servers.survival]
queue = true

[templates.arena]
from = "templates/arena"
max = 4

[waiting]
title = "Il server è pieno"
text = "Sei il numero {position} di {total}"
max = 500
```

### Chiavi della rete

| Chiave | Predefinito | Cosa fa |
| --- | --- | --- |
| `entry` | nessuno, va scritta | L'id del server che riceve chi entra |
| `port` | `25565` | La porta dei giocatori. `--port` vince |
| `ip` | tutti gli indirizzi | L'indirizzo su cui ascoltare |
| `online-mode` | `true` | Vale per tutti i server |
| `motd` | quello di `entry` | Il testo nella lista dei server. Vince su `[defaults]` e sul profilo di `entry` |
| `icon` | `server-icon.png` nella cartella di `entry` | L'immagine nella lista dei server: un PNG di 64×64 pixel, col percorso a partire da `network.toml` |

### Chiavi di `[menu]`

| Chiave | Predefinito | Cosa fa |
| --- | --- | --- |
| `button` | "Server", nella lingua del client | Il testo del pulsante in Esc |
| `title` | come sopra | Il titolo della finestra |
| `icon` | nessuna | L'[icona](#le-icone-del-menu) davanti ai due testi |

### Chiavi di `[defaults]`, di un profilo e di un server

| Chiave | Cosa fa |
| --- | --- |
| `idle` | `true` tiene fermo il mondo, come `/tick freeze`: niente mob, crescita, tempo o meteo. I giocatori si muovono, parlano e usano i comandi |
| `tick-rate` | Quanti tick al secondo, da 1 a 10000. Senza, 20 |
| `menu` | `false` toglie il server dal menu di Esc ([sezione 5](#il-menu-dei-server)). `/server` ci va lo stesso. Senza, `true` |
| `menu-icon` | L'[icona](#le-icone-del-menu) davanti al nome del server nel menu. `""` toglie quella del profilo |
| Qualsiasi voce di `server.properties` | Per esempio `view-distance`, `gamemode`, `difficulty`, `max-players`, `motd`, `level-type` o `rcon.port`, col nome che ha in quel file |
| Qualsiasi voce di `calcite.properties` | Come sopra, per esempio `heartbeat`. Nessuna ha lo stesso nome di una di `server.properties` |
| `deep-sleep` | Una di queste: `true` spegne il server quando è vuoto e lo riaccende quando ci va qualcuno ([sezione 4](#server-che-dormono)). Senza, `false` |
| `deep-sleep-after-seconds` | Dopo quanti secondi vuoto si spegne, da 1 in su. Senza, 60 |
| `rules` | Game rule, coi nomi di vanilla. Stanno a parte perché sono regole salvate nel mondo, non impostazioni del server |
| `settings`, `calcite` | Un altro modo di scrivere le voci dei due file, raccolte in una tabella per file. Vale lo stesso, ma ogni voce va scritta in un posto solo |

Un server ha in più:

| Chiave | Predefinito | Cosa fa |
| --- | --- | --- |
| `name` | l'id | Il nome che vedono i giocatori in `/server` |
| `profile` | nessuno | Il profilo da cui parte ([sezione 6](#6-profili)) |
| `queue` (da fare) | `false` | Se è pieno, mette in coda invece di rifiutare |

### Regole

1. **Ordine di precedenza:** `defaults`, poi il profilo, poi il server. Vince l'ultimo, voce per voce.
2. **Il file vince solo su ciò che dichiara.** Le voci dichiarate si scrivono nei file del server prima di avviarlo. Le altre non si toccano. Togliere una voce da `network.toml` lascia nel file del server l'ultimo valore scritto. Regole, `idle` e `tick-rate` si applicano a ogni avvio del server, non dopo un riavvio a caldo.
3. **Alcune voci sono della rete** e in un server sono un errore: `server-port`, `server-ip`, `online-mode`, `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players`, `record-inputs`. Per ora anche `auto-update=apply`.
4. **Gli id** hanno da 1 a 32 caratteri tra `a-z`, `0-9`, `_` e `-`. Diventano nomi di cartella, quindi non si accetta altro.
5. **Togliere un server dal file non cancella mai la sua cartella.**
6. **Il file si controlla tutto prima di toccare qualcosa.** Si dicono tutti gli errori insieme, ognuno con la voce che lo contiene. All'avvio la rete non parte, a rete accesa resta com'era. Un valore che il server leggerebbe in un altro modo è un errore: `difficulty = "brutal"` non diventa `easy` di nascosto.
7. **Le porte di RCON, query e management** devono essere diverse tra i server.
8. **L'EULA** si accetta una volta, nell'`eula.txt` accanto a `network.toml`.
9. **Un solo processo per rete:** `--world`, `--universe`, `--serverId`, `--pidFile`, `--initSettings` e `--jfrProfile` sono di un server solo e con `network.toml` sono un errore.

## 4. I processi

```text
giocatori ──► rete (gate comune)
                ├─ supervisore lobby ────► server lobby
                ├─ supervisore survival ─► server survival
                └─ supervisore arena1 ───► server arena1
```

**Scelta: un supervisore per ogni membro, senza gate proprio.** Oggi `Supervisor.run` e `Supervisor.watch` seguono un solo server e aspettano in punti diversi: dopo troppi crash, mentre il server dorme, durante un cambio di versione. Con un supervisore ciascuno, questi casi restano separati e il codice che gestisce i crash cambia poco.

**Alternativa scartata:** un solo supervisore che segue tutti. Risparmia un processo per server, circa 11 MB ciascuno secondo D2663, ma costringe a riscrivere proprio la parte che protegge dai crash.

Ogni supervisore nasce con `--networked FD`, un canale verso la rete. Se la rete finisce, in qualunque modo, il canale si chiude e ogni server salva e si ferma. Il server riceve il resto sulla riga di comando: `--member`, `--network`, `--network-names`, `--network-entry`, `--network-menu`, `--network-icon`, `--member-rules`, `--member-tick-rate`, `--member-idle`.

### La console

Ogni riga di un server comincia con il suo id: `[survival] ...`. Quello che si scrive va alla rete, finché non si sceglie un server.

| Comando | Cosa fa |
| --- | --- |
| `use survival` | Da qui in poi ciò che si scrive va a `survival` |
| `use network` | Si torna alla rete |
| `servers` | Elenca i server e come stanno |
| `start survival`, `stop survival` | Avvia o ferma un server solo. Chi è su un server che si ferma va su `entry`. Uno fermato così non riparte da solo, nemmeno con `deep-sleep` |
| `restart survival` | Riavvia un server a caldo, come il suo `restart`: chi ci gioca resta dov'è. Se è fermo, lo avvia |
| `restart` | Riavvia tutti i server accesi, non quelli che dormono, uno alla volta: mentre si riavvia, un server occupa memoria per due |
| `stop` | Ferma tutti |

`restart` non rilegge `network.toml`: per ora le modifiche al file valgono quando si riavvia tutta la rete.

### Server che dormono

`deep-sleep` è quello di un server da solo (`docs/hosting.md`): dopo `deep-sleep-after-seconds` senza nessuno il server salva e il suo processo finisce. Nella rete cambia chi lo riaccende. Non resta un supervisore per ogni server spento: il gate della rete è già acceso e fa da portiere per tutti.

1. **All'avvio** un server con `deep-sleep` resta spento finché non serve. `entry` parte sempre, perché la lista dei server mostra ciò che dice lei. Poi, se ha `deep-sleep`, si spegne anche lei, e il gate mostra l'ultima cosa che ha detto.
2. **Si spegne** con le condizioni di sempre: nessuno dentro o in arrivo e niente in corso, come la generazione del mondo. RCON, query, management server e pagine web dei plugin accesi lo tengono sveglio, e lo dice nel suo log.
3. **Si riaccende** quando qualcuno fa `/server survival`, quando qualcuno entra o viene rimandato su `entry`, e con `start survival`. Guardare la lista dei server non sveglia nessuno.
4. **Chi va su un server che dorme** legge che si sta avviando e intanto gioca dov'è. Se nel frattempo sceglie un altro server, va lì. Se dopo 60 secondi il server non è pronto, resta dov'è e legge che non si raggiunge.
5. **Se non riparte**, per esempio perché il mondo non si carica, resta fermo finché non si scrive `start survival`.
6. **La rete resta accesa** anche quando dormono tutti.

Il gate resta su un thread solo, come oggi. La misura di D1812 è circa lo 0,12% di un core per giocatore. Va rifatta con più server (sezione 9).

## 5. Il cambio di server

Riusa ciò che il gate fa dopo un crash (D1813): rimette il client in configurazione, lo tiene vivo e lo consegna a un server con un `Resume`.

1. Il giocatore scrive `/server survival` in `lobby`.
2. `lobby` manda al gate un record `MOVE` con l'id di destinazione.
3. Il gate chiede a `survival` se c'è posto: `admit`, con il profilo e l'indirizzo. Se `survival` dorme, prima lo sveglia.
4. `survival` controlla ban, whitelist e posti, poi risponde. Se accetta, tiene il posto per 30 secondi.
5. **Se rifiuta, il giocatore resta in `lobby`** e legge il motivo. Se il motivo è "pieno" e c'è `queue`, si va alla [sezione 7](#7-la-sala-dattesa).
6. Se accetta, il gate dice a `lobby` di lasciarlo andare: `release`. `lobby` chiude i suoi menu, lo toglie dal mondo, lo salva e manda `LET_GO`. Da lì il gate ignora tutto ciò che `lobby` dice di lui.
7. Il gate manda `start_configuration` e aspetta la conferma. Poi toglie i pacchetti di risorse di `lobby`, aspetta che il client risponda e lo offre a `survival`.
8. `survival` chiede ai plugin (`player_login`), lo configura e lo fa entrare con un normale messaggio di ingresso.

### Messaggi nuovi

| Da | A | Messaggio | Dove passa |
| --- | --- | --- | --- |
| Server | Gate | `MOVE`, id di destinazione | Record sulla connessione del giocatore |
| Server | Gate | `LET_GO`, col motivo se il server non vuole più il giocatore | Record sulla connessione del giocatore |
| Server | Gate | `WAIT`: login riuscito, ma il server è pieno (fase 2, da fare) | Record sulla connessione del giocatore |
| Gate | Server | `admit`, `release`, `refused`, e `waking` se il server scelto si sta avviando | Canale del supervisore |
| Gate | Server | `elsewhere`: il giocatore ha rifatto l'accesso, e questa sua connessione va chiusa | Canale del supervisore |
| Rete | `entry` | `crowd`: quanti giocatori ha la rete, quanti posti e alcuni nomi | Canale del supervisore |
| Server | Gate | `gate admitted`, `gate full`, `gate denied` | Canale del supervisore |
| Supervisore | Rete | `up`, `died`, `sleeping` quando il server va a dormire, `asleep` con lo stato per la lista quando dorme, e le righe `gate`, `pages` e `pid` del server | Canale tra i due processi |
| Rete | Supervisore | `tell`, una riga per il server, e `stop` | Canale tra i due processi |

Il `Resume` di chi cambia server ha il formato 2, e il server lo fa entrare come chi fa il login. Quello di chi rientra dopo un crash resta nel formato 1, che anche un server più vecchio sa leggere. Quello di chi viene tolto da un server ha il formato 3: in fondo ci sono l'id di quel server e il motivo.

### Il menu dei server

Nel menu di Esc c'è un pulsante "Server", nella lingua del client. Apre una finestra con un pulsante per ogni server, tranne quello in cui si è già. Ognuno esegue `/server ID`. Lo stesso menu si apre col tasto delle azioni rapide. Non serve installare niente.

- È un dialogo di vanilla, `calcite:servers`, che ogni server aggiunge in fondo al registro dei dialoghi e nei tag `pause_screen_additions` e `quick_actions`. A ogni cambio il client rifà la configurazione, quindi riceve il menu del server nuovo.
- **Con altri dialoghi nel menu di Esc**, da un datapack o dai link del server, il client mostra un solo pulsante che li elenca tutti.
- **Un datapack** può mettere un suo dialogo `calcite:servers`, e si vede quello.
- `menu = false` toglie un server. Se non ne resta nessuno, il pulsante non c'è.

#### Le icone del menu

Un'icona è un pezzo di testo: il componente `object` di vanilla, che il client disegna con le sue immagini. Le forme sono tre.

| Si scrive | Atlante | Controllo all'avvio |
| --- | --- | --- |
| `iron_sword` | `minecraft:items`, `item/iron_sword` | L'oggetto esiste e ha un'immagine piatta |
| `block/…`, `item/…` | `minecraft:blocks`, `minecraft:items` | Nessuno: le immagini le ha solo il client |
| `player:NOME` | la testa di quel giocatore | Il nome può essere di un giocatore |

Pochi oggetti hanno un'immagine con un altro nome, per esempio `compass` usa `item/compass_16`. Quell'elenco e quello dei blocchi con un'immagine piatta sono in `src/server/server_menu.calx`, presi dal client 26.4.1. A ogni nuova versione di Minecraft vanno riguardati: un blocco nuovo che manca viene rifiutato, ma si può scrivere `item/NOME`.

### Quanti giocatori ci sono

La lista dei server mostra i giocatori di tutta la rete e la somma dei `max-players` di tutti i server, anche di quelli spenti o che dormono. Li conta il gate, che ha tutte le connessioni, e li dice a `entry` quando cambiano, al massimo una volta al secondo. Se `entry` dorme, li mette lui nell'ultima risposta che lei ha dato. `hide-online-players` di `entry` nasconde i nomi. `/list` resta di un server solo.

### Lo stesso account due volte

Un secondo accesso riuscito chiude il primo, ovunque sia nella rete, col messaggio di vanilla. Lo chiude il server che ha il giocatore, così lo salva. Se quel server non risponde a tre richieste, o se in quel momento nessun server ha il giocatore, lo chiude il gate. Vale solo dopo il login: chi non supera il controllo di Mojang non può buttare fuori nessuno. Con `online-mode = false` quel controllo non c'è.

### Chi viene tolto da un server

`entry` fa da riserva. Chi viene tolto da un altro server, per qualsiasi motivo, ci torna e legge in chat da dove arriva e perché: kick, ban, server fermato, troppi pacchetti, crash.

1. Il server non manda il pacchetto di disconnessione. Manda `LET_GO` con il motivo, e il gate fa il resto come in un cambio.
2. Dopo un crash decide il gate: se `entry` è accesa ci manda subito i giocatori, senza aspettare che il server riparta. Se è spenta, li accoglie il primo dei due che torna.
3. `entry` li prende anche se è piena. Ban e whitelist di `entry` valgono sempre.

Si esce dalla rete solo così:

- un kick da `entry`;
- un secondo accesso con lo stesso account, che chiude il primo;
- la rete che si ferma, o `entry` ferma e nessuno che la stia riavviando;
- un client tradotto da un plugin, o a metà configurazione, che il gate non può spostare.

### Quando qualcosa va storto

| Caso | Cosa succede |
| --- | --- |
| `survival` non esiste, è giù, rifiuta o non risponde entro 10 secondi | Il giocatore resta in `lobby` e legge il motivo |
| `survival` dorme | Si avvia. Il giocatore legge che sta partendo e gioca in `lobby` finché è pronto, 60 secondi al massimo |
| `survival` crasha prima del passo 6 | Il giocatore resta in `lobby` e legge il motivo |
| `survival` crasha dopo il passo 6 | Il gate tiene il giocatore e lo offre a `entry` |
| `survival` crasha con lui dentro | Va su `entry`. Se anche `entry` è giù, aspetta il primo dei due che torna |
| `survival` non lo prende dopo tre offerte, una ogni 5 secondi | Come sopra |
| `survival` crasha mentre lo sta configurando (passo 8) | Il giocatore legge di rientrare. Un client a metà configurazione non può ricominciarla con un altro server |
| Un plugin di `survival` lo rifiuta al passo 8 | Torna su `entry`, con il motivo del plugin |
| `lobby` crasha prima del passo 6 | Il cambio si annulla. Se `lobby` è `entry` il giocatore la aspetta, come dopo ogni crash. Se no va su `entry` |
| `lobby` crasha durante il passo 6 | Il gate completa il cambio. Vale l'ultimo salvataggio di `lobby` |
| `lobby` non lo lascia andare | Il gate glielo ripete tre volte, poi rinuncia. Il giocatore resta in `lobby` |
| Anche `entry` è giù | Il giocatore aspetta in configurazione finché `entry` torna su. Se dorme, si sveglia. Se è stata fermata, si disconnette e legge il motivo |
| `stop survival` | I giocatori vanno su `entry`, poi il server si ferma |
| Kick da `survival` | Va su `entry` e legge il motivo |
| Kick da `entry` | Disconnessione dalla rete, come in vanilla |
| `stop` di tutta la rete | Tutti si disconnettono e leggono che il server è chiuso |

## 6. Profili

Un profilo è un pacchetto di impostazioni con un nome. **Non ce ne sono di pronti:** li scrive chi gestisce la rete, in `network.toml`, e li usa per quanti server vuole. Un server ne prende uno solo e può cambiarne qualche voce. Un server senza profilo è vanilla.

Questo è adatto a un punto di ritrovo:

```toml
[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
view-distance = 6
simulation-distance = 3
force-gamemode = true
spawn-protection = 0
generate-structures = false
rules = { pvp = false, fall_damage = false, fire_damage = false, show_advancement_messages = false }
```

**Tick più lenti, con e senza `idle`.** Il client rallenta insieme al server solo se il mondo si muove. Con `idle = true` chi gioca cammina a velocità normale anche a 10 tick al secondo, e vede gli altri un po' meno fluidi. Senza `idle`, a 10 tick al secondo tutto va a metà velocità, anche chi cammina. Sotto 4 il server riceve più movimenti per tick di quanti ne accetta. Letto nel client 26.4.1 (`Minecraft.getTickTargetMillis`), da provare in gioco.

**Un server vuoto** è già in pausa dopo un minuto, senza scrivere niente: `pause-when-empty-seconds`. Il conto è in tick, quindi a 10 al secondo i minuti sono due.

**Lo spawn in avventura.** In un mondo che nasce in avventura vanilla mette chi entra la prima volta sul fondo, se il chunk dello spawn non è ancora caricato (`PlayerSpawnFinder`). In una rete Calcite carica prima quel chunk. Fuori da una rete resta come vanilla.

**Da scrivere.** Limiti che oggi non ci sono come impostazione:

```toml
[profiles.hub.limits]
edit-blocks = false          # niente blocchi rotti, piazzati o usati
drop-items = false
commands = ["server", "msg"] # gli altri comandi non esistono per chi non è operatore
save-world = false           # il mondo torna com'era a ogni avvio
```

Due principi:

- **Niente di nascosto.** `server show lobby` elenca ogni valore effettivo e da dove arriva.
- **Prima si misura, poi si ottimizza.** `idle` toglie già mob, crescita, tempo e meteo. Saltare altri pezzi del tick ha senso solo se il profiler (`/profile`) li mostra costosi in una lobby vera.

Una lobby conserva comunque il tick: movimento, chat e comandi passano da lì.

## 7. La sala d'attesa

È il server "senza tick" per quando tutto è pieno. **La proposta è che non sia un server.**

Tra il login e l'ingresso nel mondo c'è una fase chiamata configurazione. Il gate sa già tenere vivo un client lì, senza nessun server dietro: è ciò che fa durante un crash. In quella fase il protocollo 26.4.1 permette anche `show_dialog`, una finestra con testo e pulsanti.

```text
┌─────────────────────────────┐
│     Il server è pieno       │
│  Sei il numero 12 di 40     │
│                             │
│ [Torna alla lobby] [ Esci ] │
└─────────────────────────────┘
```

Chi aspetta non ha mondo, chunk, entità o tick. Costa una connessione e un segnale di vita ogni 10 secondi.

**Quando ci si entra:**

- Il server scelto è pieno e ha `queue = true`.
- `entry` è pieno al login. Oggi `verify` disconnette. In rete, per il solo motivo `CHECK_FULL`, finisce il login e manda `WAIT`. Ban e whitelist continuano a rifiutare subito.
- Il server di destinazione è caduto e non c'è un altro posto.

**Come se ne esce:** in ordine di arrivo. Quando un server ha un posto lo dice al gate, che fa `admit` per il primo della fila. Gli operatori che possono entrare a server pieno non fanno la coda.

**Limiti:** `max` persone in attesa, poi si rifiuta come oggi. La finestra si aggiorna solo se la posizione cambia, al massimo una volta al secondo.

**Visto con il client 26.4.1:** la finestra si apre in configurazione e i suoi pulsanti rispondono (`custom_click_action`). Lì il pacchetto `show_dialog` contiene la finestra da sola, senza il numero che la precede in gioco. `src/rig/network_play.calx` la mostra così a chi scrive `/server waiting`.

**Da scrivere:** quel pacchetto, che in `ClientboundShowDialog` ha solo la forma usata in gioco, e la lettura della risposta, che oggi il gate ignora.

### Se un giorno serve anche un mondo

Un'isola nel vuoto dove aspettare sarebbe un secondo tipo di attesa: gli stessi pacchetti già pronti per tutti, senza tick e senza salvataggi. Costa molto più lavoro, perché bisogna mandare registri, login e chunk. Si decide dopo aver visto la versione con la finestra.

## 8. Sicurezza

- **Identità.** Il server di arrivo si fida del profilo che riceve. È sicuro solo se tutti seguono lo stesso `online-mode`, quindi è una voce della rete.
- **Gettone nuovo a ogni cambio.** Ogni offerta usa un gettone casuale mai usato. Il server lasciato conosce solo il vecchio e non può riprendersi la connessione.
- **Connessioni legate al membro.** Il gate registra a chi ha offerto ogni client e rifiuta gli altri.
- **Chiavi.** Il `Resume` contiene le chiavi di cifratura della connessione. Resta sui canali locali e non si scrive mai nei log.
- **Permessi.** `/server` è per tutti. `server create`, `start`, `stop` e `network apply` sono per la console e gli operatori di livello 4.
- **Doppio accesso.** Un UUID può stare su un solo membro. Un secondo login chiude il primo, come in vanilla. **Da fare:** oggi vale solo dentro uno stesso server, anche per chi ci arriva da un altro.
- **Plugin nativi.** Girano senza sandbox nel processo del loro server. Un membro con un plugin nativo ostile può mentire al gate, quindi i membri di una rete devono fidarsi l'uno dell'altro.

## 9. Modifiche e prove

| File | Cosa cambia |
| --- | --- |
| `src/server/network_file.calx` | **Fatto:** legge e controlla `network.toml` con `std.toml`, calcola i valori effettivi |
| `src/server/network_host.calx` | **Fatto:** processo principale: gate, membri, console, comandi. **Da fare:** le nove lingue |
| `src/server/proxy.calx` | **Fatto:** lo stato di ogni membro e il cambio di server. `entry` dice chi riceve chi entra. Le pagine web dei plugin restano quelle di `entry` |
| `src/server/supervisor.calx` | **Fatto:** passa al gate le risposte del server (`gate …`). Con un genitore non apre il gate e gli passa gli eventi. Senza, come prima |
| `src/server/restart.calx` | **Fatto:** le risposte del server al gate |
| `src/server/network.calx` | **Fatto:** `MOVE`, `LET_GO`, `admit` col posto riservato, `resume_held` per chi arriva da un altro server. **Da fare:** `WAIT` |
| `src/server/commands.calx`, `src/server/i18n.calx` | **Fatto:** `/server` e i messaggi nelle nove lingue. C'è solo per un server avviato con `--member` e `--network` |

**Prove:**

- Tutte le prove di oggi su gate, riavvio a caldo e crash passano senza modifiche.
- Un client passa da un server all'altro 100 volte, cifrato e compresso, senza disconnettersi.
- Ogni riga della tabella "Quando qualcosa va storto" ha la sua prova.
- Un secondo accesso chiude il primo in ogni momento di un cambio, e nella lista dei server il giocatore conta una volta.
- Un crash di un membro non interrompe chi sta sugli altri.
- Oggetti: dopo un cambio con crash in ogni punto, nessun oggetto è doppio in uno stesso server.

**Misure, da fare e non da supporre:**

- Quanto dura la schermata di caricamento in un cambio.
- Processore del gate con 1, 2 e 4 server.
- Memoria e processore per ogni persona in sala d'attesa.
- Tick e processore di una lobby con e senza `idle`, a 20 e a 10 tick al secondo.

## 10. Le fasi

| Fase | Contenuto | È finita quando |
| --- | --- | --- |
| 1 | `network.toml`, membri fissi, `/server`, profili, `deep-sleep` | Due server, si passa dall'uno all'altro, un crash non tocca l'altro |
| 2 | Sala d'attesa e code | Con tutto pieno si aspetta e si entra in ordine |
| 3 | `network apply`, `server create` da modelli | Si cambia la rete senza fermarla |
| 4 | Limiti dei profili, chat e lista giocatori comuni, API per i plugin | Una lobby si configura senza plugin |
| 5 | Server su altre macchine | Il transfer con cookie firmato porta un giocatore su un altro indirizzo |

## 11. Da verificare o decidere

**Da verificare con il client vero:**

- La finestra in configurazione: cosa succede con Esc e se aggiornarla disturba chi sta per premere un pulsante.
- Cosa resta del server lasciato: i link nel menu di pausa, per esempio, il gate non li toglie.
- Il menu dei server da Esc: il pulsante, la finestra e il passaggio da un server all'altro. Finora l'hanno letto solo i client delle prove.
- Quanto a lungo un client accetta di restare in configurazione. Finora lo si è visto solo per la durata di un riavvio.

**Da decidere:**

1. Se la coda debba avere priorità, per esempio per chi ha un permesso. Proposta: non nella prima versione.
