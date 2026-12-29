# control-center-sync

Reports a Claude project's threads to the private Control Center page. It uses the project's own tools and makes no model calls, so it uses no tokens. Outside a project it does nothing.

What it saves for each open thread: title, state, last activity, and the newest checklist, open question, request and reply as written (cut to length). For a working thread it adds a line on what it is doing now, and for a failed or stopped one how its last turn ended. The page works out what to show, so most changes need no new plugin version.

It also saves a usage reading at most once a minute: the account's 5-hour and weekly limits, and the running thread's own token totals. The page works out the pace and forecast from these.

When it reports:
- when a thread starts or finishes a turn, and when it updates its checklist
- every 5 minutes, for an hour after a thread's last turn
- when Sync now is pressed on the page (checked every 15 seconds in that same hour)

The plugin finds the page by its title, `Control Center`, among your own artifacts.

## Install

```
/plugin install control-center-sync --marketplace TDMulholl/Control-Center
```
