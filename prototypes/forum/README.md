# Local forum prototype

Try a discussion from a plugin page, a guide or a release and find the same thread in the forum. The interface and sample conversations are in Norwegian Bokmål. The prototype runs independently of the public website and Minecraft server.

From the repository root, with Node.js 22 or later, run

```sh
node prototypes/forum/server.mjs
```

Open the [forum](http://127.0.0.1:8461/forum) or [Calcentials](http://127.0.0.1:8461/plugins/calcentials). The server uses built-in Node modules and the fonts and logo from this checkout. Stop it with Ctrl+C.

## Try a conversation

1. On Calcentials, select a plugin version. Write a short comment or choose **Ny tråd** to start a question. Matching threads appear as you type a title.
2. Open the forum in a second tab. Use the account menu at the top right to switch from **Gustav** to **Eik**, the example plugin developer. Expand a discussion in the list or open the full thread to reply.
3. In the first tab, follow the bell notification. Choose **Merk som løsning** on a reply to mark it as the solution. Thread starters follow their own threads automatically. Direct replies also notify the person they address.
4. Search for words from the reply and the plugin version together. Try **Løste** for solved questions, **Mine** for your own conversations or **Filter** to sort suggestions by votes.
5. Open **Discord** to preview how a new thread could be announced. Each link opens the original discussion. No messages are sent to Discord.
6. As a member, use **Rapporter** to report a post. Switch to **Liv** and open the flag in the header to review the report. A moderator can hide and restore posts.

Press `/` to focus search and Ctrl+Enter or Cmd+Enter to submit from a text field. Wrap commands in backticks and use triple backticks on separate lines for code blocks with a copy button.

## Local data

The accounts, posts and release details are examples. Anyone using the prototype can select any role, including moderator. Keep it on loopback. It has no real authentication or external integrations.

Each change is saved to `build/forum-demo/forum.json`. The file survives server restarts and may be removed when cleaning the build directory. Drafts stay in the current tab. Tabs in the same browser profile notify each other of changes and defer updates while you type.

Run only one server per data file. For a separate test, use a fresh path and an unused port.

```sh
PORT=8462 FORUM_DATA=build/forum-demo/second.json node prototypes/forum/server.mjs
```

## Tests

The tests use temporary data and ephemeral ports. Run the logic and HTTP tests with Node.js.

```sh
node --test prototypes/forum/forum.test.mjs
```

The optional browser tests use a local installation of Google Chrome. To install Playwright in a temporary directory and run them from the repository root on macOS or Linux, use

```sh
testdir=$(mktemp -d)
npm install --prefix "$testdir" --no-audit --no-fund --ignore-scripts playwright-core@1.66.1
NODE_PATH="$testdir/node_modules" node --test prototypes/forum/browser.mjs
```
