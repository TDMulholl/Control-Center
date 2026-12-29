# Control Center Dashboard

<img src="icon.png" width="96" alt="A small purple pixel robot ringing a bell">

Feeds the Control Center page, which shows every Claude thread across your projects by status. The plugin uses the project's own tools and makes no model calls, so it uses no tokens. Outside a project it does nothing.

Version 0.7.0. The internal name is `control-center-sync` and never changes, because installs depend on it.

## Install

On claude.ai: Customize > Plugins > Add > Add marketplace, enter `TDMulholl/Control-Center`, turn on Sync automatically, then add Control Center Dashboard.

In a terminal:

```
/plugin install control-center-sync --marketplace TDMulholl/Control-Center
```

It needs the Control Center page: an artifact of yours titled `Control Center`. It finds the page by that title.

## What it saves

Everything goes to your own page's database.

- For each open thread: title, state, last activity, and the newest checklist, open question, request and reply as written (cut to length).
- The newest link to a file you can install or try, such as an APK.
- For a working thread, what it is doing now. For a failed or stopped one, how its last turn ended.
- At most once a minute, a usage reading: the account's 5-hour and weekly limits, and the running thread's token totals.

## What it changes

When you rename a thread on the page, the plugin in that thread gives it the new name in Claude. Claude refuses this for a thread you named yourself in Claude. The page then shows that the new name applies only there.

## When it runs

- When a thread starts or finishes a turn, and when it updates its checklist.
- Every 5 minutes, for an hour after a thread's last turn.
- When you press Sync now or rename a thread on the page (checked every 15 seconds in that same hour).
