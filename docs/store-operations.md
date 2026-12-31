# Store operations

## First deploy

Use Ubuntu 24.04 LTS x86-64, 4 vCPU, 8 GiB RAM and at least 100 GB SSD. Keep time synchronized. Allow SSH from your management network and TCP 80/443 for Caddy when the site is ready for external traffic. Do not expose Next, the directory, the media backend, or Docker. The default bind is loopback; use an SSH tunnel for private staging. The bootstrap enables UFW for a fresh VPS with standard SSH. For a different SSH port, open it first.

1. Put a root-owned checkout of the reviewed revision at /opt/calcite-store. Run:

   ~~~sh
   sudo sh /opt/calcite-store/deploy/store/bootstrap.sh
   ~~~

   The first run installs the dependencies and creates /var/lib/calcite-store/.env from the example. Edit it as root. Set distinct website, download and media hostnames. For public TLS, point their DNS records at Caddy, use ports 80/443 and set STORE_TLS=public and STORE_BIND=0.0.0.0. If using Cloudflare, arrange strict origin TLS and route the Store API, MCP and callback to this stack. Keep any CDN from caching directory API, OAuth and preview responses. Keep the download hostname DNS-only: a release's downloads count once per client address, and behind another proxy every client has that proxy's. The site still trusts the Cloudflare client IP for /api/profiles; if that endpoint is exposed to the internet, restrict origin access to Cloudflare and strip untrusted client IP headers.
   Put the media host on a separate registrable domain from the directory so the browser treats it as a different site. A sibling subdomain is still the same site for SameSite cookies.
2. For staging, keep `STORE_BUILD=internal`, `STORE_PRIVATE=1` and `STORE_INDEXABLE=0`. Create a throwaway root and online key:

   ~~~sh
   sudo /opt/calcite-store-calx/bin/calx /opt/calcite-store/deploy/store/store.calx /opt/calcite-store /var/lib/calcite-store dev-keys
   ~~~

   Never use staging keys or data for the official directory. For production, use the offline key steps below instead. Install the files in the [secret layout](../deploy/store/secret-files.md). Register the GitHub OAuth callback at https://SITE/auth/callback/directory and set STORE_ADMINS to comma-separated github:numeric-id values. No email service is used.
