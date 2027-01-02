# Control Center Dashboard

Creates and feeds the Control Center page, which shows every Claude thread across your projects by status. The plugin uses the project's own tools and makes no model calls, so keeping the page up to date uses no tokens. Outside a project it does nothing.

Version 0.49.0. The internal name is `control-center-sync` and never changes, because installs depend on it.

## Install

On claude.ai, for the threads in your projects:

1. Open **Customize**, then **Plugins**. Press **Add**, then **Add marketplace**.
2. Choose to add from a repository and enter `TDMulholl/Control-Center`. The repository is public, so you don't need to connect GitHub.
3. Turn on **Sync automatically**, so that new versions arrive by themselves.
4. In the list of plugins, select **Control Center Dashboard**, then press **Add**.

In a terminal, for Claude Code on that computer:

```
claude plugin install control-center-sync --marketplace TDMulholl/Control-Center
```

A plugin installed in a terminal stays on that computer. It is not added to your claude.ai account, so the threads in your projects need the claude.ai steps. The other way round works: Claude Code gets the plugins of the claude.ai account you sign in with.

**To update or remove it:** on claude.ai, open Manage Marketplace and select **Check for updates** in the Control-Center menu, or open the plugin and select **Remove** in its menu. In a terminal, use `claude plugin update` or `claude plugin uninstall`, then `control-center-sync@control-center`. Your page stays in your artifacts until you delete it.

## Get the dashboard

1. Install the plugin as above.
2. Start a new thread in any Claude project and send it a message.
3. After about half a minute, open your artifacts on claude.ai and open **Control Center**. The plugin creates it the first time, private to you.
4. To keep it at hand, pin it to the sidebar.

Each project appears on the page once a new thread has run there with the plugin.

- **Keep the title** `Control Center`. The plugin finds the page by it, and creates a new one if no page of yours has that title.
- **If you delete the page**, the plugin does not create it again while Claude still lists it as deleted.
- **The page updates itself.** When a thread runs with a plugin that ships a newer page, the plugin replaces yours. Your settings are in the page's database and stay. Plugins before 0.9.4 could not replace a page this large, so page 1.6 and later need 0.9.4 or newer. It leaves the page alone if you share it with anyone, or if you changed the version in its footer.
- **To set it up by hand**, publish `page/index.html` as a private artifact titled `Control Center` that declares the `db` capability, with reading and writing limited to the owner.

## Versions

An update takes two steps:

1. **Your claude.ai account gets the new version.** With Sync automatically on, releases arrive by themselves: they are merged pull requests, which claude.ai picks up. In testing one arrived about a minute after the merge. If one does not arrive, open Manage Marketplace, select Check for updates in the Control-Center menu, then Update on the plugin's page. There are open reports of sync missing changes pushed straight to the branch: https://github.com/anthropics/claude-code/issues/93825
2. **Each thread loads it when its cloud machine next starts.** New threads have it at once. For a running thread, Claude decides when to stop the machine. In testing one restarted after 20 quiet minutes, and another was still running after an hour. You do not need a new thread, but the old version can stay for hours.

Until then, several versions can run in one project at the same time. The footer of the page says whether all projects are up to date or how many are behind. Press it to see the newest version in each project and the threads still running an older one. Older threads still report their status correctly, but miss newer features.

## How the page sorts threads

The statuses are in this order, mostly by how much they need you: Waiting on you, Failed or stopped, Ready for review, Working, Waiting for release, Waiting on testing, Analysis, Idle, Snoozed and Resolved. The sections, the numbers at the top, the bar for dragging and the Move to list all use this order. Sparks come before them.

Failed is in the numbers at the top only while a thread in any project has failed, so the others have more room. It slides in when one fails, and out once its robot has left. A search or a project filter does not move the row, so with one on, Failed can show 0.

