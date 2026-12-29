# Control Center Dashboard

Creates and feeds the Control Center page, which shows every Claude thread across your projects by status. The plugin uses the project's own tools and makes no model calls, so it uses no tokens. Outside a project it does nothing.

Version 0.8.0. The internal name is `control-center-sync` and never changes, because installs depend on it.

## Install

On claude.ai: Customize > Plugins > Add > Add marketplace, enter `TDMulholl/Control-Center`, turn on Sync automatically, then add Control Center Dashboard.

In a terminal:

```
/plugin install control-center-sync --marketplace TDMulholl/Control-Center
```

## Get the dashboard

1. Install the plugin as above.
2. Start a new thread in any Claude project and send it a message.
3. After about half a minute, open your artifacts on claude.ai and open **Control Center**. The plugin creates it the first time, private to you.
4. To keep it at hand, pin it to the sidebar.

Each project appears on the page once a new thread has run there with the plugin.

- **Keep the title** `Control Center`. The plugin finds the page by it, and creates a new one if no page of yours has that title.
- **If you delete the page**, the plugin does not create it again while Claude still lists it as deleted.
- **To update the page**, ask Claude in a thread: "Update my Control Center artifact with plugin/page/index.html from github.com/TDMulholl/Control-Center". Your settings are kept. The plugin updates itself, but it does not change a page that exists.
- **To set it up by hand**, publish `page/index.html` as a private artifact titled `Control Center` that declares the `db` capability, with reading and writing limited to the owner.

## What it saves

Everything goes to your own page's database.

- For each open thread: title, state, last activity, and the newest checklist, open question, request and reply as written (cut to length).
- The newest link to a file you can install or try, such as an APK.
- For a working thread, what it is doing now. For a failed or stopped one, how its last turn ended.
- At most once a minute, a usage reading: the account's 5-hour and weekly limits, and the running thread's token totals.

## What it changes

When you rename a thread on the page, the plugin in that thread gives it the new name in Claude. Claude refuses this for a thread you named yourself in Claude. The page then shows that the new name applies only there.

When you move a card into or out of Resolved, the plugin in that thread resolves or reopens it in Claude. This is the only status Claude lets a thread change. Other moves show only on the page. If the thread is no longer running, the page says that the move applies only there.

## When it runs

- When a thread starts or finishes a turn, and when it updates its checklist.
- Every 5 minutes, for an hour after a thread's last turn.
- When you press Sync now, rename a thread or move a card on the page (checked every 15 seconds in that same hour, then every 5 minutes for up to 12 hours, while the thread's machine is up).