3. For the basic-auth gate, put the username, one space and its bcrypt hash in directory/config/secrets/staging-auth (0600). Generate the hash with Caddy's interactive hash-password command. For the local health check put machine SITE login USER password PASSWORD in monitor.netrc (0600). Do not use the staging password for anything else. MCP on the site hostname and CI upload on the download hostname use their own bearer tokens; downloads and approved media are not protected by the site gate. Keep staging on loopback or a private network.
4. Generate an age key off the VPS. Put only its public recipient in STORE_BACKUP_RECIPIENT. Set STORE_BACKUP_TARGET to a dedicated rclone remote subdirectory for this one stack, for example backup:calcite-store/vps-1. Put the rclone configuration in rclone.conf (0600) and use credentials limited to that subdirectory. The deploy will create and ship the first backup before reporting success.
5. Run the bootstrap command again to deploy and enable the service, the backup timer and the [update timer](#automatic-updates). Then run:

   ~~~sh
   sudo /usr/local/sbin/calcite-store /opt/calcite-store /var/lib/calcite-store health
   ~~~

   A nonzero exit means unhealthy. It probes Next and the signed index through Caddy and checks the TLS certificate of each hostname, backup age, free space and automatic updates. `calcite-store-health.timer` runs it every 30 minutes; see [Alerts](#alerts) for who hears of a failure. Logs: journalctl -u calcite-store -u calcite-store-backup -u calcite-store-update and docker logs for the individual containers. For internal TLS, the deploy exports caddy-root.crt for your staging browser. Do not trust that CA on production clients.

## Shared host with an existing Caddy

Use a root-owned operator checkout at `/srv/calcite/store-src`. Run `sudo sh /srv/calcite/store-src/deploy/store/bootstrap.sh --shared-host` for both initialization and deployment. It uses `/srv/calcite/store-state`, requires an active `calcite.slice` and Docker with the systemd cgroup driver, and does not install packages, change the firewall, or start Docker. Install any missing prerequisites first. Only trusted administrators may have write access to these paths or their parent directories.

Keep `STORE_MODE=shared` and `STORE_PRIVATE=1` in the new state. Choose three free loopback ports in 8200–8299 (defaults: site 8200, directory 8201, media 8202). For the shared public gateway use `STORE_TLS=public`, port 443, and DNS-only A records for the three distinct hostnames. Use the shared checkout and state paths in the key, health, backup and restore commands. With internal TLS in a local test, copy the host Caddy CA to the state's `caddy-root.crt` for health checks.

The operator's `render` command writes `caddy/calcite-store.caddy` and `caddy/allowed-domains` under the state directory. After configuring staging credentials, have the gateway operator add the domain tokens to its TLS ask handler's `@allowed` matcher and install the snippet in its Caddy source and at `/etc/caddy/sites/calcite-store.caddy`. Compare the two before replacing an installed snippet:

~~~sh
sudo diff /etc/caddy/sites/calcite-store.caddy /srv/calcite/store-state/caddy/calcite-store.caddy
~~~

Lines that only the installed one has (`<`) are lost when you replace it. If one was added by hand, stop and keep it. To serve `/api/heartbeat` on the site, set `STORE_HEARTBEAT_UPSTREAM` in `.env` to the address of the service that counts heartbeats, and `render` writes the route. It passes on no client addresses and keeps them out of the access log.

Restrict the snippet to root and the Caddy service. Validate the full host configuration and reload host Caddy. Use Caddy 2.11.7 or newer, which closes a connection whose client takes or sends nothing for a minute. If the gateway's global configuration sets `read_body`, give it at least 10 minutes, as `Caddy-global.template` does, so a slow upload of a large archive gets through. Repeat validation and reload for routing, port or staging-auth changes. When a new revision changes the addresses the staging gate covers, check it out, run `render` with its own `store.calx`, and install and reload the snippet before running the bootstrap, so the new pages are never served without the gate. The Store never edits or reloads the host gateway.

With `STORE_PRIVATE=1`, both `health` and a shared deploy over a running Store check that unauthenticated requests for `/plugins`, `/plugins/..%2Fdocs`, `/forums`, `/nb/forums/1` and `/ru/forums/1` all return HTTP 401. The password check runs before looking up the thread, so no test thread needs to exist. Any other response stops the deploy before the new revision starts. Install the new snippet and reload Caddy before retrying.

Install the new snippet for a public Store too. A forum edit sends both the original and the replacement text, each up to 4,000 Unicode characters. Caddy accepts and buffers up to 64 KiB for `POST /api/v1/forum` and `POST /api/v1/forum/<thread>`. These requests share the directory’s short-request pool of 128 connections. An old snippet can reject valid edits over 16 KiB with HTTP 413.

### Main site and Store on one hostname

For the shared public layout, set `STORE_SITE_HOST=calcitemc.com`, `STORE_LEGACY_SITE_HOST=store.calcitemc.com` and `STORE_BUILD=public`. Set `STORE_PRIVATE=0` to allow public access without the staging password. Leave `STORE_INDEXABLE` unset or set it to `0` to keep Store pages out of search and the sitemap, or set it to `1` to have them in both. With `STORE_PRIVATE=1`, the legacy hostname setting scopes the gate to Store and forum pages (including `/forums`, thread URLs and all ten locale prefixes), the directory browser API and auth paths, in upper or lower case, to Next's `/_next/data/` addresses, and to any address with an encoded slash or backslash in its path. The main site, release routes and the separately authenticated MCP endpoint remain outside the gate. The old hostname redirects GET and HEAD requests at its root and Store pages; it rejects callbacks and other requests rather than forwarding them to the new origin.

Use a **DNS-only** apex A record pointed at the shared VPS and no apex AAAA unless the VPS serves IPv6. On this layout Caddy overwrites the client IP header used for profile upload rate limiting with the direct peer's IP and still caps those uploads at 4 MiB. Do not enable a proxy without changing the trusted client IP configuration. Leave the download, media and unrelated DNS records unchanged.

To redirect another hostname to the site, such as `www.calcitemc.com`, add its DNS-only record first, then set `STORE_WWW_HOST` to it and run the bootstrap again. Every address there redirects for good (301) to the same path and query on `STORE_SITE_HOST`. It gets a certificate of its own, which `health` then checks too. On a shared host, then add its domain token from `caddy/allowed-domains` to the gateway and install the new snippet; `health` fails until both are in. Empty, the default, leaves the hostname out.

Render into a separate checkout/state pair first: rendering also writes the directory's public URL. Add the new apex to the staged TLS allowlist and validate the complete candidate before activation. Probe both names on a private listener using host resolution overrides. At cutover, coordinate the Caddy configuration, apex DNS, directory public URL and GitHub callback `https://calcitemc.com/auth/callback/directory`. Directory sessions remain host-only; old sessions do not carry over. Update the health probe's `monitor.netrc` hostname and verify sign-in and the signed index before retiring the old host's Store routes.

## Forum

**Deploy the new directory with the forum off first.** Leave `STORE_FORUM_MODE` unset or set it to `off` in the state directory's `.env`. This omits the entire `[forum]` table from `directory/config/directory.toml`. The old directory rejects that table, even with `mode = "off"`. A backup can restart the old service after the settings are rendered and before the new binary is in place.

Once the new directory is running and `GET /api/v1/forum/status` returns `{"mode":"off"}`, set `STORE_FORUM_MODE` to `read_only` or `on` and run the bootstrap again in the same deployment mode. It regenerates the settings and restarts the directory. A service restart alone reuses the last rendered file. Both `render` and `deploy` overwrite manual edits to that file. Before rolling back to a directory that predates the forum, render with the forum off again.

If you run the directory without the installer, omit `[forum]` until the new version is running. Then set `mode` under `[forum]` in `directory.toml`, for example `mode = "read_only"`. Restart the directory after changing it.

- `off` is the default, including on upgrades. It removes forum links, plugin discussions and report webhook choices from the site. Forum pages, their share images and API routes other than status return HTTP 404. Existing data stays in the directory.
- `read_only` allows reading and searching. All changes, including moderation and reports, return HTTP 403.
- `on` allows signed-in users to contribute and accounts in `STORE_ADMINS` to moderate.

Check the active mode with `GET /api/v1/forum/status` on the site hostname. It works in every mode, behind the usual password gate on a private Store. For the gateway and publish smoke tests, set `STORE_FORUM_MODE=on` on the disposable test Store before deploying it.

The directory limits each account to 20 changes per minute. For seven days after the first post, an account can post up to 5 times an hour and 20 times a day. After that the limits are 30 an hour and 100 a day. These rolling limits count new threads, comments and replies.

The shared allowance is 20 posts per minute and 200 per hour. First-week contributors can use up to 10 per minute and 100 per hour between them, leaving room for established contributors. Admins retain their personal limits but do not use the shared allowance. Blocking an account frees its shared capacity immediately. Unblocking it counts any recent posts again. The directory returns HTTP 429 with `Retry-After` and distinguishes `forum_full` from a personal `rate_limited` response. These checks do not require IP addresses.

Forum reads run on a separate thread with a read-only catalog connection and a bounded queue. Searches need at least three characters. If the queue fills or a query exceeds its execution budget, retry after the interval in the HTTP 503 response.

To stop abuse, block the account or lock the thread against replies and edits. Hiding a post keeps its text and reports for review. Hiding all posts from an account also hides other people’s replies in threads it started. Admins can restore hidden posts individually.

When the author deletes a post, it disappears from public views and search immediately. A placeholder keeps surviving replies in context. If the post was reported, only admins can still see the report, its snapshot and the author's account. Dismissing the report removes that evidence and its link to the author. An admin deleting a post also erases its reports.

Admins can erase an account's forum history, including posts, votes, saved threads and reports. Even if no posts remain, open **Blocked accounts** and choose **Moderate by GitHub account ID** to block or erase an account. A block stays in effect until an admin lifts it under **Blocked accounts**. While blocked, the account ID is retained to enforce that decision.

With the forum enabled, select **Forum post reported** (`forum.reported`) when adding a destination on the Webhooks tab in Store admin. It is off by default. The event carries the thread and post IDs, report count and plugin ID where applicable. It omits account details, post text and reasons. Sign in as an admin and open **Reports** in the forum to review the reasons and the text as it was reported.

## Update and rollback

Check out the reviewed revision in the operator checkout and run the bootstrap again with the same mode. When `calx-release.env` names another Calx than the one installed at `/opt/calcite-store-calx`, the bootstrap replaces it first. If the download fails, it stops there and the old one stays. For a private Store on a shared host, install the revision's Caddy snippet first if it changed, as described in [Shared host with an existing Caddy](#shared-host-with-an-existing-caddy). The bootstrap builds revision-tagged images, takes and ships an encrypted backup of the current directory, then starts the new revision. The directory creates or migrates SQLite on startup. There is no separate migration command. Never run two directory writers against the same data. Check health and a known signed download. Watch free space under Docker as well as the data directory.

For a site-only rollback, use the previous revision without changing directory data. Catalog migrations are one-way. The directory upgrades an older catalog to its own `CATALOG_FORMAT` one format at a time as it starts, and refuses a catalog in a newer format than its own. There is no downgrade command; do not edit SQLite's `user_version` to bypass the check. To roll back across a catalog format change, restore the pre-upgrade backup to fresh state with the matching revision, not on top of the live directory. Clients that saw a higher signed index sequence will refuse a stale one: before reopening a recovered official directory, reconcile the high-water mark with the offline signing operator. Never erase client rollback state.

### Automatic updates

Set `STORE_DEPLOY_BRANCH=main` in `.env` and run the bootstrap again to have `calcite-store-update.timer` deploy that branch. Every 10 minutes it fetches the branch into the operator checkout. When a file the Store is built from has changed since the live commit, it checks the new commit out and deploys it as the bootstrap does. Those files are `site/`, what the site reads of the rest of the repo (`docs/` except `decisions.md` and `decisions/`, `plugins/`, `bench/`, `cases/`, `rig/differences/`, the top-level `README.md` and `src/server/config.calx`), and what the directory is built from (`src/directory/`, `src/plugin/`, `src/java/`, `src/server/i18n.calx` and `calx.toml`). A change to the rest of `src/` goes out with the next change that counts. Automatic deploy starts are at least 10 minutes apart. Only a change to the directory's files takes a backup before the deploy; the daily backup covers the rest.

After a deploy it probes Next and the signed index, the latter with the probe the bootstrap builds, so an update never runs the branch's code on the host. If the deploy or the probe fails, it checks the live commit out again and starts it. After a deploy that succeeds, it removes the Store's images other than the live and previous revisions', and Docker build cache that hasn't been used for a day. That cache is the host's, not only the Store's.

It deploys nothing, and the service fails until someone runs the bootstrap again, when:

- an update failed;
- the change touches `deploy/store/` (other than `bootstrap_check.calx`, `update_check.calx`, `update_fake.calx`, `smoke.calx` and `secret-files.md`), or `deploy/store/` has changed since the operator tool was built, since the tool, units and templates come from there and only the bootstrap installs them;
- `CATALOG_FORMAT` in `src/plugin/directory_store.calx` changes, since that migration is one-way;
- `.env` has changed since the last deploy, other than `STORE_DEPLOY_BRANCH`;
- the live commit isn't on the branch, or the checkout isn't at the live commit or has local changes.

`health` fails straight after a failed update, and once updates have been held for 3 hours. While an update is deploying, the backup command waits for it for up to 2 hours and the health command for up to 10 minutes. Stop `calcite-store-update.timer` and `calcite-store-health.timer` during maintenance, and leave `STORE_DEPLOY_BRANCH` empty to turn updates off for longer. Logs: `journalctl -u calcite-store-update`. After changing the update command, run `calx deploy/store/update_check.calx`, which goes through these cases with stand-ins for Docker and the network. After changing `bootstrap.sh`, run `calx deploy/store/bootstrap_check.calx`. Both need Linux with unprivileged user namespaces.

### Alerts

`calcite-store-health.timer` runs `health` every 30 minutes. To be told when it fails, set `STORE_ALERT_COMMAND` in `.env` to the absolute path of a program and run the bootstrap again. The program runs as root and gets the site's name and what `health` printed on standard input. It runs at once for each new problem, and again once a day while one lasts. If it fails or takes over a minute, it's run again after the next failed check. A deploy or backup that keeps `health` waiting for over 10 minutes counts as a failure. Keep any address or token it sends to in the program or a file only root can read. When `STORE_ALERT_COMMAND` is empty, a failure only shows in `systemctl --failed` and `journalctl -u calcite-store-health`.

The timer runs on the Store's own host, so it can't tell you when that host is down.

## Backup and restore

The daily timer stops the directory during the local snapshot and restarts it before upload. Run the operator tool with backup to do it manually. Archives contain SQLite, private staging, approved blobs, deployment metadata and directory configuration, including encrypted copies of its credentials. They do not include the root private key, the age identity, Caddy's TLS keys, profile uploads, the rclone and monitor credentials, or `directory/data/store/downloads.key`. The directory makes that key itself and hashes the addresses of downloads with it. Leave it out of any other copy of the state too. A restored directory makes a new one, so downloads from the last 30 days can count once more. So does the first start after an update from a version without the key. Archives such a version made have hashes that addresses can be tried against, and the key too if it ran after a rollback. They go as they expire. Keep the age identity and transport credentials separately. Limit access to plaintext scratch on the VPS and investigate any scratch directory left after a crash before reusing that disk.

Deleting forum data leaves existing backups intact until they expire. Restrict access to local and off-host copies. When restoring, set `STORE_FORUM_MODE=off` in the fresh `.env` before deploying. If the snapshot predates any deletions or account erasures, reapply them with the forum enabled only on an isolated instance. Verify the restored data before reopening the forum.

Use only an archive from the trusted backup destination. Stop the old stack, keep its data aside, and prepare a fresh state directory and .env with init. Point it at the correct project, hosts and backup target. With an authorized copy of the age identity on protected storage, run:

~~~sh
sudo /usr/local/sbin/calcite-store /opt/calcite-store /var/lib/calcite-store restore /absolute/backup.tar.gz.age /absolute/age-identity
~~~

Reinstall the separately stored monitor and transport credentials, run deploy and health, and verify a known release by digest. Use a dedicated destination: each backup deletes the matching archives there that are older than `STORE_BACKUP_KEEP_DAYS`, 14 by default.

The host keeps the newest 10 archives, or as many as `STORE_BACKUP_KEEP_LOCAL` says. After shipping a backup, the tool deletes each older local one whose off-host copy has the same name and size. It keeps the others until they're older than `STORE_BACKUP_KEEP_DAYS`, and names them in the log. To free space on the host, lower `STORE_BACKUP_KEEP_LOCAL`: a lower `STORE_BACKUP_KEEP_DAYS` deletes off-host copies too.

## Signing keys

On the offline root machine, use src/directory/keys.calx new and public for the Ed25519 root. Have the online key holder generate its own key with the same tool and send only its public half to the offline machine. Use keys.calx sign-keys with --directory official, --root, --root-id, --sequence, --dropped, --index-floor and --key ID=PUBLIC_HEX@NOT_AFTER. Keep the root and its dropped-key ledger offline. Install keys.json in directory/config and the online key in directory/config/secrets. Put the root ID and public hex, separated by one space, in trusted-root. Do not put the root private key in any VPS file.

Rotate the online key before its expiry. Sign a new key list using --previous with a higher sequence, deploy the new online key and list together, and check health. For a compromised key, have the root signer drop it and issue a list whose index floor is above every index signed under the old list. Plan official root rotation with the Calcite client pin before deploying it.

## Verified creators and admin MCP

An admin verifies a creator with Verify on the creator's page, or with the admin MCP's `verify_creator`. A verified creator's releases and media are approved and published as they upload; the Verified tab in Store admin lists them and ends a verification. Approving a release in Store admin or over MCP publishes it.

Store admin's MCP tab issues admin keys for `POST /mcp` on the site's hostname: at most three per admin, each shown once and valid for 30 days. A key works only while its account is in STORE_ADMINS, and the directory log records every admin MCP call. Revoke a key there, or end the account's sessions to revoke all of them.

`verify_creator` and `unverify_creator` take the creator's GitHub account number, or the login they last signed in to the store with. A GitHub login can be renamed and then taken by somebody else, so check the account number and login in the answer. A login that several accounts signed in with is refused: use the account number, which `find_plugins` gives.

An admin key can do what its admin can in Store admin, except make, list or revoke admin keys: those are made on the MCP tab alone. Its tools review releases and media, set the featured shelves, verify creators and manage webhooks. They also read what the store keeps about an upload (`get_upload`), a plugin (`get_plugin`) and a creator (`get_creator`). Each tool tells the AI's app whether it only reads, and whether what it does can't be undone.

`force_handover` moves a plugin to another account without its owner's agreement, because the account was lost (`account_lost`), was compromised (`account_compromised`) or acted in bad faith (`bad_faith`). It takes the current owner's account number, and is refused with `changed` when somebody else owns the plugin. Check the account number and login of both accounts in the answer: an account that never signed in to the store has no login there. Another hand-over moves the plugin back, but not what this one removed: its CI repositories, and its images and trailers waiting for review.

`add_webhook` and `rotate_webhook_secret` give the webhook's secret once, in their answer, so it ends up in the AI's conversation. Use the Webhooks tab when it shouldn't.

## Featured shelves

The Featured page in Store admin sets the shelves and the event on the store's front page. A shelf takes plugins and mod ports together. It needs one title, and its translations are optional.

Over MCP, `find_plugins` finds published plugins by name, creator or ID, `get_featured` reads what's set, and `set_featured` replaces all of it. `set_featured` takes the `set_at` that `get_featured` gave, and is refused with `changed` when somebody has set the shelves since. Read them again before trying once more. The Featured page is refused in the same way: use Refresh, which drops what isn't saved.

## CI uploads

The directory takes uploads from the `publish-plugin.yml` workflow only once `.env` has all three of these, followed by a deploy:

- `STORE_CI_AUDIENCE`: the audience the workflow's GitHub OIDC tokens must name.
- `STORE_CI_WORKFLOW_REF`: the reviewed tag publishers call the workflow at, such as `refs/tags/publish-plugin-v1`.
- `STORE_CI_WORKFLOW_SHA`: that tag's full commit SHA.

## Takedowns and launch

- An image or a release taken down while its storage is away is off the store at once. Its file is removed later: the directory tries again within a minute, then less often, up to an hour apart, and whenever it starts. Each of those tries that fails is in its log as `removing a public file, to be tried again`.
- After a takedown or a revoke, purge the affected public media URLs in any CDN. The directory's log has a line with the address of each image or trailer an admin takes down, and of each one a plugin showed when its last public release is revoked or taken down. Do not cache previews or shared bundle downloads. Caddy allows up to 50 MiB for trailer uploads and 8 MiB for image uploads; the directory also enforces each media kind's limit. A request to `/mcp` can be up to 69,921,452 bytes, which fits a 50 MiB bundle or trailer in base64. Verify trailer range playback through the media hostname.
- Whenever the directory starts, look in its log for `the process that takes an image in`. If it `can reach` something, the kernel can't confine it: images are taken in all the same, and Linux 6.7 or later with Landlock solves it.
- If it `didn't start: can't confine it`, image uploads get 503. The directory needs a `/tmp` it can write to, with space and inodes left. An uploaded image can cause this too, so keep the log and look at the last uploads before you restart it.
- Verify the real production OAuth callback, TLS, publisher workflow audience and reviewed ref/SHA, off-host restore and signed downloads. Follow the [official root key procedure](store-official-root.md) and pin the real official root in the Calcite client before advertising its default download origin.
- Set `STORE_BUILD=public` to include the Store, Studio and Admin without the internal brand and component pages. Verify that build and move the official directory to its own clean data and keys. Set `STORE_PRIVATE=0` when public access is approved. Set `STORE_INDEXABLE=1` only when indexing is approved, then redeploy to rebuild the site. Run health and the publish/download check again.
