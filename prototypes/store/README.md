# Plugin store design reference

The first approved design for the plugin store pages, kept as a working
prototype. The site's pages were built from it and have been redesigned since.
Its catalogue, creators, download counts and analytics are invented sample data.

Open it with:

```sh
calx serve prototypes/store --bind 127.0.0.1 --port 8460
```

Then visit [Store](http://127.0.0.1:8460/) or [Studio](http://127.0.0.1:8460/#/studio).
`a/` and `b/` are earlier layout variants, and `c/` redirects to the Store.

Not included:

- The sample screenshots and trailer, which are third-party images not cleared
  for this repository. Galleries show missing images.
- The local publishing service. The Studio publishing, review and webhook
  screens stop at their connect form. It was a stand-in and is not how the
  directory publishes builds.

## Check the proposed plugin credits

Open [Pillow Ferry](http://127.0.0.1:8460/#/plugins/pillowferry) at desktop and
phone widths. Thimble Tram should appear first as the publisher, followed by
Fern Clerk and Kitewharf. Each name and avatar should link to that creator's
profile. Switching releases should keep all three links and one download count.

Compare [Mothmail](http://127.0.0.1:8460/#/plugins/mothmail), which should still
show just Thimble Tram. Credits only affect the plugin page. The publisher
still manages the project in Studio.

## Licenses

| Files | License |
| --- | --- |
| `Bricolage.woff2` | SIL Open Font License 1.1, `OFL-BricolageGrotesque.txt` |
| `DMMono-Regular.ttf` | SIL Open Font License 1.1, `OFL-DMMono.txt` |
| `vendor/marked-18.4.1.js` | MIT, `vendor/marked-LICENSE.txt` |
| `vendor/purify-3.5.1.js` | Apache 2.0 or MPL 2.0, `vendor/purify-LICENSE.txt` |
