# Control Center

<img src="plugin/icon.png" width="96" alt="A small purple pixel robot ringing a bell">

One page that shows every Claude thread across all of your projects, grouped by what it needs from you. A small plugin feeds it with no model calls, so keeping it up to date uses no tokens.

Current version: 1.3 (plugin 0.7.0). See [CHANGELOG.md](CHANGELOG.md) and [ROADMAP.md](ROADMAP.md).

## What it does

- Groups threads into Waiting on you, Working, Waiting on a build, Ready for review, Failed or stopped, Idle and Resolved, each acted out by a small pixel robot.
- Links to the newest file to install and test, such as an APK.
- Renames threads, here and in Claude.
- Shows the 5-hour and weekly usage limits with a forecast.
- Alerts, snooze, dragging cards between statuses, a day view, project icons, light and dark, and an accent colour.

## What is here

- `page/index.html`: the page, a single file that runs as a Claude artifact with a database.
- `plugin/`: Control Center Dashboard (`control-center-sync`), a Claude Code plugin. Each project's threads report their own status to the page's database.

The page and the plugin have separate version numbers. Most changes only touch the page.

## Setting it up

1. Publish `page/index.html` as a private Claude artifact that declares the `db` capability, with reading and writing limited to the owner.
2. Keep its title as `Control Center`: the plugin finds it by that name among your own artifacts.
3. On claude.ai, open Customize > Plugins, choose Add > Add marketplace, and enter `TDMulholl/Control-Center`. Turn on Sync automatically, then add Control Center Dashboard. Threads started after that load it.

In a terminal: `/plugin install control-center-sync --marketplace TDMulholl/Control-Center`

## Checking the plugin

```
claude plugin validate plugin
claude plugin test plugin
```

## Privacy

Thread titles and messages are stored only in your own artifact's database. None are in this repository.
