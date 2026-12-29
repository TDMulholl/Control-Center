# Control Center

One page that shows every Claude thread across all of your projects, grouped by what it needs from you. A small plugin feeds it with no model calls, so keeping it up to date uses no tokens.

Current version: 1.2.1 (plugin 0.6.1). See [CHANGELOG.md](CHANGELOG.md) and [ROADMAP.md](ROADMAP.md).

## What is here

- `page/index.html`: the page, a single file that runs as a Claude artifact with a database.
- `plugin/`: `control-center-sync`, a Claude Code plugin. Each project's threads report their own status to the page's database.

The page and the plugin have separate version numbers. Most changes only touch the page.

## Setting it up

1. Publish `page/index.html` as a private Claude artifact that declares the `db` capability, with reading and writing limited to the owner.
2. Keep its title as `Control Center`: the plugin finds it by that name among your own artifacts.
3. On claude.ai, open Customize > Plugins, choose Add > Add marketplace, and enter `TDMulholl/Control-Center`. Turn on Sync automatically, then add `control-center-sync`. Threads started after that load it.

In a terminal: `/plugin install control-center-sync --marketplace TDMulholl/Control-Center`

## Checking the plugin

```
claude plugin validate plugin
claude plugin test plugin
```

## Privacy

Thread titles and messages are stored only in your own artifact's database. None are in this repository.
