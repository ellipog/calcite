---
title: Calcite network
description: Progetto di una rete di server Calcite dietro una sola porta, dichiarata in network.toml.
---

# Calcite network

**Stato:** bozza di progetto. Di quanto segue sono scritti il gate che conosce più server e il cambio di server ([sezione 5](#5-il-cambio-di-server)), provato in `src/test/server_switch.calx`, e il comando `/server`. Manca chi avvia più server: per ora lo fa solo il programma di prova `src/rig/network_play.calx`, quindi per chi usa Calcite non cambia ancora niente.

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
| Profilo | Un insieme di impostazioni con un nome, per esempio `lobby` |
| Sala d'attesa | Dove sta un giocatore quando non c'è un server che possa accoglierlo |

## 3. Il file

Il minimo:

```toml
entry = "lobby"

[servers.lobby]
[servers.survival]
```

Un esempio completo:

```toml
entry = "lobby"
port = 25565
online-mode = true

[defaults]
settings = { view-distance = 10 }

[servers.lobby]
name = "Lobby"
profile = "lobby"

[servers.survival]
name = "Survival"
max-players = 100
queue = true
sleep = true
settings = { difficulty = "hard" }
rules = { keep_inventory = true }

[profiles.hub-natale]
extends = "lobby"
rules = { advance_weather = true }

[templates.arena]
from = "templates/arena"
max = 4

[waiting]
title = "Il server è pieno"
text = "Sei il numero {position} di {total}"
max = 500
```

### Chiavi di un server

| Chiave | Predefinito | Cosa fa |
| --- | --- | --- |
| `name` | l'id | Il nome che vedono i giocatori |
| `profile` | `full` | Il profilo di partenza ([sezione 6](#6-profili)) |
| `max-players` | quello di `server.properties` | Quanti giocatori accetta questo server |
| `queue` | `false` | Se è pieno, mette in coda invece di rifiutare |
| `sleep` | `false` | Si spegne quando è vuoto e riparte quando arriva qualcuno |
| `settings` | vuoto | Voci di `server.properties` |
| `calcite` | vuoto | Voci di `calcite.properties` |
| `rules` | vuoto | Game rule, coi nomi di vanilla |

### Regole

1. **Ordine di precedenza:** `defaults`, poi il profilo, poi il server. Vince l'ultimo.
2. **Il file vince solo su ciò che dichiara.** Le voci dichiarate si scrivono nei file del server prima di avviarlo. Le altre non si toccano.
3. **Alcune voci sono della rete** e in un server sono un errore: `server-port`, `server-ip`, `online-mode`, `velocity-forwarding`, `velocity-secret`.
4. **Gli id** hanno da 1 a 32 caratteri tra `a-z`, `0-9`, `_` e `-`. Diventano nomi di cartella, quindi non si accetta altro.
5. **Togliere un server dal file non cancella mai la sua cartella.**
6. **Il file si controlla tutto prima di toccare qualcosa.** Con un errore si dice riga e motivo. All'avvio la rete non parte, a rete accesa resta com'era.
7. **Le porte di RCON, query e management** devono essere diverse tra i server.
8. **L'EULA** si accetta una volta, nell'`eula.txt` accanto a `network.toml`.

## 4. I processi

```text
giocatori ──► rete (gate comune)
                ├─ supervisore lobby ────► server lobby
                ├─ supervisore survival ─► server survival
                └─ supervisore arena1 ───► server arena1
```

**Scelta: un supervisore per ogni membro, senza gate proprio.** Oggi `Supervisor.run` e `Supervisor.watch` seguono un solo server e aspettano in punti diversi: dopo troppi crash, mentre il server dorme, durante un cambio di versione. Con un supervisore ciascuno, questi casi restano separati e il codice che gestisce i crash cambia poco.

**Alternativa scartata:** un solo supervisore che segue tutti. Risparmia un processo per server, circa 11 MB ciascuno secondo D2663, ma costringe a riscrivere proprio la parte che protegge dai crash.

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
| Server | Gate | `LET_GO` | Record sulla connessione del giocatore |
| Server | Gate | `WAIT`: login riuscito, ma il server è pieno (fase 2, da fare) | Record sulla connessione del giocatore |
| Gate | Server | `admit`, `release`, `refused` | Canale del supervisore |
| Server | Gate | `gate admitted`, `gate full`, `gate denied` | Canale del supervisore |
| Supervisore | Rete | `up`, `died`, `asleep`, `exit` (da fare) | Canale nuovo tra i due processi |

Il `Resume` di chi cambia server ha il formato 2, e il server lo fa entrare come chi fa il login. Quello di chi rientra dopo un crash resta nel formato 1, che anche un server più vecchio sa leggere.

### Quando qualcosa va storto

| Caso | Cosa succede |
| --- | --- |
| `survival` non esiste, è giù, rifiuta o non risponde entro 10 secondi | Il giocatore resta in `lobby` e legge il motivo |
| `survival` crasha prima del passo 6 | Come sopra |
| `survival` crasha dopo il passo 6 | Il gate tiene il giocatore e lo offre a `entry` |
| `survival` non lo prende dopo tre offerte, una ogni 5 secondi | Come sopra |
| `survival` crasha mentre lo sta configurando (passo 8) | Il giocatore legge di rientrare. Un client a metà configurazione non può ricominciarla con un altro server |
| Un plugin di `survival` lo rifiuta al passo 8 | Disconnessione dalla rete, con il motivo del plugin: `lobby` l'ha già lasciato andare |
| `lobby` crasha prima del passo 6 | Il cambio si annulla e il giocatore aspetta `lobby`, come dopo ogni crash |
| `lobby` crasha durante il passo 6 | Il gate completa il cambio. Vale l'ultimo salvataggio di `lobby` |
| `lobby` non lo lascia andare | Il gate glielo ripete tre volte, poi rinuncia. Il giocatore resta in `lobby` |
| Anche `entry` è giù | Il giocatore aspetta in configurazione finché `entry` torna su. Se dorme, si sveglia |
| `server stop survival` (da fare) | I giocatori vanno in `entry`, poi il server si ferma |
| Kick da un server | Disconnessione dalla rete, come in vanilla |

## 6. Profili

Un profilo è un pacchetto di impostazioni. Si può usare quello pronto, cambiarne qualche voce nel server o crearne uno con `extends`.

| Profilo | Per cosa | Cosa imposta |
| --- | --- | --- |
| `full` | Un server normale | Niente: è vanilla |
| `lobby` | Un punto di ritrovo | Le voci qui sotto |

Il profilo `lobby` ha due parti.

**Parte A, con ciò che esiste oggi.** Nessuna modifica al gioco:

- `gamemode=adventure`, `force-gamemode=true`, `difficulty=peaceful`. **Da risolvere:** in un mondo che nasce in avventura, chi entra la prima volta finisce sul fondo se il chunk dello spawn non è ancora caricato. Lo fa anche vanilla (`PlayerSpawnFinder`), quindi il profilo deve caricare prima quel chunk
- `simulation-distance=3`, `view-distance=8`
- `spawn_mobs`, `advance_time`, `advance_weather`, `pvp`, `fall_damage`, `fire_damage`, `mob_griefing` a `false`
- `random_tick_speed=0`

**Parte B, da scrivere.** Limiti che oggi non ci sono come impostazione:

```toml
[servers.lobby.limits]
edit-blocks = false          # niente blocchi rotti, piazzati o usati
drop-items = false
commands = ["server", "msg"] # gli altri comandi non esistono per chi non è operatore
save-world = false           # il mondo torna com'era a ogni avvio
```

Due principi:

- **Niente di nascosto.** `server show lobby` elenca ogni valore effettivo e da dove arriva.
- **Prima si misura, poi si ottimizza.** La parte A toglie già mob, crescita, tempo e meteo. Saltare altri pezzi del tick ha senso solo se il profiler (`/profile`) li mostra costosi in una lobby vera.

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
| Nuovo modulo per il file | Legge e controlla `network.toml` con `std.toml`, calcola i valori effettivi |
| Nuovo modulo per la rete | Processo principale: gate, membri, console, comandi |
| `src/server/proxy.calx` | **Fatto:** lo stato di ogni membro e il cambio di server. `entry` dice chi riceve chi entra. Le pagine web dei plugin restano quelle di `entry` |
| `src/server/supervisor.calx` | **Fatto:** passa al gate le risposte del server (`gate …`). **Da fare:** con un genitore non apre il gate e gli passa gli eventi. Senza, come oggi |
| `src/server/restart.calx` | **Fatto:** le risposte del server al gate |
| `src/server/network.calx` | **Fatto:** `MOVE`, `LET_GO`, `admit` col posto riservato, `resume_held` per chi arriva da un altro server. **Da fare:** `WAIT` |
| `src/server/commands.calx`, `src/server/i18n.calx` | **Fatto:** `/server` e i messaggi nelle nove lingue. C'è solo per un server avviato con `--member` e `--network` |

**Prove:**

- Tutte le prove di oggi su gate, riavvio a caldo e crash passano senza modifiche.
- Un client passa da un server all'altro 100 volte, cifrato e compresso, senza disconnettersi.
- Ogni riga della tabella "Quando qualcosa va storto" ha la sua prova.
- Un crash di un membro non interrompe chi sta sugli altri.
- Oggetti: dopo un cambio con crash in ogni punto, nessun oggetto è doppio in uno stesso server.

**Misure, da fare e non da supporre:**

- Quanto dura la schermata di caricamento in un cambio.
- Processore del gate con 1, 2 e 4 server.
- Memoria e processore per ogni persona in sala d'attesa.
- Tick di una lobby con profilo `full` e con profilo `lobby`.

## 10. Le fasi

| Fase | Contenuto | È finita quando |
| --- | --- | --- |
| 1 | `network.toml`, membri fissi, `/server`, profilo `lobby` parte A | Due server, si passa dall'uno all'altro, un crash non tocca l'altro |
| 2 | Sala d'attesa e code | Con tutto pieno si aspetta e si entra in ordine |
| 3 | `network apply`, `server create` da modelli, `sleep` | Si cambia la rete senza fermarla |
| 4 | Limiti dei profili (parte B), chat e lista giocatori comuni, API per i plugin | Una lobby si configura senza plugin |
| 5 | Server su altre macchine | Il transfer con cookie firmato porta un giocatore su un altro indirizzo |

## 11. Da verificare o decidere

**Da verificare con il client vero:**

- La finestra in configurazione: cosa succede con Esc e se aggiornarla disturba chi sta per premere un pulsante.
- Cosa resta del server lasciato: i link nel menu di pausa, per esempio, il gate non li toglie.
- Quanto a lungo un client accetta di restare in configurazione. Finora lo si è visto solo per la durata di un riavvio.

**Da decidere:**

1. Da quale server prendere MOTD e icona per la lista dei server. Proposta: da `entry`, con la somma dei giocatori di tutta la rete.
2. Come parlare a un solo server dalla console. Proposta: `use lobby`, e `use network` per tornare.
3. Se la coda debba avere priorità, per esempio per chi ha un permesso. Proposta: non nella prima versione.
