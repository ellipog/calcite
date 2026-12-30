# Threads that wait, in a plugin with one thread

A converted plugin has one real thread. Its Java threads are jobs in a queue, and each runs until it's done. Java code also stops in the middle: `Thread.sleep`, `Object.wait`, `Future.get`, `BlockingQueue.take`, a lock another thread has, an HTTP answer. This is how a job does that here.

## What was looked at

| Way | Why or why not |
| --- | --- |
| Run the job again from its beginning (what the converter did first) | Needs a copy of the plugin's memory before each job, and can't wait once the job has changed something outside. An endless worker loop never comes back to where it was. |
| Wasmtime's stack switching | Wasmtime 48 says "not supported on this compiler configuration" on an ARM Mac. The server runs there and on Windows too. |
| Wasmtime's async calls (a host fiber for each call) | A call that's waiting holds the whole store, so nothing else in the plugin could run, not even its tick. A store for each Java thread would need shared memory, which Calx doesn't build and the server turns off. |
| Rewrite the finished WebAssembly so every function can unwind and come back (Binaryen's Asyncify) | Gets through library code without changing it. But the objects that suspended native code holds are in its locals and in `List`s only it knows of, so the garbage collector can't find them. The machine also moves between calls. It wouldn't work in the native tests. |
| **The converter makes the methods that can wait able to stop and go on** | It has every method as numbered blocks with its locals in variables. What a stopped method keeps is a list of references and numbers, which the collector can follow. It works natively and as WebAssembly, and other methods aren't touched. |

## How a method stops and goes on

A wait that can't end now fails with `Thrown.Waiting`. No Java handler sees it. On its way out, every method that can wait puts a frame aside: which block it's in, its locals, its stack places, and the temporaries it still needs. The job then has a list of frames, the innermost first.

To go on, the queue calls the job's work again. The same methods are called in the same order: each takes its frame back first, and goes straight to the block with the call it was in. The innermost one calls the library's wait again, which looks at what it waits for.

A call that can wait therefore starts a block of its own, so that nothing before it runs twice. Each frame has the number of its method, so if another one ever asks for it, that's an exception and not a wrong result.

What it costs: a method that can wait looks at one length when it starts. The path for a call that returns is the same as before. Nothing is copied until something really waits.

## Which methods can wait

By reachability, once the program is known. A method can wait if something it calls can: a library function that waits, another method that can, or a library function that calls back into the plugin when what it calls back can. One with a loop that may be long counts as well, if a thread gets to it ([below](#a-loop-where-nothing-waits)). All others are written as before. A plugin without either pays nothing at all.

The library says which of its functions can wait, and the converter checks it:

- `pause` in `jrt.jobs` is the one place that waits. What calls it can wait.
- `(vm.pausable.run)(...)` calls the plugin like `(vm.hooks.run)(...)`, for a caller that can go on after a wait. So the caller can wait if that method of the plugin's can.
- Each such function has the line `//~ pausable` above it. It's a promise: called again after a wait, it gets to the same place, with nothing done twice. A function with nothing to remember just does the same again. One that has puts a frame aside with `vm.leave` and takes it back with `vm.back_to`. If a function can wait and doesn't have the line, the library isn't put together.
- `//~ boundary` above a function says that no wait gets past it, because it pins what it calls or is the queue itself.

`tools/jar2calcite/waiting.calx` finds all this from the library's text, and `pausing.calx` works out which of the plugin's methods it reaches.

A stream on a socket or a pipe waits in its `read`. What reads through others, such as a `BufferedReader`, asks the one inside for a part at a time. It keeps what it got in itself, or in a frame, and only gives it once it has what it needs.

Reading a world's file waits too, through `(vm.pausable_world)(...)` and `(vm.pausable_world_whole)(...)`, for the server's copy of it ([D3000](../../docs/decisions/D3000.md)). It also waits for its turn. A thread that packs a large world would never wait for anything else, and hold the server up until its time was over. So the plugin's threads read 256 KiB of worlds' files in a turn: one in each tick, and as many between two ticks as there's time for. Only a plugin that asks where worlds are can wait in these. In any other, `Files.readAllBytes` is as it was.

A callback through `vm.hooks` can't stop, since the library function above it couldn't go on. Such a callback is *pinned*, and so is everything the server calls directly. This is safe by default: a new library function works, and only waits less well until somebody makes it pausable.

### Reflection

Reflection runs a method or a constructor by its number, through `vm.call_member`, which pins it, or `(vm.pausable_member)(...)` in a `//~ pausable` function. The converter knows which members that can be, and takes them as one thing: if one can wait, all that runs one can. `Method.invoke`, both kinds of `newInstance`, `AccessController.doPrivileged`, a proxy's handler and a method handle go on after a wait. Gson's and `ServiceLoader`'s own constructor calls are pinned.

A method handle can be made of others, such as one with a filter on its result. What it does between them changes nothing, so its frame only has its arguments and what the others gave so far. To go on it begins again, and takes those from there.

### Several plugins, and libraries

A library's bytecode is translated as a plugin's is, so its threads and locks stop and go on in the same way. All plugins in a bundle share one queue. `Vm.caller`, the class whose code called the library, is each job's own: the queue puts it aside with a job that stops, and gives it back to the one below.

A plugin that's disabled loses its scheduler's tasks, and nothing else ends: its threads, pools and timers go on, as on Paper. As the server stops, a task that has begun has five seconds more of the plugin's clock, and each thread does what it can without a long wait. The threads given to `Runtime.addShutdownHook` run once every plugin is disabled, as the server stops or puts them away.

## What a wait does

In this order:

1. What it waits for is there: it goes on.
2. The job may stop: it does, and others run. The queue looks at what a stopped job waits for, without running any of its code.
3. It's pinned or the server's: other jobs run now, on top of it, until it's there.
4. None can run, and it or another thread waits for an answer from outside, of the web or on a socket: the whole server is held up until something comes, as on Paper (`async_wait`, D2910). Once it has stood still for as long as it may, a task of the server's own stops as other jobs do and goes on in a later tick. Something pinned with a time limit runs into the limit, and without one it's an exception that says so.
5. None can run and only time is missing, such as a sleep: the plugin's clock moves on to then. The server isn't held up. To the plugin the time has passed, and what other threads had due in it has run.
6. Nothing can ever end it: `IllegalStateException`, which says so.

### The server's own thread

On Paper a wait there holds up the tick, for everybody. Here only one for something outside does, since nothing else takes real time: 3 and 5 give the same results in the same order without the lag. If only the server's thread could end it, such as `callSyncMethod(...).get()` on that thread, Paper hangs until its watchdog kills it. That's an exception with a message here.

Two differences remain. The plugin's clock can be ahead of the real one for as long as it slept on the server's thread. And events and commands still reach a plugin whose task has stopped, since the server needs their answers now.

The server reads its clock once a tick, so without more a loop that asks for the time until it changes would never end. H2 has one where it makes its random numbers. After 20,000 looks at the same time the plugin's clock goes on by a millisecond. It goes by the count alone, so a replay sees the same times.

### Sleeping for less than a tick

Jobs go on once a tick. A loop that sleeps for 10 ms would do five times less than on Paper, so a sleep counts from when the thread should have woken, and not from the tick that woke it. It then does five turns in a tick.

### Between two ticks

What comes from outside while the server is between two ticks is handed over right then, and the queue runs for it (`run_between` in `jrt.jobs`, [D2960](../../docs/decisions/D2960.md)). So a thread that asks a database a hundred questions, one after another, doesn't need a hundred ticks. The queue also runs then if a call of the server's ends with something another thread could do now, such as an event's handler that started one.

Only threads go on then. A task of the scheduler's begins with a tick, and what's for the server's thread runs in one. The plugin's clock stands still, so a sleep ends with a tick too.

The server says how much time there is, 10 ms at most, and the queue looks at that after each job. One that only computes steps aside when it's over, and any other can't be stopped in the middle. What a job gives a pool there begins in the same call, at most 1,000 times in a tick, so work that gives itself again has an end.

### A thread that only computes

On Paper heavy work on a thread of its own doesn't hold a tick up. Here it would, since it's all one thread. So a thread that never waits steps aside too, and goes on later ([D3014](../../docs/decisions/D3014.md), [D3015](../../docs/decisions/D3015.md)).

A method that can stop counts down as it begins and at each pass of its loops (`vm.tires`). About every 200 microseconds the count is through, and the machine asks the server how much time is left (`between_left`). Once the thread has had its share, the method puts its frame aside as it does for a wait. What it waits for is only its next turn.

- **How long.** Between two ticks it's what's left of the plugin's turn. In a tick it's 5 ms, for the threads of all plugins together. Those of one plugin that compute at the same time share what there is. Each goes on for one round of steps in every tick, with no time left too. In a tick that has gone on for a second no time is left.
- **Who.** Threads and asynchronous tasks. What runs on the server's thread never steps aside, and neither does anything that's pinned.
- **Locks.** A thread keeps its monitors while it's aside, as on Paper. If something pinned or the server's thread waits for one, or for anything else such a thread may bring, the thread goes on at once and until it's there. A loop in a `synchronized` block of its own method doesn't step aside where no method of the plugin's stops with a monitor (`has_monitors`).
- **What the library does in one step** stays one: it never steps aside in a function of the library's, only in the plugin's methods. A method the library calls back can, if it can wait there.
- **A sleep on the server's thread** gives them about as much time as it takes, since on Paper they'd have that beside it.
- **At the end** of a plugin or the server they go on in turns until they're done, for 10 seconds at most. The server says how much of that is left. One that never ends is cut off there, and what the plugin has to do last still gets done. A wait for a thread with a time limit (`join(100)`) lets it compute for about that long.
- **One that hasn't begun** takes turns with those that compute while something waits without a time limit. Otherwise a thread that never ends would keep it from beginning, and a wait for it would never be over.
- **Replays.** What `between_left` answers is in the recording, so a thread steps aside in the same places. The steps between two looks go by those answers too.

### A loop where nothing waits

A method that never gets to anything that waits, whatever it calls, has no wait to stop at. A loop in it can go on for long all the same. So `pausing.calx` makes it able to stop too if it has a loop that may be long ([D3116](../../docs/decisions/D3116.md)): one with another loop in it, or one that calls something of the plugin's that gets to a loop. What calls such a method can stop then as well. It's only for what the library calls on a thread in a place where it can wait, as nothing else could step aside.

A long loop asks at each pass, as any loop does in a method that can stop. A plain loop inside it goes round much faster, so it counts its passes in a local and asks after every 64 (`tires_after`).

These still run to their end:

- A plain loop by itself, in a method where nothing waits. It's seldom long, and there are two to seven times as many.
- A loop where all that's long is in the library, such as one that sorts large lists.
- A loop in a method with a monitor, in a plugin that keeps no note of them (`has_monitors`).

### What it's in the middle of showing

On Paper a thread that paints a menu anew, emptying it and filling it again, is done within a tick or two. Here it steps aside in the middle of that, and whoever has the menu open would see slots go empty and come back. So what a thread changes where players look at it is only shown once the thread waits, is over or gives way by itself ([D3122](../../docs/decisions/D3122.md)). `jrt.unfinished` does that for the slots of a menu the plugin made itself, a board of the plugin's own, a boss bar, and the header and footer of the player list.

A thread's work has stretches, each with a number (`Waits.stint`): one ends where the thread waits, and stepping aside doesn't end it. What it changes is noted with that number, and isn't shown as long as a thread that has stepped aside is in the same stretch.

- **To the plugin** it's there at once, for the thread itself and for all others. Only the server gets it later.
- **A click in between** is one in the menu that the client sees: `getCurrentItem` and `getItem` give what's shown while the plugin hears of the click. If it counts and changes something in the menu, the thread's part goes out before the server does that.
- **After 20 ticks** it's shown as it is, and so it is when somebody calls `updateInventory`.
- **A plugin that doesn't listen to clicks** has menus to take things from. Their slots go out at once, or something that a player took could come back.
- **What the server's thread puts there** goes out with its call, as always.

### When a new thread begins

`Thread.start()` only puts the thread in the queue, and its starter goes on. The new one begins once its starter waits, or once the task is over if that was one on the server's thread, still in the same tick. What an event, a command or another thread that ended without a wait started begins in the queue's next turn. [D2961](../../docs/decisions/D2961.md) says why, and what Paper does.

In the queue that's a round. Jobs have numbers in the order they were added, and `Waits.newest` is the first that's too new to begin. A job that gave another thread something and then waits raises it (`begin_round` in `jrt.jobs`), and so does a task of the server's as it ends. A pool's thread that waits for its next task doesn't, since work that gives itself again would then never end.

## Memory

The machine collects between the server's calls, and also in a loop of a method that has made much. In a loop it frees only what's newer than the method: whatever the methods below it on the stack hold was there before it began, so they needn't say what that is. What a loop leaves is older than any loop after it in the same call, so a method with one collects once more as it ends, if more has piled up in the call than one loop may make, and so do the library's `forEach`, `removeIf` and streams. Two things about a stopped job have to fit in with that.

**What it holds.** Nothing of it is on the stack, and another job can be collecting, on top of a call that was there first or on its own. So what stopped jobs have is reached as statics are: their frames, what they wait for, the monitors they have, and the frames a job on its way back hasn't come to yet. `waiting_roots` in `jrt.vm` has them all. Anything new that a job keeps outside an object and outside a frame has to go there too.

**What's older than a method.** A frame doesn't keep that. A method that goes on works it out again before it takes its frame back, so all its frame holds counts as older. That can only keep something too long, until the loop's own call is over, and never frees anything it needs. A library function with a loop does the same: `vm.began()` first, then `vm.back_to`.

The queue itself is such a loop, as are a pool's worker, a timer and a chain of futures: each collects between two tasks, so a thousand tasks in a tick need no more room than one.

A weak map or a `WeakReference` lets go of what only it has in a loop's collection too, even if the map is older. A `SoftReference` does once memory runs out.

**How deep it is.** Methods count how much of the stack they take, for Java's `StackOverflowError`. A job that goes on counts from where it's called now, each method again as it takes its frame back, and the job below has its own count again once it stops or ends. A stopped job knows how much it had. If the queue is asked to go on with it on top of a call that leaves less than that, it leaves it for its own turn, which starts with nothing on the stack.

## Locks

As long as no job stops while it has a monitor, `synchronized` needs nothing, as until now. When a method that can wait has one, the converter turns monitors on for the whole plugin. Each thread then keeps a list of those it has. Entering one is a push on that list, and only looks further when a stopped thread has any. `Object.wait` gives its monitor back while it waits.

A place that takes a monitor can itself wait only if it can be one of those a stopped job may have, by the class or field it comes from. Otherwise most methods in a large plugin would be ones that can wait. If another place still meets a taken one, it waits as something pinned does, so two threads are never in there at once.

## Pools

A pool's thread is a real worker now: a job that takes work from the pool's queue, and stops when it's empty. So a pool has Java's sizes, names, queue, rejections, `beforeExecute` and `ThreadFactory` without anything special, and a task that waits keeps its thread busy and no other.

What a task gives its own pool, or another one, starts in the queue's next turn, so one that gives itself again can't hold the server up. If the thread that gave it then waits for something, it starts at once.

A `ForkJoinTask` that waits for another runs it itself if nobody has begun, as Java's does. What nobody waits for runs on the common pool. A `Timer` is a thread with a loop, and runs one task at a time.

## Who called whom

A converted plugin has no Java stack to look at. If it asks for one (`Thread.getStackTrace`, `StackWalker`, `SecurityManager.getClassContext`, or an exception it makes only for that), the converter finds the methods that can get to where it asks, as it does for waits. Each of those is on a list in the machine while it runs, so the answer has every method of the plugin's between the thread's start and the question, by class and name. What's missing is the library's own methods in between, and files and lines. An exception keeps those of these methods that were running when it was made, and in a plugin that never asks its stack is empty. `printStackTrace` prints only frames the plugin set itself.

## What can't wait yet

What these call is pinned, so a wait in it lets the other threads run on top (3 above) and never lasts into a later tick:

- A static initialiser, also where `Class.forName`, reflection or a service sets a class up in the middle of a job.
- A method with more than 1,000 calls that can wait. Each of them starts a block of its own, so a method like that can't be cut into parts, and clang spends minutes on one of tens of thousands of lines. `pausing.calx` has the limit.
- `hashCode`, `equals`, `toString`, comparators, `Collector`s, `replaceAll` and `removeIf`, called by the library.
- A plugin's own class loader, called by the library, and its own stream or reader where something reads it whole, such as `Scanner`, Gson or a configuration.
- Event handlers, commands, `onLoad`, `onEnable` and `onDisable`, which the server needs an answer from right away. Those of `AsyncPlayerConnectionConfigureEvent` can wait: the server leaves the client in configuration until they're done, as Paper does (`configuration_events.calx`).

One that waits for the web or a socket holds the server up, and gets an `IOException` that says to use a scheduled task or a thread once that has taken too long.