- **Failed or stopped**: the last turn failed, its cloud machine stopped, or Claude's limit for tasks at the same time kept it from starting. Claude still calls that last kind working. While the plugin can [try again by itself](#claudes-limit-on-tasks-at-the-same-time), such a thread is under Working instead. So is one that [a usage limit paused](#when-a-usage-limit-is-reached). It leaves Failed when you send your message again. A thread that hit the limit before you wrote anything to it is then under Waiting on you.
- **Ready for review**: the last reply gives you something to check (a file, a link, finished work) or asks you for something. A thread that Claude calls blocked is here too when its reply opens with "ready for review" and asks you nothing.
- **Waiting for release**: the last reply has a line, or a sentence in its first paragraph, that starts with "Waiting for build" or "Waiting for release", or says that the work still waits for release, and asks you nothing. The plugin remembers it, at no tokens, so the thread stays here when it answers you later. It leaves when new work starts in it (a checklist with open steps), when it says that the work was merged or released, when its batch goes live, or when Claude needs you to go on. The number at the top shows only while a thread has this status.
- **Working**: Claude is active, or the thread is waiting on a build. Build threads come after the active ones, in teal, with "Waiting on a build" and the time on the card. A thread counts as waiting on a build when the last reply says a job is running now, or a checklist step is still open. A promise such as "I'll merge it once the tests pass" is not enough by itself. A thread you [handed to Claude](#handing-off-to-claude) is here too.
- **Waiting on testing**: a version has changes for you to test. [How it works](#waiting-on-testing). The number at the top shows only while there is one.
- **Analysis**: an assessment or analysis came back with something for you to go through and decide on. [How it works](#analysis). The number at the top shows only while a thread has this status.
- **Idle**: the last reply needs nothing from you. The header shows how many new replies arrived since you last opened it.
- **Analysis, Idle and Resolved stay closed** until you open them. A thread that newly arrives under Analysis opens that section.

The page judges this from the wording, so it can be wrong. Press and hold the robot on a card, then drop it on the right section. The other sections close to one row while you hold it, and everything opens again as it was after. With a mouse you can also drag the rest of the card, onto a section or the bar at the bottom.

### The order of the cards

A version that only waits for your yes to release it is always first in its section, also when you put the section in your own order. That is a version whose checks are all answered, or a thread that asks you whether to release. One with checks left, or with a problem to fix first, is not.

After that, in every section the urgent threads come first, whether their cloud machine is on or off: waiting over 24 hours, stopped by the task limit, or a handoff that Claude did not get or has not started. Then come the threads whose machine is on, the ones with a [lit pad](#whether-a-machine-is-on), and then the rest. Each of these parts is in this order:

| Status | From top to bottom |
| --- | --- |
| Waiting on you | Waiting over 24 hours, longest first. Then the most progress first. Not started last |
| Failed or stopped | Stopped by the task limit, longest wait first. Then steps left, the most progress first. Then no checklist. Every step done last |
| Ready for review | Replies that ask you for something, files to install, then the rest, each with the longest wait first. Not started last |
| Waiting for release | Threads that are in no batch yet, then the longest wait |
| Working | Builds over 2 hours and handed-off threads that Claude has not started. Then active threads, the most progress first, and those without a checklist. Then other builds, longest first, then threads that wait for room. Not started last |
| Waiting on testing | Versions that are not live yet, then the longest wait |
| Analysis | The longest wait first |
| Idle | New replies, then something outstanding, then the rest. Not started last |
| Snoozed | The first to wake |
| Resolved | The latest resolved |

Where two cards are equal, the one with the latest activity comes first. Progress is the share of steps done, and a checklist finished for an earlier request does not count. "Not started" means that Claude's only word so far is that nothing has started. A build over 2 hours can be below other threads when its machine is off. The page goes by what the pad shows, so a machine that is on without a recent report counts as off. A card also moves when its machine turns on or off, or when the last report that it is on is over 15 minutes old. Cards keep their places while you point at their list, or while a card's actions are open.

### Your own order

Put the threads of any status in your own order. It is saved for all your devices and uses no tokens.

- **With a mouse**, drag a card. A line between the cards shows where it lands.
- **By touch**, hold the robot. The cards of its section close to rows, and a dashed row that says "Lands here" goes along with your finger. Near the top or bottom of the screen the page scrolls. Holding the robot with a mouse does the same.
- **Without dragging**, choose Move up or Move down in Move to (on a phone, behind the "..." button).
- Escape, or dropping it outside the sections, changes nothing.
- The first time you do this in a section, a message offers Undo, and a line at the end of the section says that it is in your own order. **Back to automatic order** there ends it.
- A thread that is new to the section goes where the automatic order has it among yours. One that leaves and comes back gets its old place. Threads that a search or a filter hides keep theirs.
- Your order comes before urgency, so a thread that has waited over 24 hours doesn't move up by itself in such a section.

### The top of the page

**Sparks** and **Threads** are two tabs in the header, and they stay there while you scroll. Pressing the tab that is open goes to the top of its page. In a window up to 1,000 pixels wide, Reports, Guide and Options beside them are pictures only, to leave room for your projects. On a phone the tabs have a line of their own.

The status numbers, the usage limits, Next and the search line are one block under the header, always as wide as the page. Each part is always one line: a narrow window shortens the words, or shows only the pictures.

- **The numbers** lead to their section. Their colours are the floor that the robots run along when a thread changes status.
- **The line of limits** says whether each limit lasts, and how many agents are on. Click it for the forecast, or **Release agents** at its end for the list.
- **[Next](#next)** names the thread that needs you most. Unlike the numbers and the limits, it scrolls away with the page.
- **The button bar** (search, projects, Powered on, Compact view, Add spark and Select several) stays under the numbers and the limits while you scroll. The robot room and the title scroll away above them, and the tabs stay. A checklist you picked up into the room keeps the room in sight. In a window up to 500 pixels high the bar scrolls away.
- **The search line** has the search box, the project filter, Powered on only, Compact view, Add spark and Select several.
- **Add spark** saves something to work on later without leaving the page. It opens the same speech bubble as the Sparks page, under the button, with your threads still in sight. Type and press Enter, and it waits in [Sparks](#sparks). It uses no tokens.
  - You can set its project, category, priority, level and skill first, add screenshots, or press **Start** or **Hand off** at once. Nothing is saved until you press one of those or **Add spark**.
  - Drag it by the six dots or by its bar. With the keyboard, the arrow keys move it while the six dots are selected. It opens under the button again the next time.
  - By touch it opens at the top of the screen, so that the keyboard doesn't cover the words. If you dragged it lower, it comes up while you type and goes back afterwards. Folding or unfolding the phone puts it back at the top.
  - Closing it keeps what you wrote on this device, also when the page closes.
- **The project buttons** say how old a project's last report is, once that is over 15 minutes. Grey means that nothing was running, amber that a thread was working, so its status may be wrong, and red that the last reports failed. Point at one for the whole sentence, or open the list of projects at the bottom of the page.
- **Their order** is by last use: the project you wrote in, or opened from this page, comes first. They don't move while you point at them. Under Options you can set your own order instead.
- **Reports, Guide and Options** are at the end of the row of projects. "Turn on sound" shows beside them only while the browser blocks sound.
- **Full screen** is beside them on a phone or tablet. It hides the bars of the browser and the phone; press it again, or go back, to leave. It works in a browser that allows it, such as Chrome on Android, and elsewhere there is no button. Opening another app or tab, or a new version of the page, can end it, so press it again when you are back.

### Next

The line under the usage limits names one thread, its status and what it wants from you. On a phone, which has no line of limits, it is under the numbers. It uses no tokens.

- **Next** opens that thread in Claude. The line then holds the one after it. For a version to test it goes to the checklist on the page instead.
- **A press anywhere else on the line** goes to the thread's card: the page glides there, the card stops right under the rows that stay in view, zooms and shakes for a moment, and has an outline for two seconds. "Card movement" under Options, in Robots and fun, makes that gentler or turns it off. The line keeps its thread. A closed section opens, and a search or filter that hides the card is cleared. With "Less motion", or while the robots are paused, the page jumps there at once.
- **Skip** passes over a thread. One that you opened or skipped comes round again after the others, or as soon as something new happens in it. The page forgets this when you open it again.
- The order is that of "While you wait", under [When a usage limit is reached](#when-a-usage-limit-is-reached): a version that waits for your yes to release it, then what is urgent, then the quickest for you. After two quick ones in a row it offers the one that waited longest, unless something is urgent. Skip that one and the quick ones go on. Sparks, snoozed threads and threads that wait for release are left out. Search, the project filter and "Powered on only" don't change it.

- The tag and the button have the colour of the thread's status. In a narrow window the tag shows the short name. While a usage limit is reached, "While you wait" takes its place.
- **How many are left** is at the left end, and the strip along the lower edge has one piece for each in the colour of its status. Skip doesn't change them.
- **Clear the board**, a game feature: a green piece, and a number beside Skip, for each time you cleared a thread today, by answering it, marking it reviewed or done, testing it or closing it. When you clear the last one, the line says "All clear" with confetti. If Claude went on by itself, it stays quiet.
- In the robot room hangs a flag in the robot's colour for each one you cleared today, with an empty place for each that is left. A day starts with an empty line. This needs the tall header, so not on a phone.
- When the last is cleared, the robot room celebrates for 4.5 seconds, without sound. One of four is picked at random: the flag line waves, the robots float without gravity, a cake rolls in with a candle for each thread you cleared, or an airship drops a parachute for each. All but the flag line also play on a phone. Each has a switch and a Play button under Options, in Robots and fun at Celebrations, and is in the animation library.
- The confetti and the celebrations of the room follow the switches for Celebrations and Game features. With Game features off the number, the strip and the order stay.

Known limits: the finish plays only on the open page. What is quick is a guess from the kind of question and the length of the reply, so a hard question can come before an easy one.

### Play while you wait

Two small toys in the robots' room. **Play** is at the right of "Nothing needs you now", and shows only while no thread needs you, at least one works and robots may move. It never asks you to play.

- **Dominoes:** swipe along the floor to stand them up, as high as your finger. Press the gold one. The row falls, and each domino plays its height as a note. At a gap it stops, and the row stands up again.
- **Ball:** throw it, or press where it should go. The robots pass it on.
- **Play** opens the toy you used last. While one is open, the line says what to do, and the button at its right swaps to the other.
- **Closing:** the X, Escape, or a minute without a press. When a thread needs you, the toy fades away without a sound, and the line shows that thread. It also closes when you leave the page.
- **Keyboard:** the arrow keys, Space and Delete play the dominoes, and the arrow keys push the ball.
- **Sounds** follow the Alerts switch, its volume and your quiet hours.
- Nothing is counted or saved, and it uses no tokens. The dominoes stay as you left them until you open the page again.
- "Game features" under Options turns it off.

Known limits: while a toy is open, pressing a robot or the plan sign does nothing. On a phone the X covers part of the plan sign.

### Only the threads that are powered on

"Powered on only", in the search line, shows just the threads whose agent is powered on: the ones with a [lit pad](#whether-a-machine-is-on). It uses no tokens. Press it again, or "Show all threads", to bring the rest back.

- A line above the cards says how many threads show, and how many hidden ones wait on you, failed or are ready for review. It also says when a main chat is on, because main chats have no card.
- The numbers and the robots at the top follow it, as they do with a search. It works together with the search and the project filter. Alerts and the number in the browser tab still cover every thread.
- All sections are open meanwhile, also Idle, Snoozed and Resolved. Afterwards they are open or closed as they were.
- A card whose agent powers off leaves, but not while you point at it, have its actions open or have it selected.
- It stays on when the page reloads, and is off when you open the page anew.

When a thread changes status, its robot carries it along the top of the numbers with a light under it, and the numbers change as it leaves and lands. At most three robots travel at a time. They stay home while robots are paused, or when you have scrolled down. Moves made while the page is out of sight are played when you come back to it, the last three at most.

The header shows the robot of every active thread, as many as fit, with the waiting and failed ones first. Point at one, or tap it, for a label with its name, thread and status. Clicking the label goes to its card. Flags go up when no thread in any project is waiting or failed. With Clear the board on, a flag for each thread you cleared today hangs there instead, see [Next](#next).

Two screens in the header show how much of the 5-hour and weekly limits is used. They turn red at 90%, or when the current pace would run out before the reset. When your Claude plan changes and the limits start over, only readings since then count. For the first day the weekly forecast then says "Learning your pace", unless the limit would run out soon. Wide pages also have a line of limits under the status numbers. It says whether each limit lasts until its reset or when it runs out, in red if it runs out first. Click it for the forecast: the times, the pace, a link to Token use, and "Change", which sets how far back the pace is measured. In a narrow window the answer is shorter, such as "Out in 53 min". Phones show the screens only, in a strip under the title.

The small dish beside the title starts a sync: every awake thread reports its status within about 15 seconds, instead of within 5 minutes. It sends waves until all projects have answered, half a minute at most, and a message says how many did. A project without an awake thread can't answer. The page also updates by itself, so you seldom need it. It uses no tokens.

A sign beside them names your Claude plan: Free, Pro, Max, Ultra, Team or Enterprise. The page can't read it from Claude, so press the sign to pick it, and again if you change plans. It is under Options > Limits too. It uses no tokens.

The numbers and the line of limits stay under the header while you scroll. Click the line there to see the forecast over the cards, and again to close it. Whether it is open at the top of the page is remembered separately. On the main page the tabs, the numbers, the limits and the button bar take about 230 pixels of the height. A phone on its side, or a window up to 500 pixels high, keeps only the tabs in sight there, and the whole header on the Sparks page. An unfolded phone held sideways gets the same low header, 135 pixels instead of 215, and keeps the numbers and the limits in sight. By touch the numbers sit right against the header.

The Sparks page has the same line of limits, and its own bar joined to it: search, the lists of projects, categories and order, **Group**, **Select several**, **Started** and **Done?**. A button that is on is white, and so is a list that leaves sparks out. Choose "All" in that list to end its filter. In a narrow window the buttons are pictures only, and on a phone the lists have a line of their own. The bar stays in view while you scroll. When you search or filter from further down, the page goes to the first result. It scrolls away where less than 200 pixels would be left for sparks, such as in a low window, or on a phone while sparks are selected.

- The list of projects shows all of them or one. How many sparks wait is the first of the numbers, and each project's box has its own.
- **Started** shows the sparks that became threads. Press it again to go back. The rest of the bar is off meanwhile.

On a phone, the search line has the search box and four buttons without words. It has no list of projects: type a project's name to see only its threads. A plug with the number of agents that are on, Reports, the guide and Options are at the end of the row of projects. Snooze, Move to, Mark reviewed, Undo move and Wake now are behind the "..." button on each card, and one card is open at a time. Escape closes it on a keyboard.

"Animation library" in the footer of the page shows every status animation, trick, trip and alert sound, the robots of sparks and of the getaways, the auras, the power pad and the celebrations of the robot room. What has turned up by itself is there too, with "New" for a week. Play all steps through them, and each can be paused, slowed down or shown on another robot. "Robots use this" switches a status animation, trick, trip, celebration, toy, getaway or the aura of a model off for every device. Each status, category of sparks and kind of getaway keeps at least one. A switch for a getaway driver is also the one for its ride. The power pad has no switch. Scenes that fill the page or the header, such as the truck driving off, are not in the library.

"Reports" opens a page with a small screen for each report: a picture of its data, its name and a figure. Press one to see that report below. The button opens the report you used last, and "Activity" the first time: what happened today, hour by hour, with earlier days behind "Previous day".

"Token use", in Reports, shows where your tokens go: for the current 5-hour window, today, 7 days or 30 days, as a share of the limit, tokens or dollars at list price. Break it down by any two of thread or main chat, project, model, effort, skill, plugin, connector, subagent and token type, press a row for its parts, and "Show only this" to look closer. It also shows what could be avoided: conversations read again after an hour's break, and very long ones.

- It costs no tokens. The plugin adds up what Claude's own record of each thread says, on the thread's machine, and saves only sums for each hour. The page reads them once you open "Token use".
- It starts on the day the plugin arrives. Earlier use can't be added, and threads on an older plugin are missing.
- The share of the limit is an estimate. The page works it out from your own limit readings, so it also follows a change of plan by itself. Until the limit has risen by 10 points while threads ran, it shows dollars instead.
- A skill counts all work after it was loaded, until the next one. For main chats Claude gives only totals: no skills, plugins or connectors, and the hour is approximate.
- "Not tracked" is what the limit rose by beyond that, such as chats outside projects.
- Prices are part of the page. A model that is newer than your page shows tokens, but no dollars, until the next release.

"Page storage", in Reports, shows what fills the 100 MB that Claude gives this page, and when it is full at the pace of the last 7 days. Tick what can go and how old it has to be: usage readings, token use, activity, started sparks whose thread is resolved, checklists of versions that are live, screenshots no spark uses, and projects that no longer report. "Free up space" then lists what goes and what you lose, and deletes nothing before your yes.

- Usage readings are safe to let go: each day's development time is saved first, and the forecast needs only the last 15 days.
- Settings, waiting sparks, sparks of threads that aren't resolved, current projects and the last 15 days of readings are never offered.
- There is no Undo on the page. Your [backups](#backups) keep what was deleted for about a month, except screenshots. Quiet projects are not in it either, but come back by themselves. Without a backup of the last 7 days it asks once more.
- Nothing is deleted by itself. From 80% full, the main page shows a line that leads here.
- It costs no tokens.

"Known limitations", in Reports and in the footer, lists what the page can't do or gets wrong, most severe first, with what you can do about each. Search it, sort it by severity, date or area, or show one area. The same list is in [LIMITATIONS.md](../LIMITATIONS.md). A thread that works on Control Center itself can also save one to the page's data, where it shows at once as "New".

"Originality Report", in Reports, shows whose idea each change in Control Center was, yours or Claude's, by version, with the reason and your own correction where you disagree. It also shows how many of Claude's suggestions you turned down. A thread that works on Control Center saves the entries to your page's private data. Without any, as after a normal install, the report isn't listed. Opening it and correcting it use no tokens.

### The guide

"Guide", left of Options, explains how to use the page: 54 topics, by what you want to do. Type what you want in its search box, or start with "Worth seeing". On a phone only the open book shows.

- **Show me** goes to the real button, puts a ring around it and keeps the steps beside it. You can use the page meanwhile. Escape, or "Back to guide", returns to the topic you were reading.
- It never opens a closed section for you. It points at the section, then at the button once you open it. If nothing on your page has the button at the moment, it says so.
- **New** marks topics that came with the version you have.

Opening it uses no tokens and saves nothing. It can only point at what is on your page now, it describes the version in the page's footer, and it is in English only. Its button names are checked before each release, but an explanation can still be wrong.

### Not set up

Some parts don't work fully until you answer something. The first time you use the page, a popup asks for all of it at once:

| Setting | Without it | Change it later |
| --- | --- | --- |
| Hold finished work, for each project | Threads may release their work one by one, which takes more tokens | Options > Projects |
| Backups on your computer | Backups are only in your Claude account | Options > Backup |
| Your Claude plan | The sign in the header shows a question mark | Options > Limits |

Press Done to save your answers, or Not now. It doesn't open again, except once for a setting that is new. What is left shows as an amber number on the Options button, and on top of the options, where you can answer it. Once it is set up, it leaves the top and stays in its own section. A message names that section, and **Show** takes you there. "Leave off" is an answer too. A backup that worked and then stopped is marked "Needs fixing". It uses no tokens.

The page shows only what it can read. It can't tell whether the plugin updates by itself, or that a project has no plugin. The backup app can't be installed from a phone. That it is installed reaches the page through a thread that is awake: seconds after you come back from the backups and press anything on the page, or within about 5 minutes. While no thread is awake, it stays marked as not set up.

### Options

"Options", at the end of the row of projects, opens one page with nine sections. Each is one line that says what is set, and opens when you press it. Details, such as the sounds and the celebrations, fold inside their section behind Show. A change is saved at once, for all your devices.

| Section | What you can set |
| --- | --- |
| Alerts | Whether they are on, the sound of each, volume, quiet hours, repeats, a message when a usage limit passes a percentage (80% at first), how long messages stay, and the count in the page title |
| Projects | The order of the buttons (last used or your own), and for each project its icon, **Show** (its button is in the header), **Alerts** and **Hold** (finished work waits for one release). Also projects without the plugin |
| Suggested project settings | Nothing is set here. It has texts that help any project, to [copy into its instructions](#suggested-project-settings) |
| Threads | Which sections open when a thread arrives, when a morning snooze ends, which ways to test a version you have (**Start testing**, off at first, and **Pick up the checklist**), whether the plugin makes room by itself, whether [code changes](#code-changes) show on the page, and how much of a long reply is read |
| Sparks | How levels are suggested, the model and effort of each level, the order, grouping of alike sparks, and the project layout |
| Limits | Your Claude plan, and how far back the pace is measured |
| Look | Light, dark or automatic, and the accent colour |
| Robots and fun | Whether robots move, and stand still when your device asks for less motion. Whether a card that you jump to moves fully, gently or not at all. The auras: all off, or each one changed. A link to the animation library. Celebrations: one switch for all, and behind Show one for each, and whether a version celebrates once it's tested or once it's released. Game features: one switch for everything game-like: [Play while you wait](#play-while-you-wait), [Clear the board](#next), [Wins of the week and personal bests](#wins-of-the-week), the [building site](#building-site), and the surprises: after finished work, now and then, something new turns up. Surprises go by the calendar, so finishing more brings no more, and there is no list of what is still to come. Off keeps what you have. Building site: its own switch, what gets built, and whether it shows when the checklist is closed |
| Backup | Whether the plugin backs up by itself, the saved backups, whether they go to your computer too, restoring one, and a copy by hand |

- **Reset** is not in Suggested project settings, because nothing is saved there.
- **An Alerts button** shows on the main page only when sound is blocked or alerts are off.
- **The usage alert** comes once for each limit until it resets, on each device, and only while the page is open.
- **Reset** at the end of a section sets only that section back. **Reset all options** is at the end of the page. Undo shows for 10 seconds. Added projects and sparks stay.
- **Back up by itself** is on at first: see [Backups](#backups).
- **Copy backup** copies your options and sparks as text to keep in a file. It holds everything you wrote in your sparks, so keep it private.
- **Restoring** takes a saved backup file or the copied text, and first shows what will change. Your options and robot names are replaced. What is missing comes back, and with a saved file that includes snoozes, titles, checklists and the readings behind the reports. What is here stays as it is, and nothing is removed. Handoffs under way and moved cards don't come back, because Claude would act on them again.
- None of this uses tokens.

### Suggested project settings

A section of Options with texts that help any project. Press **Copy text**, press the project to open it in Claude, then paste the text in its main chat and send it. Claude adds it to the project's instructions. The page can't read or change those instructions, so it can't do this by itself or show which projects have it.

| Text | What it does | Good to know |
| --- | --- | --- |
| Quiet main chat | Claude posts in the main chat only when it has to. Progress, finished work and questions stay in their threads, which saves tokens | The main chat no longer tells you when a thread needs you, but this page does. It saves part of the main chat's use, not all: Claude still reads along when a thread posts |

The section uses no tokens. Once it is in a project's instructions, Claude reads the text along in each new thread: about 170 tokens.

### Long replies

A question often comes at the end of a reply. Of a reply over 6,000 characters the plugin therefore keeps the start, about two thirds, and the end. Under Options > Threads, "Read long replies" changes that to 3,000 or 12,000. A question in the part that is left out can still be missed.

- Awake threads use a new choice within about 15 seconds, and read their project's replies again.
- A project with many long replies keeps less of the oldest ones, at least 1,000 characters each, or 300 in a project with hundreds of threads, because a project's data can't be larger than 256 KB.
- Threads on a plugin older than 0.33.0 keep only the first 3,000 characters.

Alerts close after 10 seconds, with a countdown that holds while you point at one or the page is out of sight. Change the time under Options > Alerts.

Every message in the corner has an X that closes it at once. On a touch screen you can also swipe the message left or right: about halfway, or a quick flick. Let go sooner and it slides back. A mouse or a pen uses the X. Neither way cancels or discards anything:

- A handoff goes on 5 seconds later, and a closed thread stays closed. To a question, such as "Hand off anyway", it means no.
- A message about something that could not be saved comes back after 5 minutes, until you press Try again or Discard.

A build that has run for over 2 hours turns amber and alerts you, because it may be stuck.

### What a card shows

The outline has the colour of the card's status, or teal for a thread waiting on a build. Cards beside each other are as tall as the tallest of them. Each part of the text shows two lines. "Show more" opens the whole card and is there only when something is cut. With a mouse, the buttons (Snooze, Close, the model and effort, Mark reviewed) appear when you point at the card or reach it by keyboard. Where there is no room for them beside the time they have a line of their own and always show, so cards on the same page can differ. Compact view has no outlines, light or context warning.

A sign under the robot warns when the thread's context is 75% full, and turns red at 90%. Full means the point where Claude shortens the conversation by itself, or the whole context when that is off.

- The number is as old as the last report, and the plugin reads it for the 30 threads with the latest activity.
- It needs a thread on plugin 0.28.0 or newer in that project. Until one has reported, and for a resolved thread, there is no warning.

### Code changes

A thread that has put its work on a branch on GitHub gets a line on its card: **See code**, the number of files and lines, and **Open branch**. A thread without one, such as a trip or a book, shows nothing new.

- **See code** opens the changes one file at a time, in three groups: code, tests and texts. **Seen, next file** marks a file and goes on. A file that changes again later loses its mark.
- On the card of a thread that builds a batch, **Show** picks the whole batch or one of its threads.
- It compares the branch on GitHub with the main branch. Work that isn't pushed yet doesn't show.
- Once a thread is resolved, its card keeps a link to the same changes on GitHub.
- To keep code off the page, turn off **Show code changes here** under Options > Threads. What is there is deleted, and the cards link to GitHub instead.

The plugin reads the changes with `git` in the thread's own cloud machine, after a turn that moved the branch. It changes nothing there and uses no tokens.

### Building site

A card with a checklist has a small building site on its lower edge, below the robot. Each finished step adds a piece. After the last one the crane goes, and you see what it is: a rocket or a lighthouse. It uses no tokens.

- **Only real steps count.** A piece is an equal share of what is left, so steps that are added later take nothing away. A new checklist starts a new building.
- **Waiting or failed:** it stays as it was, with the light of the crane off.
- **While you were away:** new pieces are added once the card comes into sight.
- **No building site:** threads without a checklist, the compact view, tiles, and resolved or idle threads.
- **Options,** in Robots and fun: turn it off, pick what gets built, leave it out while the checklist is closed (those cards are about 100 pixels taller with it), or play one. "Game features" turns it off too.

Known limit: how far each one is built is kept in your browser. On another device it goes by the steps done so far, so it can look a little different there.

### Wins of the week

"Wins of the week" in Reports shows what got finished between two weekly resets: threads, versions that went live, checks that worked, sparks that made it, and the day on which you cleared the most threads. Without a known reset, a week runs from Monday to Monday. "Earlier" and "Later" go to other weeks.

- **Three looks:** "Team photo" has a robot for each finished thread, and pressing one opens its thread. "Seven days" has a crate for each thread you cleared, day by day. "Highlights" shows one win at a time. The page remembers the one you picked.
- **Cleared** means that a thread waited for you and you dealt with it: you answered, marked it reviewed or done, gave the last answer of its checklist, or closed it. It counts once for each time Claude stopped.
- **Personal bests** are the most threads cleared in a day, the most changes in one version and the most threads finished in a week. A message tells you of a new one, once.
- **Only wins.** Tokens, speed and hours are not in it, and a smaller week is never pointed out.
- **After a reset,** a line on the main page says that the wins are ready. It goes when you press it or its X, or after three days.
- **Switch it off** with Game features, under Options > Robots and fun. What was saved stays.
- **What it can miss:** see [Wins of the week can miss something](../LIMITATIONS.md#wins-of-the-week-can-miss-something).
- **Tokens:** none. The page works it out from what is saved anyway.

### Development time

"Development time" in Reports shows how long each project was worked on, for a day, 7 days or 30 days. "Earlier" and "Later" go to other days. "Day" shows at what times, in a strip under each project's name. Its screen on the shelf has a column for each of the last 7 days, and the time of today.

- **Active** is clock time with Claude at work or you writing. Threads that run at once count once, and breaks of up to 10 minutes are included. In the total, projects that run at once also count once.
- **You** is an estimate, because Claude doesn't say when you read or test. Each message you send in a thread counts the time since your last one, in any project, if that is at most 10 minutes, and 2 minutes if it is longer ago. So no minute counts for two projects.
- **Claude** adds up how long all threads worked, so it can be more than Active.
- **Not counted:** the projects' main chats, chats outside projects, and commands that go on in the background after a reply.
- **Older plugins:** for threads on a plugin that doesn't time each turn yet, the page estimates from the usage readings, which came every few minutes. Your own time is missing there, and the report says so.
- **Tokens:** none. The times go along with the usage readings that the plugin saves anyway.

### Closing a thread

Resolved is for work that is finished and that you still want to see. **Close** is for a thread you are done with: its card leaves the page and the thread is archived in Claude.

- **Where:** Close is beside Snooze when you point at a card. Where there is no room for the word it is only an x. On a phone it is "Close thread" in the card's "..." menu.
- **Undo:** you have 8 seconds. The time waits while you point at the message. Nothing is asked of Claude before it is over.
- **A thread that is working** or waits on a build asks first, because closing stops it, and work it has not saved may be lost.
- **Closed threads:** the button under the last section lists them, with **Bring back**. A closed thread also comes back by itself when you write in it, when it asks or replies something new, or when it is reopened.
- **Nothing is deleted.** Archiving takes a thread out of Claude's own list and keeps its messages. To [delete one for good](https://code.claude.com/docs/en/claude-code-on-the-web), use its menu in Claude.
- **Tokens:** none.

Known limits:

- Archiving and bringing back need this page open and an awake thread in that project, one used in the last hour with plugin 0.34.0 or newer. Until then the thread is closed only here, and the list says so.
- A thread you archive in Claude yourself keeps its card here until you close it.

### Claude's limit on tasks at the same time

Claude limits how many cloud machines can be on at once. Over the limit, a thread answers "Too many tasks at once" and does nothing. A machine can stay on for over an hour after its thread's last turn, so finished threads use up room too.

- **The agents** are the third limit in the line of limits, such as "Agents 9/12, room for about 3". In a page less than about 1,150 pixels wide the count is in the **Release agents** button instead. The count adds up the machines that are on in all projects, main chats included. Claude's documentation gives no number for the limit, so the plugin learns it: how many were on when Claude last refused one, and the most that were on together. Until Claude refuses one, it says that the limit is not known yet.
- **Release agents** opens the list of what is on. **Release** archives a thread, which turns its machine off. A released thread keeps its messages and its card.
  - **Safe to release** holds resolved threads, and idle ones that have been quiet for 30 minutes, left nothing open and have no reply you haven't seen. **Release all** releases them without a second question, up to four at a time in each project and the awake ones last. Keep the page open until it says that they are released.
  - **Check first** holds the other threads that are not at work, each with the reason. While threads of a project wait for room, that includes the awake thread that starts them again. **Keep on** holds the ones at work and main chats. A thread at work needs a second press, because work it has not saved may be lost.
  - **Done** stays at the foot of the list while you scroll, and a press outside the popup closes it too.
  - **Released** is apart from the rest, and **Bring back** restores a thread from there. It holds those of the last day, and the ones in a batch until that batch is released. To write in it later, unarchive it in Claude.
- **Waiting in line:** the plugin sends a stopped thread a short message to go on, and Claude then answers what you wrote before. The oldest goes first, one a minute in the whole account. With room it tries at once, then after 2, 5, 10, 20 and 30 minutes. While it looks full it tries after 5, 10, 20, 40 and 60 minutes. After 12 hours it stops and the card goes to Failed.
- **Making room by itself:** when it is full and something waits, the plugin archives the thread that was resolved longest ago. It must have been resolved for 10 minutes, not be working, and still have its machine on. Apart from these, only the threads of a batch are archived by themselves, [once it has started](#waiting-for-release). To turn this off, use "Make room by itself" under Options > Threads. If the plugin can't read that option, it archives nothing.
- **A thread at work is never archived by itself.** Right before each one the plugin asks Claude what the thread is doing, and archives it only if Claude says that it is idle. Without a clear answer it stays on.
- **Tokens:** none for counting, releasing and refused tries. A try that works uses what your message would have used.

Known limits:

- The number is an estimate. It can be too low when a project has not reported for a while, and it corrects itself when more machines work together. Work outside projects, such as other cloud sessions, is not counted.
- "Safe to release" is judged from each thread's last report. It can't see files that a thread changed and never saved or pushed.
- Releasing every thread of a project leaves none awake there, so Bring back needs you to open one of its threads first.
- Releasing, trying again and making room each need an awake thread in that project, one used in the last hour with plugin 0.34.0 or newer. With none, the card is under Failed and you send your message again.
- That archiving frees room fits what was seen in use, but Claude's documentation does not say it.

### When a usage limit is reached

The page and the plugin use no tokens, so they go on working when your 5-hour or weekly limit is used up. Only Claude's own work stops, and by default it [goes on by itself after the reset](https://code.claude.com/docs/en/claude-projects). That can be turned off in Project settings > General.

- **Works as always:** reading, search, snoozing, moving and reviewing cards, and adding and editing sparks on the Sparks page.
- **Works while a thread is awake:** Rename, Resolved, archiving what you close, Release, Bring back, and "Spark:" in a thread. From 0.36 a thread stays awake until 15 minutes after the reset, at most 12 hours after its last turn, if Claude keeps its machine on that long. When none is awake, a message you write in one should wake it, and Claude answers it after the reset.
- **Waits for the reset:** every reply, a thread for a spark you start or hand off, and "Spark:" in a main chat.
- **Paused threads** are under Working with "paused until" and the time, without an alert. You don't need to restart them. If Claude has not gone on 15 minutes after the reset, the thread is under Failed. It is also there when Claude says that it won't go on by itself.
- **Line up:** while a limit is reached, Start says Line up, and Hand off asks whether to line the work up. The request goes out at once, Claude keeps it, and starts after the reset. In use, threads for sparks handed off during a limit appeared 5 minutes after the reset. A lined up spark says when it starts, and the page looks for its thread from then on.
- **While you wait:** while a limit is reached, a panel under the search line shows when Claude is back and one thing at a time that only you can do.
  - A version that waits for your yes to release it is always first.
  - Urgent things come next: critical sparks and their threads, handoffs Claude didn't get, failed threads, then threads that have waited for over a day.
  - After those, the quickest for you: a question with options, an open question, a short reply, a longer one or one with links, a file to try, and a thread without a task yet. Last come sparks without details, except those that are low priority or on hold.
  - Each says why it is there. "Next one" skips it and "Show all" lists them in order. Snoozed threads, and those the limit itself stopped, are left out.
  - After the reset the panel goes away and one message, with the sound for reviews, says that Claude is back.

Known limits:

- "While you wait" judges what is quick from the kind of question and the length of the reply, so a short question can still be a hard one. The message about the reset comes only while the page is open.
- A project on a plugin older than 0.36 doesn't pass on the reset time, so its paused threads are under Failed, with the usage limit as the reason.
- The page knows that a limit is reached from the last usage reading, or from a paused thread. With usage credits on, Claude may go on past 100% while the buttons say Line up.
- All lined up work starts at about the same time, which uses the new limit faster.
- Nothing can be planned for a chosen time.

### Whether a machine is on

Each robot stands on a pad, with a cable under its name plate. A green pad and a plugged-in cable mean that Claude reports the thread's cloud machine as connected, and a green light runs along the card's outline. "Pause robots" stops the light. A grey pad and a loose plug mean that it is disconnected, or that the thread is archived. Compact view shows the pad only.

A robot has an aura while its thread is at work, waits for release or needs you, and runs on High or more. On Low or Medium, or when the effort was never reported, it has none. As they come, the model sets the shape and colour (orange flames for Opus, blue waves for Sonnet, a green breeze for Haiku, a violet star for Fable, a grey glow for any other) and the effort the size, with sparks from High, stones from Extra high and lightning at Max. Under Options > Robots and fun, Show beside Auras opens a grid of all 15, and pressing one changes its shape, colour, size and extras or takes its aura away. Only the changed ones are saved, as `auras` in `prefs/options`. The aura follows the last report of what the thread runs on. Robots in the header have it too. It uses no tokens.

- Connected does not mean busy. A machine can stay connected for over an hour after its thread's last turn.
- A project reports for about an hour after its last turn, so "on" is shown only for 15 minutes after a thread with plugin 0.15.1 or newer reports it. "Off" stays until the thread does something new.
- Each report asks about the 30 threads with the latest activity that are not archived. Threads past those count as not reported.
- With no recent report, a thread shows as off, and pointing at its robot says so. It shows as on if Claude is working there now. A project reports machines once one of its threads runs plugin 0.15.1 or newer. Until then a quiet thread whose machine is still on also shows as off.

## Analysis

For answers that lead to more work, such as a list of suggestions or a data analysis, so they don't hide between features you have to test. A thread is here when its newest reply answers you and one of these is true:

- A line of the reply starts with "Analysis to go through", "Findings to go through", "List to go through" or "Ready to go through". You can tell your threads to write it, for example in the project's instructions.
- What you asked has the word "analyze" or "analyse" in it, anywhere in the spark the thread came from, in your last message or in the title, or asks for "an analysis". Any answer counts then, also a short one. A spark that begins with what to make, such as "Add a chart to analyze usage", doesn't count.
- The spark, the title or your last message starts with a word that asks for an assessment, such as assess, investigate, research, explore, compare, audit, evaluate, review, suggest, recommend, brainstorm or find, or a spark starts with "look into" or "find out". The reply then has at least three points, a table or a link to a document, or it is a short answer later on in a thread with such a title.

It stays out of Analysis, and is under Waiting on you, Ready for review or Waiting for release instead, when:

- Claude needs you: a card with options is open, the first paragraph asks you something, it can't go on without your approval, or a short answer without points has a question. Questions after the points don't matter.
- Something was made: the first paragraph says that something was built, there is a "What to test" part, or your last message asked to build something.

The card shows the conclusion and the names of the points. The section is closed at first. It opens by itself when a thread arrives, and stays open until you close it. To keep it closed, turn that off under Options > Threads. **Mark done** sends it to Idle until a new reply comes, and "Move back to analysis" undoes that. **What a check needs.** Some checks can only be tested on a phone, in one browser or with a pen. Orange tags on the card say so before you start, and its number in Start testing has a small sign. When you come to such a check on another device, a stop screen takes the place of the test copy. It shows what to get and how to reach the check there. Go on to the next check for the device you are on, or press **Test it here anyway**. On the right device the check says so. The page can't see whether you have a pen or a foldable phone, so it asks once. The thread that writes the checklist says what each check needs; an older list is read by its words.

Its alert has the sound you picked for Ready for review.

On a phone, when eight or more statuses have a number at the top, the ones that need nothing from you show only the number and their colour. At 350 pixels wide or less, only Waiting on you and Failed keep their names then.

It is worked out from English wording, so it can be wrong. Move the card by hand then. The spark counts for as long as it is under Started on the Sparks page. This uses no tokens.

## Waiting for release

For projects where changes are released together. Switch on "Hold finished work" for a project, and its new threads finish and test their work, then stop under Waiting for release. The page asks about it once, the first time you use it ([Not set up](#not-set-up)). After that it is under Options > Projects.

- **How it works:** the plugin adds the rule to Claude's instructions when a thread starts, so nothing has to go in the project's settings. "What threads are told" in the popup shows the exact words. It adds about 170 tokens that Claude reads along in each such thread, and nothing where it is off.
- **It applies to new threads only.** A thread that is already open keeps the instructions it started with, also after you switch it off.
- **Say "build this now"** in a thread to have it release as usual.
- It is an instruction, not a lock. If you have your own rule in the project's instructions, you need only one of the two.

- **Build a batch** lists them, all ticked, for one project at a time and up to 20 at once. It gives Claude a spark that combines the ticked threads' work in one new thread, tests and reviews it once, and stops before merging. It then asks there whether to release, with a card. This uses tokens like any new thread.
- **Its thread is titled by version,** such as "Building Version 2.36": one above the newest version in the project's testing checklists and batches. That is a guess, so the thread is asked to rename itself when the project calls for another version. Where no version is known yet, it starts as "Building the next version".
- **If more work joins a batch later,** because you ask its thread for it, that thread adds it to its list. Those threads then go out with the batch too.
- **Threads in a batch** fold down to one tile each, under the line of their batch, and the ones you marked reviewed do the same in a "Reviewed" panel above it. So the full cards on top are the ones still to look over. Press a tile to open its thread, or "Show as cards" on the panel for the whole cards and their buttons, until you reload the page. The compact view keeps its rows and has no Reviewed panel. "New reply" on a tile means that the thread said something after the batch was built, so read it first. Once the batch is released such a thread stays open, unless it only answered a question.
- **They power off** once Claude has the batch, so that it has room under the limit on tasks at the same time. Their last replies can still be read, and the new thread needs nothing else. One stays on if it is working, paused or waiting on a build, asks you something, or has something new. The last awake thread of the project stays on until the batch's own thread is awake. To write in one later, press **Bring back** in the list of agents. It then stays on. This works while the page is open and uses no tokens.
- **Mark reviewed** puts a "Reviewed" mark on a card you have looked over, so you can tell which are left. The card folds to a tile in the "Reviewed" panel under the full cards, and the list of Build a batch shows the same mark. To take it off, press "Show as cards" on that panel and then the mark; on a phone that is "Undo review" behind the "..." button. An analysis has the same button: it stays under Analysis as a tile, while "Mark done" still moves it to Idle. It goes off by itself when the thread has a newer reply. It is only a note for you: it approves nothing and uses no tokens.
- **When it is live**, that thread ends its reply with "Released:" and the numbers of the threads that went out. The page moves those to Resolved and releases their machines, without using tokens. If the line doesn't come, press "It's live".
- **It stays under Resolved** until something new comes in that thread. "Move to" and "Undo move" still work.
- **A thread stays where it is** if it was left out, or if it has a new reply, message or question since you built the batch.
- **A thread that is asleep** is resolved on this page only, because in Claude a thread can only resolve itself.
- The page does this while it is open, or when you open it next. Machines are released only within an hour of the release.

## Waiting on testing

One card for each version, on the thread that built it, with a checklist of what changed. Testing on it uses no tokens.

- **Where the list comes from.** "Build a batch" asks the new thread to save it before it stops: at most 12 changes, each with the steps, what should happen, and what Claude chose that you haven't confirmed. Writing it takes the thread about 1,000 tokens for six changes. If a batch goes live without a list, the page lists the names of its changes. The thread is also asked to give each version a test copy of its own, if the project has those, and to try each check in it first, so that what a step names is there.
- **Each change is a line that opens to its steps.** Answer with one of three buttons. All can be undone.
  - **Works** ticks it off.
  - **Problem** asks what is wrong. **Save for later** makes it a bug spark. **Fix before release** marks it, and the thread that built the version fixes all marked ones at once. Nothing starts by itself. Once the version is live, a problem can only become a spark, and so does one that was marked but not fixed.
  - **Later** saves the steps as a low priority spark. "Later for the rest" puts all that is left in one spark, or in several when it is long.
- **Before it goes live** the card links to the test copy if there is one. What can only be tested live waits until then.
- **A track on the card** shows where the version is: Built, Test, Release and Done. Under it is the next step.
  - **All tested:** the card asks "Release version 3.1?". **Release it** opens the thread that built it, where your tap decides. "Build a batch" asks that thread to keep the question as the last thing in it, below its message about the version. Before that there is "Release without testing the rest".
  - **With something to fix:** the card asks for that first. **Fix it first** opens the same thread. What was fixed gets a new check.
  - **While Claude fixes or releases it**, the card stays here and says so, also when a build takes unusually long. You can go on testing.
  - **After a release of Control Center itself** that brings a new plugin, there is one more step, Update plugin, which shows how. Other projects never get it. That step goes by itself once one of your threads runs the new plugin.
- **An answer is never an approval.** The page can't release anything. Nothing is released until you say so in the thread.
- **Once it is live**, only what you haven't answered is left, without the changes that were left out of the release. The card keeps the link to the test copy for steps that don't fit your own page. That copy can hold a newer version by then. After the last answer the thread goes to Resolved, unless it asks you something. So does a version that you tested completely before it went live.
- **A thread that needs your permission, failed, or asks you something after going live** stays under its own status, with the list on its card. So does one that works before you answered anything.

Its alert has the sound you picked for Ready for review. The section opens by itself when something arrives, unless you turn that off under Options > Threads.

### Pick up the card

**Pick up** on a testing card puts its checks over the header, one at a time, so you can test while you move between pages.

- **It opens in the header's robot room** and stays there on every page until you press **Put back**. The header itself doesn't change, and your project buttons stay free.
- **You see through it** until you point at it or type in it.
- **Move it** by dragging the robot, or with the arrow keys when the robot has the focus. Drop it on the header again, or press the button for that, and it goes back. It always opens in the header.
- **Answers are the same** as on the card, with the next check after each one. After the last one it asks whether to release, as the card does. The arrows go through the checks without an answer. In a narrow window they go line by line.
- **A popup doesn't block it**, and pressing it doesn't close an open list, so you can test those too.
- **After a reload** it comes back at the same check, in the same browser only. It uses no tokens.
- **To do without it**, turn off **Pick up the checklist** under Options > Threads. Its button then leaves the card, a strip that is open closes, and Start testing has no **My page**.

For a release that wasn't started with "Build a batch", ask the thread that built it to save a document `tests/<its thread id>` on your page. The comment at the top of the page's script describes the fields.

### Testing in the test copy

**Start testing** on the card opens the test copy inside the page, with one check at a time beside it. **It is off at first:** turn it on under Options > Threads.

- **Who it is for.** Claude shows only its own artifacts inside a page, so the test copy has to be one. For a website, a phone app or anything else, the card links the copy, and you go through the same checks on the card or with **Pick up**.
- **When it shows.** While the version has such a copy and a check is left, also one that is only for the live page.
- **Checks that fit the copy come first.** Once the version is live, those that need your own page come after them.
- **The copy opens on the page each check starts on**, if the list says which and the copy listens for it. A copy of another project stays on its first page unless it was built for that.
- **The thread that made a change** is linked under its steps.
- **Each check starts with a fresh copy**, so nothing you changed in one is left in the next. Only a check that goes on from the one before keeps its copy, if the list says so.
- **Links in the copy stay in the copy.** They say what they would open on your own page. A check that has to open a real thread is for the live page.
- **A button that a check needs**, such as one that makes a thread fail, shows under its steps.
- **Steps** can be ticked off. That is for you only. The ticks and the check you were at are kept in this browser, so they are still there after a reload.
- **A problem can have up to 5 screenshots.** Paste or drop them on the note, or press **Screenshot**. They go with the spark, or with the answer if you press **Fix before release**, where the thread that fixes it opens them. The card has this too, but the picked-up strip doesn't.
- **Your own alerts wait.** Messages and sounds about your threads and limits hold until you close the view. Then one message says what happened meanwhile. Messages about your answers still show.
- **Works, Problem and Later** are the same as on the card, and stay in the same place. Keys: W, P and L. After an answer the next check comes up, and after the last one the question whether to release, as on the card. **Release it** opens the thread and closes this view, so that Lift-off is in sight. With Lift-off on, a version that goes live while its view is open closes it too, unless a check for the copy is left. The numbers at the top lead to any check, also an answered one, with its Undo.
- **Drag the edge** between the steps and the copy to make the steps wider or narrower, from 260 to 640 pixels. The copy always keeps at least 400, so a small window allows less. What is in both parts arranges itself to fit. Double-click the edge for the usual width. With the keyboard: Tab to the edge, then the arrow keys, Home and End, and Enter for the usual width. Escape during a drag puts the width back. The width is kept in this browser. On a phone the steps are below the copy, over the full width, so there is no edge to drag.
- **Hide the steps** with the arrow, and only the answers stay beside the copy.
- **Phone size** makes the copy as wide as a phone. A check for a phone does that by itself.
- **My page** closes the copy, goes to the page of the check, and keeps the check in sight there.
- **Start over** loads the copy again, as it was at the start.
- **Close** or Escape goes back to the card. Your answers and a note you began are kept.
- If the copy is of another version than the card, it says so.
- The popup for settings that aren't set up yet never opens over this view. It waits until you close it.
- On an iPhone or iPad, in Safari, in the Claude app on Android, and wherever the copy doesn't open, there is a link to it instead. The checks and answers work all the same. The Android app would show an error page in its place, so there the page never tries: the link is there from the start.
- A phone's keyboard leaves the cursor where it is, in the copy and in a note. While you type in the copy on a phone held upright, the steps fold, and the copy's header scrolls away if it says `room: true` in that message. The copy lets go of its header itself, and has to let go of everything pinned under it too, or that stays hanging in the middle of the page. Both come back when the keyboard closes or you leave the field. Some phones don't tell the page about the keyboard, so the copy also says in `typing: true` or `false` whether you type in it.
- **While it is off**, the card and the strip link the test copy, which opens in a new tab.
- None of this uses tokens.

### Celebrations

- **Each answer** adds something to the picture on the card and plays a note, a little higher each time. A problem counts as much as a change that works.
- **The finish** is one of five: Fireworks, Curtain call, Giant robot, Boss battle or Domino run. Each card gets one at random, and never the same as the version before while another one is on. It lasts about 7 seconds at most. Any click or key ends it, and Undo still works. "Later for the rest" plays nothing.
- **When it plays:** at first when the version goes live, right after the lift-off, even if nothing was tested. Your last answer then plays only its note. To have it after your last answer, set "Celebrate a version when" to "It's tested" under Options > Robots and fun. A version that already had its finish while you tested gets no second one.
- **When the version goes live**, it leaves by rocket, hot-air balloon or ship, picked at random, once for each version. If you weren't looking, it leaves when you next open the main page, up to 24 hours later.
- **To turn them off**, go to Options > Robots and fun. One switch stops everything, and there is one for the sounds, the picture, lift-off, each way to lift off and each finish. Sounds also follow your volume and quiet hours, and stop when alerts are off.
- Nothing plays while the robots are paused, or while "Less motion when this device asks for it" is on and your device asks for it. The picture on the card then stands still, and the notes stay.
- None of this uses tokens.

## Using a pen

The page notices a pen once it comes near the screen. Until then, and for a mouse or a finger, nothing changes. None of this uses tokens.

- **Notepad.** Press **Write** at the right edge, or **Add spark** with the pen, for ruled paper: beside the cards on a wide screen, under them on a tall one. Each line becomes one spark, and its robot shows beside it with the category the page guesses. The tabs pick the project, and one press saves all the lines, with Undo. The page doesn't read handwriting itself: your device turns it into text, as Android 14 and newer do in text fields. Lines you haven't saved stay on that device.
- **Circle cards.** Draw a line around one or more cards on the main page. A card counts when about a third of what you see of it is inside. A menu opens where the pen stopped: Hand off (up to 6), Snooze until tomorrow, Move to Resolved and Move to Idle. Snoozing and moving have Undo. Resolved threads, and those already handed to Claude, are left out. While **Select several** is on, a circle ticks the cards instead.
- A finger still scrolls, and a tap with the pen still presses. The pen doesn't drag thread cards: use a finger on the robot, or a mouse.

## Handing off to Claude

Choose "Hand off to Claude" under "Move to" (on a phone, in the card's "..." menu), or hold its robot and drop it on that row, and Claude finishes that thread without you, then asks for your review. It works for every thread that is not resolved.

- **Undo** shows for 5 seconds, with a bar that runs down along the bottom of the message. The time starts again after you use the note field, and waits while you point at the message. After that the request goes out, also while the page is out of sight. Closing or reloading the page before then also cancels it.
- **A note** can go with it: type it in the message that has Undo, up to 300 characters. Once you begin one, nothing is sent until you press Send now or Enter. It adds to what Claude is told, but does not approve anything that can't be undone.
- **When a usage limit is near**, nothing is sent until you press "Hand off anyway". That is when 80% of the 5-hour limit or 90% of the weekly limit is used, or when one runs out within the hour at the current pace. Once one is used up, the button says "Line it up" instead. The page goes by the last usage reading, so it can't warn you before the first one or after a reset.
- **Several at once.** Press "Select several" above the cards, or on a phone "Hand off with others" in a card's "..." menu, tick up to 6 cards in any projects, then "Hand off". By touch, a tap anywhere on a card ticks it, also on its title. The same goes for sparks. One message has the undo and one note for all of them.
- **How it gets there. The plugin in any awake thread of the project picks the request up within about 15 seconds and passes it on. This also wakes a thread whose machine is off. The project's main chat takes no part.
- **What Claude is told:** start from where the thread stands, don't stop to ask, take the option it recommends and note it, check the work, and end with one reply that asks for your review.
- **New looks still wait for you.** If the work changes how something looks, Claude shows mock-ups and stops before it builds them. The card goes to Waiting on you. Once you pick, Claude finishes the rest alone. To skip this, choose the look in the note.
- **What it does not approve:** anything that can't be undone or that reaches other people, such as merging, releasing, deleting or sending messages. Claude gets those ready and leaves the last step to you. This is an instruction to Claude, not a lock: your permission settings still decide what a thread can do.
- **Where the card goes.** Handing off is not a status. The card stays where it is until Claude has it, then shows under Working, with "with Claude" and a robot of its own, while Claude works or waits on a build. Then it moves to Ready for review, to Waiting on you if Claude truly can't go on, or to Failed. A "Handed off" tag stays until you write in the thread or mark it reviewed.
- **When nobody is awake.** With no thread of the project used in the last hour, the card says "Not sent" and why. "Copy and open thread" copies the words for you to paste. The same shows when no thread answered within 45 seconds.
- **To stop it** once Claude has it, open the thread and stop it there. Moving the card away only changes the page.
- **Tokens:** handing over uses none. Claude's work in the thread uses what the work takes, as if you had written there yourself.

### Known limits of handing off

- For a handed-off spark, the main chat might ask you before it starts the thread, most of all if a project rule says that new threads wait. The message tells it that this is your go-ahead, but that has not been tried in real use yet.
- A thread of the same project must have been used in the last hour to pass it on.
- A thread that waits for your approval might still ask for it, because the handoff can reach it as a message from another thread. This has not been tried in real use yet.
- "Don't merge, release, delete or message anyone" is an instruction, not a lock.
- Nobody can say in advance how many tokens an item takes. Several at once use up a limit faster, and may reach Claude's limit for tasks at the same time. Those cards then [wait in line](#claudes-limit-on-tasks-at-the-same-time).

## Sparks

A spark is an idea, a bug or other work to keep for later. It waits on the page as a baby robot, not in a thread of its own.

| Where to add one | How | Tokens |
| --- | --- | --- |
| The Sparks page | Type in a project's box and press Enter | None |
| A project's thread | Begin a message with "Spark:". The plugin saves it, adds a reaction and stops the message before Claude reads it | None |
| A project's main chat | The same words, or "save this as a spark". The main chat runs no plugin code, so the `spark` skill has Claude save it | One reply, for which Claude [reads the whole chat](#sparks-and-tokens) |

"Add the following sparks:" with a numbered or bulleted list under it saves each item. A message goes to Claude as usual when it holds a file, or when the plugin can't tell what to save.

- **The spark you add last** opens under its box on the Sparks page, in a speech bubble of its robot. In a wide window it lies over the sparks below it, so nothing moves; on a phone it pushes them down. It saves as you type, and closes with **Done**, Escape, Start, Hand off, Delete, the next spark you add, or when you leave the Sparks page. The cursor stays in the box, so you can add several in a row. Sparks from a thread or a main chat don't open by themselves.
- **To change a spark**, press its words. It opens in its place in the same bubble, with the cursor at the end of the words, and saves as you type. The three dots and the six dots open it with every setting showing. This uses no tokens.
  - It closes with **Done**, Escape, Start, Hand off, Delete, when you open or add another spark, or when you leave the Sparks page. A message then offers **Undo** for about 10 seconds, which takes back everything you changed while it was open.
  - It keeps its place until it closes, even if the new words or priority would move it. Only another project moves it at once.
  - By touch the keyboard stays away until you tap the words again.
  - While you select several, or while a spark waits to be handed off, a press on the words shows its details instead, with **Edit** in them.
- **Screenshots** show a bug instead of describing it. Paste one with Ctrl+V in an open spark, in a project's add box or in **Add spark** on the main page. You can also drop a file there, or press **Screenshot** to pick one. A spark holds up to 5.
  - A small picture shows on the open spark. Press it to see it large or to remove it, with Undo. A card with screenshots has a picture sign with their number.
  - The thread that grows from the spark opens them itself: with Start when you tell it to begin, with Hand off before it begins. Start waits for a picture that is still being saved.
  - The page makes each one small enough for a thread to open, at most 2,000 pixels on its longest side and 1 MB. That also leaves out where a photo was taken.
  - In a thread or a main chat, send the picture with your "Spark:" message. Claude then saves it with the spark, which takes one reply.
  - Once the spark's thread is resolved, they are deleted an hour later, to save space. Your page does this while it is open. The spark itself stays. If you open the thread again after that, send the picture again.
  - They are private, in Claude's storage for your page, and not in the [backups](#backups).
- **Category** is Feature, Design, Research or Bug, or Other when nothing fits. The page guesses it from words in the title, for no tokens, and shows the word it went by. A dashed edge marks a guess. Pick another in the bubble and it stays yours; press your own pick again for none. The guess:
  - knows English words only, and leaves about a third of short titles without a category
  - follows the first line, so it can change when you edit that
  - also covers sparks you saved before 2.15 without a type
- **Priority** is Critical, High, Normal, Low or On hold. Press it and the list opens around the button, with the level it has now on the button itself. It is yours when you set it, and Suggest hands it back. Until then the page suggests one by plain rules: bugs, and words such as "broken" or "crash", are high. "Maybe" or a wait of over 30 days is low. The page never suggests Critical or On hold. On hold is for sparks you want to keep but not do now: they come last, and "While you wait" leaves them out. A dashed border marks a suggestion, and the spark's details say why.
- **Start** makes a thread from a spark. **Select several** has a Start for all the sparks you tick, in one or more projects. Starting uses tokens: see [Sparks and tokens](#sparks-and-tokens).
  - The bar at the bottom shows each spark you tick, with its robot and title, in the order you ticked them. They stay there when a search or a filter hides their cards. Press one to unselect it, or **Clear** to unselect all. This uses no tokens.
  - A title that doesn't fit glides to its end, then starts again. "Pause robots" stops that.
  - Above them is what changes the sparks: priority, level, project and Delete. Under them are the two ways to go on: you work on it, or Claude finishes it.
  - With many ticked, the list scrolls: down on a computer, sideways on a phone. In a window up to 500 pixels high the list is at the end of the bar.
- **Hand off** gives a spark to Claude: its new thread does the work at once, without you, and then asks for your review. Only a new look stops it first, so that you can pick.
  - **Select several** hands off up to 6 sparks together: "Hand off 3" makes a thread for each, also in different projects. "Hand off as 1" combines them in one thread, by the same rules as Combine below.
  - You have 5 seconds to cancel, with the same bar and the same rules as [above](#handing-off-to-claude), and can add one note. It waits for your press when a usage limit is near, or when a spark has no details, because Claude makes every choice you don't note.
  - A truck, a flying saucer or a steam train then takes the sparks' robots away, picked at random. Switch off the ones you don't like in the animation library, under Getaway. It plays even if your device asks for less motion, as the page's other robots do; "Pause robots" stops it.
  - Their pedestals then stay empty until the thread is there, and then the card leaves the list. A robot comes back only if you cancel, press "Not started", or the spark could not be sent.
  - It is one message, sent as for Start, so you can close the page once the message is gone. The thread shows under Working, with [the same limits](#handing-off-to-claude) on what Claude may do.
  - It uses the tokens of a start plus those of the work, which nobody can tell in advance.
- **Combine into 1** starts one thread that holds all the sparks you tick. It shows, as does **Hand off as 1**, when you tick 2 to 6 sparks of the same project. More would not fit in one message to the main chat.
  - With sparks of several projects they say "Combine into 2" and "Hand off as 2": one thread for each project, because a thread belongs to one project. A spark that is alone in its project gets its own thread. This takes up to 6 sparks for each project.
  - Claude names the thread. It posts the gist of each spark, then waits for you.
  - Under Started it is one entry with the titles of its sparks. **Put back** returns all of them, and so does **Not started** before the thread appears.
  - Its robot is that of the spark with the highest priority.
  - Its message holds one code for all its sparks. Only that code links them, not a title.
  - The page saves your request. The plugin in any awake thread of that project picks it up within about 15 seconds and sends it to the project's main chat, which starts the threads. Claude in the thread that sends it is not interrupted and uses no tokens. You have nothing to set up.
  - A thread is awake for about an hour after its last turn. When none is, the project's box says so, and Start copies the text and opens the project instead: paste it in the project's chat and send it. The page offers the same when no thread could send a request within 30 seconds.
  - Each new thread says what the work is, then waits for you. The main chat may ask you before it starts them.
  - A message to the main chat holds 1,700 characters, so the page cuts long sparks in it. The new thread reads the rest from your page when you tell it to begin.
  - The text holds a code for each spark, such as "Spark 1a2b3c", by which the page finds its thread, also when Claude leaves out the word "Spark". Without the code it looks for a thread with the same title.
  - If no thread is found after 15 minutes, you can pick it from a list. The likeliest come first: threads made soon after you pressed Start, with a title that shares the spark's words. This uses no tokens.
- **Alike sparks** of one project sit together in a dashed frame, with the words they share: "3 alike: map". **Combine into 1** and **Hand off as 1** then take one press for the whole group. Groups are listed first in their project, above the single sparks. No tokens are used.
  - Two to six sparks make a group when their titles share a telling word. Words that fit any spark, such as "add", "page" or "button", don't count, nor does a word in nearly all sparks of the project. "Maps" counts as "map", and a few words for one thing count as one, such as "guide" and "readme".
  - A spark with that word only in its text joins once two titles share it.
  - It goes by words, not meaning, and knows English best. So it can miss sparks that say the same in other words, and can put two together that only share a word.
  - **Not alike** splits a group. **Take out of group**, in a spark's details, takes out one. The page remembers this for those words, and Undo brings it back.
  - With **Select several** on, the frame has one button that selects its sparks, to change them together or leave one out.
  - Search and filters come first: a frame shows and sends only the sparks you see.
  - **Group**, in the bar above the sparks, turns the frames on or off, on all your devices. It is white while they are on.
- **Done?**, in the bar above the sparks, finds sparks that look like work with a thread, so that you can delete them. It looks in the projects you have in view and uses no tokens.
  - **Looks done** holds sparks whose thread is resolved. **Has a thread** holds the rest: the thread is still open, failed, or was open for under 2 minutes. Each thread is a link, with its status and the words they share.
  - Nothing is ticked at first, and nothing is deleted until you press **Delete**. **Undo** in the message brings the sparks back.
  - **Not the same** keeps a spark and leaves that thread out from now on. **Check them again** takes that back.
  - It compares a spark's title and text with the titles of the threads in its project, and of the sparks those came from. So it can miss work that is named in other words, and can show a spark that asks for a next step. A resolved thread doesn't prove that the work was done. Under a thread it says when the spark is newer than the thread's last use, or was saved in that thread.
- **When the thread appears**, the spark moves to Started and its robot grows up: the thread's robot has the same name and colours. If no thread is found after 15 minutes, you can pick it from a list or put the spark back.
- **To open the thread**, press **Open thread** in the message that says the spark has its thread, or the thread's title under Started. The page doesn't open it by itself. This uses no tokens.
- **Arrange the projects** with the six dots on each one. Your arrangement is saved for all your devices and uses no tokens.
  - Drag the dots to move a project. All projects close to one row while you do, and Escape gives up.
  - With a mouse, drag the left or right side of a project to make it wider, up to the whole width.
  - Press the dots for a menu that does the same, and to reset the layout.
  - A project is never wider than the page has columns for, so on a phone each one takes the whole width. Projects stay in order, so there can be a gap beside a wide one.
  - Until you move one, the project you used last comes first, by the same rule as the project buttons. After that, new projects come last.
- **Put sparks in your own order** by dragging the six dots on a card. A mouse can drag the whole card, and by touch you hold a card still for a moment first. The order is saved for all your devices and uses no tokens.
  - The project's cards close to their titles while you drag, and Escape gives up. The buttons **Move up** and **Move down**, in a spark's details, do the same without dragging.
  - Until you move one, a project's sparks are in order of priority. After that, a spark you add goes above the first one with the same or a lower priority. A new priority doesn't move a spark that you placed.
  - Drag a frame of alike sparks by its own dots to move it whole. A spark you drag out of its frame leaves the group, and Undo brings it back into the group.
  - While **Group** is on, a group moves only among the groups, and a single spark only among the single sparks.
  - "My order" under Sort shows your order. The other sorts don't change it, unless you drag a card there: then the order you see becomes that project's own.
  - **Back to priority order**, in a spark's details, drops a project's own order.
  - Dragging works within a project. To move a spark to another one, open it with its three dots and pick the project.
- **Drag a spark to the trash** to delete it. Hold a spark and a trash can comes up at the bottom of the window. Drop the spark in, and press **Undo** in the message within 10 seconds to bring it back. This uses no tokens.
  - Letting go anywhere else, or pressing Escape, deletes nothing. A swipe that starts on a card still scrolls.
  - A frame of alike sparks, held by its own dots, is deleted whole. The trash can says how many sparks that is.
  - **Delete**, in a spark's details, does the same without dragging. Use it for the spark you just added, while it is open under its box.
- **The Sparks tab** in the header opens the Sparks page, and the Threads tab to its right leads back. The Sparks number, first in the row of numbers, does the same: pressed on the Sparks page it goes back to your threads. Leaving the page saves a spark that is open.

## Model and effort

Each spark starts its thread at one of five levels. The page always writes a model and its effort as "Model: Effort", such as "Opus: High":

| Level | For | Model and effort |
| --- | --- | --- |
| Fable | The hardest work | Fable 5.2: High |
| Deep | Hard or risky work | Newest Opus: High |
| Standard | Most work | Project setting |
| Light | Small, clear jobs | Newest Sonnet: Medium |
| Quick | Look it up | Newest Haiku: Medium |

- **Pick one** in an open spark, in the bubble of a new one, or for several at once. The list shows the model and effort of each level. For Standard that is what most threads of the project run on, once three or more agree. A dashed border means that the level is suggested.
- **Project setting** is the model and effort you set for new threads in Claude, under Project settings > General > Threads ([Claude's guide](https://code.claude.com/docs/en/claude-projects)). Any level can use it. The page can't read that setting, so Options says what most threads of each project run on.
- **Suggestions** come from the spark's words and use no tokens. They follow Claude's advice on [models](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) and [effort](https://code.claude.com/docs/en/model-config).
  - Careful, the usual setting, suggests Light for small, clear jobs.
  - Risky work, a hidden cause, or something that still fails after a try says "Deep suggested".
  - Very large work that also hides its cause or beat an earlier try says "Fable suggested". That is rare.
  - Both are hints: the spark runs on Standard until you pick the level.
  - Thrifty also suggests Quick for short questions, and Light for all that is not a bug, a build or a design. Off leaves every spark at Standard.
  - Light and Quick are suggested only where they are less than what the project usually runs on, and Deep only where it is more.
- **Anything above Standard asks first.** A popup shows Standard beside your pick and, when the model differs, how much more it costs per token. Nothing changes until you confirm. The same goes for raising the model or effort of a running thread.
- **Fable asks for more.** You have to tick a box each time before its button works, and "Use Deep instead" is beside it. It is never picked for you, it can't be the model of another level, and sparks that share a thread use it only if you picked it for all of them. On Max and Ultra it counts toward your weekly limit, up to half of it. On Pro it is paid with usage credits ([Fable on your plan](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan)).
- **Versions.** "Newest" moves on by itself when Claude brings out a new version. Opus 5.5, Opus 5 and Sonnet 5.5 can be picked by hand, for a level or a running thread, and the page says what is newer and whether it costs less. It never suggests an older version: none costs less than the newest, and Opus 5 costs more.
- **Change levels**, at the bottom of the list, opens Options > Sparks. There you set the model and effort of each level. It asks before one goes above Standard. A level that uses the project setting counts as above Standard when that is more than what Standard sets, or when the page can't tell.
- **Sparks that share a thread** use the highest level you picked, or the highest suggested if you picked none. Fable is the exception above.
- **A thread that already runs** shows its model and effort on its card. Press it for a list of both. The thread's own plugin makes the change, within 15 seconds while the thread is awake, else when it next runs. Until then you can cancel it. On a phone it is in the card's menu, under "Change model or effort". While a thread is awake with a plugin older than 0.41, its list leaves out Fable and older versions, and says so.

What it saves depends on the work. At list prices Sonnet 5.6 costs half of Opus 5.6 per token ([prices](https://platform.claude.com/docs/en/about-claude/pricing)). Claude does not publish how plan limits weigh each model, only that the model and the effort count ([usage limits](https://support.claude.com/en/articles/11647753-understanding-usage-limits)).

Changing the model of a long thread first costs tokens, because the new model reads the whole thread again. Changing only the effort does not on recent models ([prompt caching](https://code.claude.com/docs/en/prompt-caching)).

### Backups

The plugin saves your page's data to a second private page, "Control Center Backup", which it makes the first time. It saves at most every 15 minutes in your whole account, only while a thread is awake, and only what changed. No tokens are used.

It keeps every backup of the last 3 hours, one an hour for a day, one a day for 30 days, and one a month after that. If more than half of your sparks disappear at once, the backup from before that stays for good.

To also keep the backups as files on a Windows computer:

1. On your page, open **Options**, then **Backup**, and press **Open backups**.
2. In the Claude desktop app, press **Install on this computer** on that page, or **Install as app** in its menu. Open it from then on as an app.
3. In the app, press **Allow and start**. It writes each backup to "Control Center backups" in your Documents, or a folder you pick.

Keep the app open, also minimized, to keep getting files. It catches up when you open it again. It keeps the newest 10 files and one a day for 30 days, and touches no other files. Every file holds all of your data as plain text, so keep the folder private.

To get your data back, open **Options**, then **Backup**, on any Control Center page, press **Choose a file**, and pick the newest one. Without the app, **Download** on the backup page gives you the same file.

- **To stop,** turn off "Back up by itself". If you delete the backup page while it is on, the plugin makes a new one.
- **If you share the backup page,** the plugin stops saving to it, and your page says so.
- **Both pages are in the same Claude account.** Only the files on your computer are outside it.


## Resource use

As of plugin 0.49.0, for one thread:

| What | How much |
| --- | --- |
| Tokens | None for keeping the page up to date and for sparks added on the page or in a thread. A thread you hand to Claude uses what Claude's work there takes. Writing the test checklist of a version takes its thread about 1,000 for six changes. Where "Hold finished work" is on, its rule adds about 170 that Claude reads along in each thread. The `spark` skill adds its short description to what Claude reads, and saving from a main chat takes one reply there. Starting a spark uses more: see [Sparks and tokens](#sparks-and-tokens). |
| After a turn starts or ends | Two short reports each time, one when another turn follows within 25 seconds, usually 8 to 14 small requests per report, and a few more when its branch moved, plus one for each thread whose machine is on (30 at most). The first report after updating also asks once about threads whose machine is off |
| Idle, first hour | 2 small requests every 15 seconds, plus a report every 5 minutes: about 700 requests in the hour, plus up to 12 for each other thread whose machine is on |
| Idle, hours 2 to 12 | 3 small requests every 5 minutes. While a usage limit is reached, the same as in the first hour until 15 minutes after the reset |
| While a thread waits for room | About 6 more small requests a minute in one thread of each project |
| After that | Nothing until the thread runs again |
| Usage limits | At most 3 small requests a minute, only while a thread is active |
| Wins of the week and personal bests | No tokens. The page works them out from the other records |
| Development time | No tokens. It goes along with the usage readings. Only when a turn ends within a minute of the last reading do up to 3 more small requests follow, tried up to 4 times if saving fails |
| Storage | Roughly 5 to 30 KB per project, more with many open threads or long replies, and 10 to 250 KB per day of usage readings, about 1 KB per day of times per project, 50 to 80 KB per busy day of token use, and a few KB for each version to test, in your own page's database |
| Backup | No tokens. At most every 15 minutes in the whole account about 20 to 30 small requests, more the first time and when much changed. The first backup takes about as much storage as your page's data, and each later one what changed, in the backup page's own database |
| Page update | About 1,200 KB, once per new page version |

The request counts come from the code and vary with how many threads changed. Claude can stop a quiet thread's machine sooner than 12 hours, which ends its requests early. Setting up uses the tokens of the first message you send in a thread, as any message does.

### Levels and tokens

Suggesting, showing and changing a level uses no tokens. A spark that starts at another level than Standard adds about 40 tokens to the message for the main chat.

### Sparks and tokens

Adding sparks on the page or in a thread is free. Turning one into a thread is not: only the project's main chat can start a thread, and it reads its whole conversation each time it answers.

Measured in one project on 2026-12-31, starting one spark with a main chat of about 293,000 tokens on Opus 5.6:

| What | Tokens read | Of these, new to the cache |
| --- | --- | --- |
| The main chat starts the thread | 586,000, as it read itself twice | 1,300 |
| The main chat, when the thread reports back | 295,000 | 1,800 |
| The new thread's first message | 90,000 | 53,000 |

Together this was roughly 1% of the 5-hour limit on the plan used. Yours will differ with the size of your main chat, your model and your plan.

The main chat was still cached, which keeps this low. Claude keeps a conversation cached for an hour after its last use on a subscription ([prompt caching](https://code.claude.com/docs/en/prompt-caching)), and cached tokens cost a twentieth of the normal price on Opus 5.6 and Sonnet 5.6 ([prices](https://platform.claude.com/docs/en/about-claude/pricing)). After a quiet hour the next message reads the whole chat at full rate, which costs many times more.

To use fewer tokens:

- **Start sparks while the project's box says "Cheap to start until"** a time. That is within an hour of the main chat's last turn. The box also shows how large the main chat is.
- **Start several at once.** Sparks of one project go in one message, so the main chat reads itself fewer times. Each thread still costs its own first message.
- **Combine sparks that belong together.** They share one thread, so there is one first message instead of one for each spark: in the measurement above, about 53,000 fewer new tokens for each thread you avoid. That thread then reads all its sparks each time it answers, so keep unrelated work apart.
- **Cut a screenshot to the part that matters.** Adding one is free and the words that name it in the message take about 70 tokens, but the thread pays for each picture it opens: 2,691 tokens for a full 1920 x 1080 screen, and at most 4,784 for the largest ([how images count](https://platform.claude.com/docs/en/build-with-claude/vision)).
- **Add sparks on the page or in a thread**, not in the main chat.
- **Choose a smaller model for the main chat.** In Project settings > General, set Coordinator to Sonnet 5.6. The tokens stay about the same, at half the price of Opus 5.6. Haiku 5.5 costs less still, but suits simple tasks. Neither has been tested as a main chat with this plugin. Threads keep their own model. Switch after a quiet hour, because the first message on a new model reads the whole chat at full rate.
- **Keep long discussions in threads.** The main chat gets larger with everything said in it, and every later answer reads it again. In testing it also woke for each message in a thread and for each reply.

## What it saves

Everything goes to your own page's database, and the screenshots of sparks to Claude's storage for that page.

- For each open thread: title, state, when it was made, last activity, whether its machine is on, how full its context is, its model and effort, and the newest checklist, open question, request and reply as written (cut to length), and the code of the spark it grew from.
- The branch of each thread, and until an hour after it is resolved what that branch changed: the changed lines and a few around them, at most about 900 KB. Which files you marked seen. It is left out of the backups. See [Code changes](#code-changes).
- The newest link to a file you can install or try, such as an APK.
- For a working thread, what it is doing now. For a failed or stopped one, how its last turn ended. For one that a usage limit stopped, when the limit resets and whether Claude goes on by itself.
- The size of each project's main chat, when it last answered and whether its model changed since.
- Your last request to start sparks in each project, with the text that was sent.
- The threads you handed to Claude, when, and whether that arrived.
- What it learned about Claude's limit on machines, the threads waiting for room, and the threads released, closed or brought back. To see whether that limit stopped the project's main chat, it reads the newest messages there and saves only the time.
- Your sparks: title, text, screenshots, project, where each came from, priority, level, the thread it became, which ones share a thread, the words by which you said that it is not alike, and the threads you said are not the same.
- The checklist of each version to test, which its thread writes, and your answers and notes on it.
- When each project last reported, and the time and kind of its last failed report, without the error itself.
- When you last opened each project or one of its threads from the page.
- Your options, your own order of threads, which cards you marked reviewed, where finished work is to wait, the Claude plan you picked, and which settings the page asked you about. Which usage alerts were already given is kept in the browser only.
- The model and effort of each level, and the changes you asked for in threads that run.
- At most once a minute, a usage reading: the account's 5-hour and weekly limits, the running thread's token totals, when its turns started and how long they took, and when you wrote in it (the time only).
- While Game features is on: which threads you cleared each day, when and how, the wins of each week that is over with the titles of its finished threads, and your personal bests.
- At most once a minute, token use by the hour for each thread and main chat: sums by model, effort, skill, plugin, connector and subagent, never any text.
- A copy of all this on the second private page, except what the plugin can report again, and files on your computer if you install that page as an app. See [Backups](#backups).

## What it changes

It makes two private pages in your artifacts: Control Center, and Control Center Backup for [backups](#backups). It brings both up to date, and takes old backups out of the second one. It also gives the first one the permission to keep files, which the screenshots of sparks need. Only you can add or open them. A page that you share doesn't get it.

Where you switched "Hold finished work" on, the plugin adds a fixed rule to the instructions of each new thread in that project: finish and test, then wait for one release. The page saves only for which projects it is on, never the words.

When you rename a thread on the page, the plugin in that thread gives it the new name in Claude. Claude refuses this for a thread you named yourself in Claude. The page then shows that the new name applies only there.

When you move a card into or out of Resolved, the plugin in that thread resolves or reopens it in Claude. This is the only status Claude lets a thread change. Other moves show only on the page. If the thread is no longer running, the page says that the move applies only there.

When you pick a model or an effort on a thread's card, the plugin in that thread sets it in Claude, once. It takes only Opus, Sonnet and Haiku, the older versions named above, and Fable if you ticked the box for it. It waits up to 30 days for a thread that sleeps, and the page says so if Claude refuses.

When you press Start or Hand off on a spark, the plugin in one of that project's threads sends one message to the project's main chat, or a few when there are many sparks. It sends only what your page asked for, once, and nothing older than 2 minutes.

When you hand a thread to Claude, the plugin in one of that project's threads sends that thread one message, once, and nothing older than 2 minutes. In its own thread it gives Claude the message as a prompt from the plugin. Claude then starts to work there.

When you press Close, Release or Bring back, the plugin in one of that project's threads archives or unarchives that thread, once, and nothing older than 2 minutes. When Claude's limit is reached and a thread waits for room, it also archives resolved threads by itself, and sends the waiting thread, or the project's main chat, a short message to go on.

## When it runs

- When a thread starts or finishes a turn, and when it updates its checklist.
- Every 5 minutes, for an hour after a thread's last turn. While a usage limit is reached, until 15 minutes after the reset, at most 12 hours after that turn.
- After a report, at most every 15 minutes in the whole account, a backup. In between it looks whether the backup app was installed or works again, but only while the page waits for that.
- When you press Start, rename a thread, change its model, move a card, hand one to Claude, close one or release one on the page (checked every 15 seconds in that same time, then every 5 minutes for up to 12 hours, while the thread's machine is up).
