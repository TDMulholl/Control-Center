# Known limitations

What Control Center can't do, or gets wrong, and what you can do about it. The page lists them too: press Known limitations at the bottom.

Checked for version 2.41. 199 in all: 0 critical, 4 high, 33 medium, 162 low.

<!-- Made from limitations.json. Change that file, then run: node scripts/release.mjs list -->

## High

You could miss something that needs you, or Claude could do something you did not want.

### Alerts work only while the page is open

Sounds, messages and the count in the tab title come from the page itself. With the page closed, on a computer or phone, nothing tells you that a thread is waiting.

- **What you can do:** Keep the page open.
- **Who can fix it:** Control Center
- **Area:** Alerts

### Project main chats are not on the page

Only threads have cards. A question or failure in a project's main chat does not show, count or alert.

- **What you can do:** Check main chats in Claude.
- **Possible fix:** The plugin already reads each main chat's size and last turn, so showing whether it is waiting may be possible. Not tested.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Claude Handoff's "don't merge, release or delete" is an instruction, not a lock

Claude is told to leave steps that can't be undone to you. Only the thread's own permission settings can stop it.

- **What you can do:** Hand over only threads whose permissions you are happy with.
- **Who can fix it:** Claude or the browser
- **Area:** Claude Handoff

### A project with several hundred threads stops updating

A project is kept in one document of 256 KB, and every thread the project ever had stays in it, resolved ones too. The more threads there are, the less room is left for replies, so more of them are shortened, at last to 300 characters. At about 400 threads nothing fits any more: the project's cards stop updating, and the page may not say so.

- **Possible fix:** Keep resolved threads in documents of their own.
- **Who can fix it:** Control Center
- **Area:** Data

## Medium

Something is wrong or missing, but you can see it or work around it.

### Statuses of a quiet project can be old

A project reports only while one of its threads is awake. After 15 minutes its button says how old the last report is: amber when a thread was working then, grey when nothing was. The cards themselves don't say it, and a thread you resolve in Claude in a quiet project changes here only at its next report.

- **What you can do:** Press the dish beside the title to sync, or open a thread in that project.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### Most buttons need an awake thread in the project

Start, the sync dish, Rename, moves to or from Resolved and Claude Handoff are carried out by the plugin in a thread that ran in about the last hour. Rename and Resolved need that very thread.

- **What you can do:** Start and Claude Handoff offer text to paste. For the rest, open the thread in Claude.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### Work outside projects is not on the page

Ordinary chats, and Claude Code sessions that are not project threads, never appear.

- **What you can do:** Do work you want to track in a project.
- **Who can fix it:** Control Center
- **Area:** What is shown

### A project appears only after a new thread has run there

Threads that ran before the plugin was installed do not bring their project onto the page.

- **What you can do:** Start one thread in each project.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Statuses are partly judged from wording

Claude says only that a turn ended. Whether that means Ready for review, Idle or waiting on a build is worked out from the words of the last reply, so it can be wrong.

- **What you can do:** Move the card by hand.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Status and priority rules know only English

Finished work described in French or German went to Idle, not Ready for review. The page itself is in English only.

- **Who can fix it:** Control Center
- **Area:** Statuses

### A change in Claude's own tools could stop the updates

The plugin reads threads through Claude's project tools. Those answers have no published promise to stay the same that we found.

- **What you can do:** Update the plugin.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### A move or snooze that could not be saved gives no message

The change shows, then is gone after a reload. Options and sparks do say so.

- **What you can do:** Reload the page to check that an important change held.
- **Possible fix:** Use the message that sparks have.
- **Who can fix it:** Control Center
- **Area:** Data

### Any of your Claude sessions can change the page's data

The database is private to you, but every session on your account that has the artifact tools can write to it. That includes a request to start a thread, which the plugin sends as if you had pressed Start.

- **What you can do:** Be careful with untrusted files in any thread.
- **Possible fix:** Have the plugin check that a request matches a saved spark. That narrows it but does not close it.
- **Who can fix it:** Control Center
- **Area:** Data

### At the account's task limit new work cannot start

New threads can't start, and the main chat's spark skill failed to load once. Claude does not publish the number.

- **What you can do:** Archive idle threads.
- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### Starting a spark uses tokens in the main chat

Only a main chat can start a thread, and it reads its whole conversation to do so. After a quiet hour that costs much more.

- **What you can do:** Start several at once while the box says "Cheap to start".
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### Threads can run an old plugin for hours

A thread loads a new version only when its cloud machine starts, and nothing found can force that. Its new features are missing until then.

- **What you can do:** The footer names those threads. A new thread has the new version.
- **Who can fix it:** Claude or the browser
- **Area:** Updates

### Only Resolved reaches Claude

Every other move shows only on this page, and ends when the thread has something new.

- **Who can fix it:** Claude or the browser
- **Area:** Moving cards

### Claude refuses some renames

A thread that you named in Claude yourself keeps that name there, and the new one shows only on this page.

- **What you can do:** Rename it from the thread's own menu.
- **Who can fix it:** Claude or the browser
- **Area:** Moving cards

### No sound until you click on the page

Browsers block sound on a page that was just opened.

- **What you can do:** Click anywhere once after opening it.
- **Who can fix it:** Claude or the browser
- **Area:** Alerts

### Claude Handoff may not get past a waiting approval

The words can reach the thread as a message from another thread, and one that waits for your approval may still ask. Tested only with simulated threads.

- **What you can do:** Answer the approval in the thread.
- **Who can fix it:** Claude or the browser
- **Area:** Claude Handoff

### Screenshots are not in a backup

They are in Claude's storage for your page, and go with it when the page is deleted. A backup holds the sparks, and which pictures each had, but not the pictures. In a new page they show as "Gone".

- **What you can do:** Keep the files of screenshots that you can't make again.
- **Possible fix:** Copy them to the backup page too.
- **Who can fix it:** Control Center
- **Area:** Sparks

### The room left under the task limit is an estimate

Claude does not publish how many cloud machines can be on at once. The plugin learns it from starts that work and starts that are refused, so the counter says "limit not known yet" until the first refusal, and can be off by a few. Projects without the plugin are not counted, and reports can be 15 minutes old.

- **What you can do:** Read the counter as "about".
- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### Releases and retries need an awake thread in the same project

A thread stopped by the task limit is tried again, and Release and Bring back work, only while another thread of its project is awake with plugin 0.34 or newer. Otherwise the thread shows under Failed as before.

- **What you can do:** Release something in another project, or write in the thread again.
- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### "Safe to release" goes by a thread's last report

The list can't see files that a thread changed and never saved or pushed. It judges resolved threads by that alone, and idle ones by their steps, their last reply and 30 quiet minutes.

- **What you can do:** Open a thread first if you are not sure it saved its work. A released one can be brought back for a day.
- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### A spark's level may not reach its new thread

The page asks the project's main chat to start the thread with that model and effort. Claude does the starting, so it can miss the request, and the page can't make it. The first three sparks set to Light did start on it.

- **What you can do:** Look at "Runs on" on the thread's card, and change it there.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### Changing a running thread's model is not proven in real use

The plugin uses Claude's own tools for it and says if they refuse, but it was tested with stand-ins only. It also happens only while the thread is awake, or when it next runs.

- **What you can do:** Check the model picker inside the thread after the first few changes.
- **Who can fix it:** Control Center
- **Area:** Cards

### Starting a thread on Fable is not proven in real use

The page sends Fable by its full name. That Claude takes it, for a new thread and for one that runs, was tested with stand-ins only, because a real try uses Fable.

- **What you can do:** Look at the model on the thread's card after the first one.
- **Who can fix it:** Control Center
- **Area:** Sparks

### Backup files reach the computer only while the backup app is open

Claude lets only an installed app write files, and nothing starts it with Windows by itself. Without it, backups are only in your Claude account, beside the page they protect.

- **What you can do:** Keep the app open or minimized. It catches up when you open it.
- **Who can fix it:** Claude or the browser
- **Area:** Data

### A thread on an older plugin still makes room by itself

"Make room by itself" under Options works only in threads that run a plugin that knows it. Others can still archive the thread resolved longest ago.

- **What you can do:** Update the plugin. An archived thread can be brought back.
- **Who can fix it:** Control Center
- **Area:** Plugin

### Token use can't show skills of main chats

For a project's main chat Claude gives only running totals. Its skills, plugins and connectors are not known, and its tokens count for the hour in which a thread next looked.

- **What you can do:** Look at threads for skills.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### "Waiting for release" goes by a thread's words

It needs "Waiting for build" or "Waiting for release" at the start of a line or of a sentence in the first paragraph, or an answer that says the work "still waits for release", in English. A thread that says it another way stays under Ready for review. Once it was seen it is remembered, also when you drop the work: only new work, a release, or a reply that says it was merged or released ends it. New work without a checklist is not noticed.

- **What you can do:** Put the wording in the project's instructions. Resolve a thread whose work you dropped, or move its card by hand.
- **Who can fix it:** Control Center
- **Area:** Statuses

### A sleeping thread is resolved on this page only after a release

In Claude a thread can only resolve itself, and waking it would use tokens.

- **What you can do:** Resolve it in Claude yourself, or write in it.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### Analysis is worked out from wording

It needs the word "analyze" in the spark, the title or your last message, or one of them to start with a word such as assess, suggest or compare, in English. Without that, an assessment stays in Ready for review or Waiting on you. Whether Claude needs you or has built something is read from the newest reply only, and can be taken wrongly.

- **What you can do:** Move the card by hand, or tell your threads to start a line with "Analysis to go through".
- **Who can fix it:** Control Center
- **Area:** Statuses

### A test checklist is only as good as the thread that wrote it

The thread that built a version writes the steps, so one can be wrong or missing. Its thread is asked to try each check in the test copy first, but the page can't see whether it did, and "Works" is only your word. Threads or buttons that a step named were missing from the copy a few times.

- **What you can do:** Press Problem and say that the step is wrong, or open the thread that made the change.
- **Who can fix it:** Control Center
- **Area:** Statuses

### "Hold finished work" is an instruction, not a lock

The plugin tells Claude to wait for one release, but doesn't stop it. If the page can't be read when a thread starts, or the thread runs an older plugin, it isn't told at all.

- **What you can do:** Protect the main branch on GitHub if nothing may go out without you.
- **Who can fix it:** Made this way on purpose
- **Area:** Plugin

### "Already done?" goes by words, and a resolved thread may not have done the work

It compares titles, so it misses work that is named in other words, and shows sparks that only share words with a thread. It can't tell whether a resolved thread finished its work, and looks only in the spark's own project.

- **What you can do:** Open the thread before you delete. Undo brings the sparks back for 10 seconds.
- **Possible fix:** Letting Claude read the sparks and threads, which takes tokens each time.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

## Low

Small, rare or cosmetic.

### A question in the middle of a very long reply can be missed

The plugin keeps the start and the end of a long reply, 6,000 characters in all unless you change it under Options. A question in the part left out isn't seen, and if Claude marks the thread as done, it goes to Idle. Threads on a plugin older than 0.33.0 still keep only the first 3,000 characters.

- **What you can do:** Under Options, in Threads, set "Read long replies" to More.
- **Possible fix:** Look for questions in the whole reply before it is shortened.
- **Who can fix it:** Control Center
- **Area:** Statuses

### In a very busy project, a list from Claude can be under Idle instead of Analysis

When a project has very many long replies open, the plugin shortens the quietest ones so that everything fits. A list or an analysis that lost its middle that way can be under Idle. The open page keeps the full reply once it has seen it, but a page that was just opened may not have seen it yet.

- **What you can do:** Resolve or close threads you are done with, so that there is room for whole replies.
- **Possible fix:** Work out the section before the reply is shortened.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Installing in a terminal does not reach your projects

A plugin installed with the terminal command stays on that computer. Threads in your projects do not get it, so they do not show on the page.

- **What you can do:** Install it on claude.ai, as the README says.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### The install steps can fall behind claude.ai's menus

Each change is checked against the plugin's names, repository and terminal command. The names of claude.ai's menus and buttons can't be checked that way.

- **What you can do:** If a name differs, look for the closest one under Customize, then Plugins.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### A release does not reach the page by itself at once

The plugin replaces the page only when a thread starts with the new version of the plugin.

- **Who can fix it:** Claude or the browser
- **Area:** Updates

### Wins of the week can miss something

Threads that you dealt with are known from January 1, 2027. Later ones are missed when their project's plugin is older than 0.37.0 or sent no reading, and threads that you only marked reviewed while Game features was off. A version counts only if it was built as a batch or had a testing checklist. A personal best that you undo after the message about it stays.

- **What you can do:** Keep Game features on and the plugin up to date.
- **Who can fix it:** Control Center
- **Area:** Reports

### Freeing up space has no Undo on the page

What you free up under Page storage is deleted. Backups hold it for about a month. Screenshots are in no backup, and neither are quiet projects, which come back by themselves.

- **What you can do:** Under Options, in Backup, choose a backup file from before. It brings back everything that is missing, not one part.
- **Who can fix it:** Made this way on purpose
- **Area:** Data

### The warning that storage is nearly full needs the automatic backup

The plugin reads how full the page is when it makes a backup. With Back up by itself off, only the Page storage report shows it, once you open it.

- **What you can do:** Open Reports, then Page storage, now and then.
- **Who can fix it:** Control Center
- **Area:** Data

### Daily records stay until you clean up

A busy day adds 300 to 400 KB. The page's data can hold 100 MB, so after roughly a year of busy days it is full, and then nothing new saves. Nothing is deleted by itself.

- **What you can do:** Open Reports, then Page storage, and free up space. From 80% full the main page reminds you.
- **Who can fix it:** Made this way on purpose
- **Area:** Data

### The last save wins between two devices

Settings are saved as a whole. Changes made on two devices at the same moment, or while one is offline, can undo each other.

- **Who can fix it:** Control Center
- **Area:** Data

### Older checklists and questions drop off a card

The plugin reads a thread's last 30 messages. A checklist, question or request before those is not shown.

- **What you can do:** Open the thread.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Today's activity can miss events

Events replaced while the page was closed are not saved, and a day holds at most 400.

- **Who can fix it:** Control Center
- **Area:** What is shown

### Search looks only at thread and project names

Words inside messages are not found.

- **What you can do:** Search in Claude.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Hiding a project hides only its button

Its threads stay on the page and in the numbers. A project deleted in Claude also stays, because nothing removes it.

- **What you can do:** Filter by project, or turn off its alerts.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Very large projects are not read in full

One report covers up to 1,000 threads, reads the messages of 12, and asks about the machines of 30. Messages not read catch up in later reports.

- **Who can fix it:** Made this way on purpose
- **Area:** Plugin

### The machine pad is partly a guess

"On" means that Claude says connected, which can last over an hour after a turn. With no recent report a pad shows as off.

- **What you can do:** Point at the robot to see whether it is an assumption.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Usage is read only while a thread is active

Between turns the numbers are as old as the last reading. The forecast assumes that your recent pace goes on. For a day after a plan change, the weekly limit warns only when it would run out soon. A plan change that lowers a limit by less than 3 points and starts no new 5 hours isn't noticed.

- **What you can do:** Point at a limit on a wide page to see when it was read.
- **Who can fix it:** Claude or the browser
- **Area:** Usage limits

### Phones show no usage forecast

Only the two screens in the header show there.

- **Who can fix it:** Made this way on purpose
- **Area:** Usage limits

### You cannot order the cards within a section

They follow fixed rules for each status.

- **Who can fix it:** Made this way on purpose
- **Area:** Moving cards

### Sparks have size limits

A spark holds 4,000 characters, a message 50 sparks, and Combine 6. The main chat gets at most 1,700 characters in a message, so long texts are cut and the thread reads the rest later. A message with a file goes to Claude, not to Sparks.

- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### A removed screenshot can stay in storage

The file is deleted once Undo is gone. The same goes for the screenshots of a resolved thread, an hour later. The pictures of a problem that was fixed before a release stay too. If you close the page just before that, or a spark is deleted elsewhere, the file stays in your page's private storage, which holds 1 GB and 5,000 files.

- **What you can do:** Open Reports, then Page storage, tick Unused screenshots and free up space.
- **Who can fix it:** Control Center
- **Area:** Sparks

### A thread that you open again has no screenshots

The screenshots of a spark are deleted an hour after its thread is resolved, also when you moved its card to Resolved by hand. This happens only while your page is open.

- **What you can do:** Send the picture again in the thread.
- **Who can fix it:** Control Center
- **Area:** Sparks

### Screenshots are made smaller, and a very long one can't be read

A picture is saved with at most 2,000 pixels on its longest side and 1 MB, so that a thread can open it. Small text in a shot of a whole long page gets too small to read. A moving picture keeps its first frame.

- **What you can do:** Cut out the part that matters. A spark holds 5 pictures.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### A new thread depends on the main chat to hear of its screenshots

The main chat can't pass pictures on, so it passes on where they are. If it leaves that out, the thread doesn't open them.

- **What you can do:** Tell the thread to open the screenshots of its spark on your Control Center page.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### The main chat may ask before it starts a thread

The request reaches it from a thread, not from you, so it may ask you first. Usually it doesn't.

- **What you can do:** Answer it in the main chat.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### A combined thread stopped by the task limit is linked late

Its first message carries the code that links it to its sparks. If the task limit stops that message, the sparks wait under Starting until someone writes in the thread and its reply has the code. After 15 minutes the thread can also be picked from a list.

- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### Pinned projects and the app's icons are not known

The page cannot read them, so its project order and icons are its own.

- **What you can do:** Set them under Options, in Projects.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### The phone's keyboard can cover the lower part of Add spark

The app may not tell the page that the keyboard is open. The popup is at the top of the screen for that reason, so the words, the category and the Add spark button show on an upright phone, but the priority, level and screenshot can be under the keyboard. On a phone held sideways only the words may show.

- **What you can do:** Close the keyboard to see the rest, or scroll inside the popup.
- **Who can fix it:** Claude or the browser
- **Area:** Phone

### Android asks "Open this website?" at each link

It is the app's own check. Nothing found skips it.

- **Who can fix it:** Claude or the browser
- **Area:** Phone

### The page must keep its title and stay private

The plugin finds the page by the name "Control Center". A renamed page is replaced by a new one, and a shared page gets no updates.

- **Who can fix it:** Made this way on purpose
- **Area:** Updates

### Claude judges what counts as a new look

A handed-off thread is told to stop for your pick before it builds a new look. That is an instruction, so it may still pass over a small change. Threads handed off before this version were told to choose the look themselves.

- **What you can do:** Say in the note which looks you want to see first, or write it in the thread.
- **Who can fix it:** Claude or the browser
- **Area:** Claude Handoff

### The usage guard goes by the last reading

It asks first at 80% of the 5-hour limit, 90% of the weekly one, or when one would run out within the hour. Before the first reading, or after a reset, it can't warn.

- **What you can do:** Look at the usage screens in the header.
- **Who can fix it:** Control Center
- **Area:** Claude Handoff

### Several handoffs at once can reach Claude's task limit

Up to 6 threads start at about the same time. Those over the limit go to Failed, and they use the 5-hour limit faster together. What an item costs can't be told in advance.

- **What you can do:** Hand off a few at a time.
- **Who can fix it:** Claude or the browser
- **Area:** Claude Handoff

### The main chat may still ask before it starts a handed-off spark

The handoff goes in the start message. A project rule that new threads wait, or the main chat's own caution, could win.

- **What you can do:** Answer it in the main chat.
- **Who can fix it:** Claude or the browser
- **Area:** Claude Handoff

### A spark's guessed category can be missing or wrong

The page guesses from English words in the title only, so some sparks stay without a category.

- **What you can do:** Pick the category by hand. It then stays.
- **Possible fix:** Add words to the rule. Asking Claude would cost tokens for each spark.
- **Who can fix it:** Control Center
- **Area:** Sparks

### A spark saved as "Other" before 2.15 is guessed again

Earlier versions saved "Other" for every spark that was typed in, so the page can't tell a choice from none.

- **What you can do:** Press the wrong category in the opened spark to take it off.
- **Who can fix it:** Control Center
- **Area:** Sparks

### A wide project can leave a gap beside it

Projects on the Sparks page stay in your order, so when a wide one doesn't fit next to another it starts a new row and the space stays empty.

- **What you can do:** Move a narrower project next to it.
- **Who can fix it:** Control Center
- **Area:** Sparks

### Project widths don't show on a phone

A page with room for one column shows every project at its whole width, and its menu has no widths. The order is the same on all devices.

- **What you can do:** Set widths on a computer.
- **Who can fix it:** Control Center
- **Area:** Sparks

### An open new spark covers the sparks under it

In a window wider than a phone, the speech bubble of the spark you just added lies over the first sparks of its project, and over the project below if the list is short. Since 2.33 it is one row taller, because its level always shows. Moving with the Tab key can reach a spark that is covered.

- **What you can do:** Press Done, or Escape in the bubble or its add box.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Getaways ignore a device's "less motion" setting at first

Handing off a spark plays the truck, saucer or train even when Windows "Animation effects" is off or the device asks for less motion, like the page's other robots.

- **What you can do:** Turn on "Less motion when this device asks for it" under Options, in Robots and fun.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### A building site can look different on another device

How far it was built is kept in each browser, because the plugin saves no history of steps. After steps were added to a checklist, another device shows a little less of the same building.

- **What you can do:** Go by the bar and the number of steps, which are the same everywhere.
- **Who can fix it:** Control Center
- **Area:** Cards

### The context warning can be old or missing

How full a context is comes from the last report, for the 30 threads with the latest activity, and only once a thread in that project runs plugin 0.28.0 or newer.

- **What you can do:** Open the thread to see the current number.
- **Who can fix it:** Control Center
- **Area:** Threads

### The animation library leaves out whole scenes

It shows what one robot does. Of the robot room it has the celebrations. Other scenes that fill the page or the header, such as a getaway, a lift-off and the packing line, are not in it.

- **What you can do:** Play the lift-offs and finishes under Options &gt; Robots and fun &gt; Celebrations. See the others where they happen, such as by handing off a spark.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### An aura can show an older model or effort, or none

It goes by the last report of the thread's plugin. After a change inside Claude it stays as it was until the next report, and a thread whose model or effort was never reported has none.

- **What you can do:** Open the thread to see what it runs on.
- **Who can fix it:** Control Center
- **Area:** What is shown

### A wide aura is cut at the left of a card

With a tool beside it, such as an easel, the robot stands near the left outline of its card. The aura has the robot in its middle, so its left edge has no room, most on a phone.

- **What you can do:** Pick a smaller size for that aura under Options, in Robots and fun.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### The light on a card, and a card you jump to, ignore a device's "less motion" setting at first

The light that runs along the outline moves even when the device asks for less motion, like the robots. So does a card when you jump to it.

- **What you can do:** Turn on "Less motion when this device asks for it" under Options, in Robots and fun. "Card movement" below it is only for cards you jump to.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### A short card beside a tall one has blank space

Cards in a row are as tall as the tallest. Opening Show more or a checklist on one makes its whole row taller.

- **What you can do:** Close the tall card's checklist, or use Compact view.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### The pinned rows leave less room for cards

With the header, the status numbers and usage limits keep about 315 to 335 pixels at the top of a computer window, and somewhat less on a phone. Windows up to 500 pixels high, such as a phone on its side, pin only the header.

- **What you can do:** Use a taller window.
- **Who can fix it:** Made this way on purpose
- **Area:** Layout

### The pinned spark controls take room, and scroll away in a low window

On the Sparks page the header, numbers, usage limits and spark controls keep about 450 pixels at the top of a computer window and about 440 on a phone. Where that would leave less than 200 pixels for sparks, the controls scroll away with the page, so on a phone they stay only in a window of about 700 pixels or more. On a phone they also scroll away while sparks are selected, because their bar at the bottom is tall.

- **What you can do:** Use a taller window, or scroll up to the controls.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Automatic retries and making room are not yet seen in real use

Release works in real use. Bring back, the retry of a thread that the limit stopped, and archiving by itself when it is full have only run in tests. That the freed room lets a refused thread start is likely, not proven.

- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### Many long replies in one project are shortened

A project's data can't be larger than 256 KB. When its replies need more than about 170 KB, the oldest ones keep less, at least 1,000 characters each, or 300 in a project with hundreds of threads, so "Read long replies" doesn't apply to them until there is room.

- **What you can do:** Resolve threads you no longer need.
- **Possible fix:** Save each thread's reply in a document of its own.
- **Who can fix it:** Claude or the browser
- **Area:** Data

### A build over 2 hours can be below others when its machine is off

Urgent threads come first, then those whose machine is on. A build that takes over 2 hours doesn't count as urgent, so it can be further down when its machine is off. A machine that is on without a report in the last 15 minutes counts as off.

- **What you can do:** Scroll past the cards with a lit pad. The page also alerts you about such a build.
- **Possible fix:** Count a build over 2 hours as urgent too.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### In your own order, an urgent thread doesn't move up by itself

A section you put in your own order keeps it, except that a version that waits for your yes to release it is always first. A thread in it that has waited over 24 hours, or that the task limit stopped, stays where you put it. Only threads that are new to the section go where the automatic order has them.

- **What you can do:** Press "Back to automatic order" at the end of the section.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### A thread dropped on another status can't be given its place there at once

The cards of other sections are closed or out of reach while you drag, so the thread goes where that section's order has it.

- **What you can do:** Drag it again once it is there.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### "Powered on only" can miss a thread that is still on

It goes by the lit pad. A machine without a report in the last 15 minutes counts as off, so its thread is hidden although it may still be on. Main chats have no card, so they are only counted.

- **What you can do:** Press the dish beside the title to sync, or press Show all threads.
- **Who can fix it:** Claude or the browser
- **Area:** Cards

### Alike sparks are found by words, not meaning

Sparks are grouped when their titles share a telling word. Two that say the same in other words are missed, and two that only share a word are put together. Endings and stand-in words are known for English only.

- **What you can do:** Press "Not alike" or "Take out of group", or use Select several to combine others.
- **Possible fix:** Letting Claude group them, which takes tokens each time.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Alike sparks in two projects are not framed together

A group never spans two projects.

- **What you can do:** Move one of them to the other project in its details.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Releasing every thread of a project leaves nobody to bring them back

Bring back needs an awake thread in the same project. After Release all there may be none.

- **What you can do:** Unarchive one of the threads in Claude and write in it.
- **Possible fix:** Leave one awake thread on in each project.
- **Who can fix it:** Control Center
- **Area:** Task limit

### Release all stops when the page is closed

The page asks for a few threads at a time in each project. If you close it before it says that they are released, the rest stay on.

- **What you can do:** Open Release agents again and press Release all.
- **Who can fix it:** Made this way on purpose
- **Area:** Task limit

### A closed thread may not be archived in Claude yet

Closing takes the card off this page at once. Archiving it in Claude, or restoring it, needs this page open and a thread of the same project that was used in the last hour. Until then the thread is still in Claude's own list, and a machine that is on stays on.

- **What you can do:** The list of closed threads says which ones are not archived. Archive or unarchive it from its menu in Claude, or write in any thread of that project with this page open.
- **Who can fix it:** Control Center
- **Area:** Cards

### A thread can't be deleted for good from here

Close archives a thread. The plugin has no way to delete one.

- **What you can do:** Use Delete in the thread's menu in Claude.
- **Who can fix it:** Claude or the browser
- **Area:** Cards

### A thread you archive in Claude keeps its card here

The page isn't told that you archived a thread in Claude. Its card stays in the section it was in.

- **What you can do:** Press Close on its card.
- **Possible fix:** The plugin sees which threads are archived, so it could pass that on.
- **Who can fix it:** Control Center
- **Area:** Cards

### Changing the model of a long thread costs tokens first

Another model can't use what the first one kept in its cache, so its next message reads the whole thread again at full rate. A change of effort does not do that on recent models.

- **What you can do:** Change the model of a new or short thread, or change only the effort of a long one.
- **Who can fix it:** Claude or the browser
- **Area:** Cards

### The suggested level can be wrong

It comes from words in the spark, not from Claude, so a hard job described in small words can be suggested as Light. Of 104 real sparks, Careful suggested Light for 13, so the suggestions alone save little.

- **What you can do:** Pick the level yourself, or turn suggestions off under Change levels.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### In a very low window the selected sparks are out of sight

In a window up to 500 pixels high, such as a phone on its side, the bar at the bottom is one row and the sparks you ticked come after its buttons.

- **What you can do:** Swipe the bar sideways, or hold the phone upright.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### The page works out a project's model and effort setting, it can't read it

Claude doesn't say what new threads start with. The page takes what more than half of the project's threads run on, and needs at least three. Just after you change the project's model, it still shows the old one.

- **What you can do:** Look under Project settings &gt; General &gt; Threads in Claude, or set Standard's model and effort yourself under Options &gt; Sparks.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### A new Fable or an older version has to be added by hand

The newest Opus, Sonnet and Haiku follow by themselves. Fable and the list of older versions, with their prices, are in the page and the plugin.

- **What you can do:** Pick another version inside the thread.
- **Who can fix it:** Control Center
- **Area:** Sparks

### A thread on an older plugin can't take Fable or an older version

A plugin before 0.41 doesn't know those names. While such a thread is awake its list leaves them out. If its machine was thought to be asleep but still runs the old plugin, the card can keep saying "Changes to" for up to 30 days.

- **What you can do:** Cancel the change on the card, or pick the model inside the thread.
- **Who can fix it:** Control Center
- **Area:** Cards

### Opening Analysis by itself comes back on once if it was switched off before

It was off by default before. A switch turned off then can't be told from one never touched, so it is on after the update.

- **What you can do:** Switch it off again under Options &gt; Threads.
- **Who can fix it:** Control Center
- **Area:** Statuses

### On hold does not move a spark you placed yourself

Under "My order", a spark in a project you have ordered by hand stays where it is when you put it on hold.

- **What you can do:** Drag it down, or use Back to priority order.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### You can't add or change a limitation on the page

The Known limitations page only shows the list. New ones are saved by a thread that works on Control Center.

- **What you can do:** Tell a thread in the Control Center project what you found.
- **Possible fix:** An Add button on the page.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### A closed thread can stay hidden when your computer's clock is wrong

A closed thread comes back when something new happens in it. The page compares Claude's time with your computer's, so with a clock that runs minutes ahead, a question that comes in those minutes doesn't bring it back.

- **What you can do:** Set your computer's clock by itself. Closed threads are always in the list under the last section.
- **Possible fix:** Use only Claude's times.
- **Who can fix it:** Control Center
- **Area:** Cards

### The page can't tell a foldable from a small tablet

The low header for an unfolded phone goes by a touch screen held sideways that is 700 to 1,000 pixels wide. A small tablet of that size gets it too, and a larger foldable keeps the tall one. It may also change while a keyboard is open. It was tested at those sizes, not on a real foldable.

- **Who can fix it:** Control Center
- **Area:** Phone

### "While you wait" and Next can put a hard question before an easy one

What is quick is judged from the kind of question and the length of the reply. Next forgets what you skipped when the page is opened again. The message that Claude is back comes only while the page is open.

- **What you can do:** Press Skip, or in "While you wait" press "Next one" or "Show all" to pick another.
- **Possible fix:** None planned: a better guess would use tokens.
- **Who can fix it:** Control Center
- **Area:** Usage limits

### A spark can't be dragged to another project

Dragging puts sparks in order within their project only.

- **What you can do:** Open the spark with its three dots and pick the project.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### An opened spark pushes the ones under it down

A spark opens in its place in the list and is about three times as tall, so the sparks under it move down until it closes.

- **What you can do:** Press Done or Escape to close it.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### A changed spark can be taken back only for a short while

A spark saves as you type, and Escape keeps the changes. Undo shows for about 10 seconds after the spark closes. After that the old words are gone.

- **What you can do:** Press Undo in the message before it goes.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Two devices ordering sparks at once keep only the last order

If you move sparks on two devices at the same moment, the order saved last replaces the other one.

- **What you can do:** Drag again.
- **Who can fix it:** Control Center
- **Area:** Sparks

### Time per project leaves out main chats

Time in a project's main chat, in chats outside projects and in background commands is not counted. The plugin doesn't run in those chats.

- **What you can do:** Work in threads for time that should count.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Your own time per project is an estimate

It is worked out from when you write in threads. Reading or testing for more than 10 minutes before the next message counts as 2 minutes. Days before threads ran a plugin that times turns are estimated from usage readings, without your own time.

- **Who can fix it:** Control Center
- **Area:** What is shown

### The Originality Report can miss changes

A thread has to save whose idea each change was, and it judges that by the words in the conversation. So a version can lack entries, or credit the wrong one.

- **What you can do:** Open a change in the report and pick whose idea it was. For a missing one, tell a thread in the Control Center project.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### A restore leaves out moved cards, handoffs and closed threads

Claude would act on them again. After a restore, threads show where Claude puts them. A copy made by hand also leaves out snoozes, robot names and history.

- **What you can do:** Move the cards again. Use a saved backup file instead of a copy by hand.
- **Who can fix it:** Made this way on purpose
- **Area:** Data

### The automatic backup runs only while a thread is awake

Sparks you add while all threads sleep are backed up when the next one wakes. Up to 15 minutes of changes can be missing at any time.

- **What you can do:** Press Copy backup before something risky.
- **Who can fix it:** Control Center
- **Area:** Data

### The backup app asks for access to your files again after an update

Claude drops the permission with each new version of a page. Until you press Allow and start, no files are written.

- **What you can do:** Open the app after an update and press Allow and start. The backup page has its own version, so this is rare.
- **Who can fix it:** Claude or the browser
- **Area:** Data

### A usage alert comes once on each device

Each browser remembers for itself which limits it told you about. It comes only while the page is open, and is as new as the last reading.

- **Who can fix it:** Control Center
- **Area:** Alerts

### The share of a limit in Token use is an estimate

Claude does not publish how a limit counts tokens. The page compares list prices with how your limits rose, so the share can be off, most of all just after a change of plan.

- **What you can do:** Use Tokens or Dollars for exact comparisons.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Token use gives a skill all work that follows it

Claude's record names a skill for every request after it was loaded, until the next one, also when the work had moved on.

- **What you can do:** Compare the same skill between threads, not with "No skill".
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Token use starts with the plugin that brings it

Earlier use can't be added, and threads on an older plugin are missing.

- **What you can do:** Press Update in Claude, then start new threads.
- **Who can fix it:** Control Center
- **Area:** What is shown

### A new model has no price in Token use

Prices are part of the page. A model released later counts in tokens, not in dollars or share, until a release adds it.

- **What you can do:** Use Tokens until then.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Token use adds 50 to 80 KB a day to the page's storage

With busy days all year, that and the usage readings fill Claude's 100 MB for a page sooner.

- **What you can do:** Open Reports, then Page storage, and free up the older days.
- **Who can fix it:** Control Center
- **Area:** What is shown

### Token use can miss part of an hour when a thread moves to a new machine

If the new machine has a shorter record of the conversation, only the fuller of the two counts for the hour of the move.

- **What you can do:** None needed: later hours are complete.
- **Who can fix it:** Control Center
- **Area:** What is shown

### A single spark cannot be placed above a group of alike sparks

Groups are listed first in their project. A group moves only among groups, a single spark only among singles.

- **What you can do:** Turn Group off, beside the search box, to order them freely.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Any newer reply takes a Reviewed mark off

On a Waiting for release card the mark belongs to the reply you looked over. The page can't tell a new version of the work from a short answer, so both take the mark off.

- **What you can do:** Press Mark reviewed again.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### Threads are resolved after a release only while the page is open

If you open the page later, it resolves them then. Machines are released only within an hour of the release.

- **What you can do:** Use Release agents for machines that are still on.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Some sparks can't be dragged to the trash

The spark you just added, while it is open under its box, and sparks that are starting can't be held. While you select several, none can.

- **What you can do:** Use Delete in the spark's details, or in the bar for selected sparks.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### The token estimate in the README is rough

It goes by list prices, one measurement and an assumed ordinary day. Nobody has measured an average user, and Claude does not publish how plan limits count each kind of token.

- **What you can do:** Compare your own usage limits over a few days.
- **Possible fix:** Use measured shares from the Token use report.
- **Who can fix it:** Control Center
- **Area:** Data

### The plan on the sign does not follow a change of plan

Claude doesn't tell the page which plan you have, so the sign shows the one you picked.

- **What you can do:** Press the sign and pick the new plan.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Reports, Guide and Options are pictures only in a window up to 1,000 pixels wide

The Threads and Sparks tabs are in the same line, so the words go to leave room for your projects.

- **What you can do:** Point at a picture to read its name, or make the window wider. Screen readers still read the names.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### On a phone some statuses lose their name when eight or more show

The ones that need nothing from you then show only a number and a colour. At 350 pixels wide or less, only Waiting on you and Failed keep their names.

- **What you can do:** Press the number, or scroll to the section. Screen readers still read the names.
- **Who can fix it:** Made this way on purpose
- **Area:** Phone

### A spark can ask for its thread when none was started

When the project's main chat decides not to start a thread, for example because the work is already done, the page isn't told. After 15 minutes the spark says "No thread found yet" and offers the list.

- **What you can do:** Press Not started, then delete the spark, or look in the main chat for the reason.
- **Who can fix it:** Control Center
- **Area:** Sparks

### The compact view shows no empty pedestal

Compact rows have no nameplates, so a spark you handed off shows only a gap where its robot was, until its thread is there.

- **What you can do:** The row's text says that it is for Claude to finish. The Sparks page shows the pedestal.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Most upkeep has no alarm of its own

The release check fails until someone says that the upkeep list was gone through, but it can't tell whether the jobs were done. Between releases nothing warns that a monthly job, such as model prices, is due. Its token numbers are mostly estimates from file sizes.

- **What you can do:** Look at the dates in UPKEEP.md.
- **Who can fix it:** Made this way on purpose
- **Area:** Updates

### The test copy linked on a live version can hold a newer version

Versions up to 2.36 shared one test copy, so their cards now link a newer version, and their steps may no longer fit. From 2.38 on, the thread that builds a version is asked to give it a copy of its own, but the page can't see whether it did.

- **What you can do:** Start testing says when the copy is of another version. Test on your own page where the step allows it, or press Later.
- **Who can fix it:** Control Center
- **Area:** Statuses

### A request to release in other words may not come first

A thread that did not build a version, and has no checklist here, counts as waiting for a release only if its question starts like "Release it?" or "May I release version 2.3?". In other words it keeps its normal place.

- **What you can do:** Open it from its section. Threads started with "Build a batch" are recognised in any words about releasing.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### The question to release can't be a single button

Claude's question cards need at least two answers, so Release it stands above Fix the problems first and Not yet. The thread is asked to keep the card below its other messages, but the page can't check that it does. A batch that was started before this keeps the old order.

- **What you can do:** Scroll up in the thread if the card is not at its end, or write "Release it" there.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### Release it opens the thread, and the yes is given there

The page can't release anything, and can't see which answer you tapped in the thread. Until the thread works or says that the version is live, the card keeps asking.

- **What you can do:** Tap the answer in the thread that opens.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### A version released in another way can keep asking for a release

The card knows that a version is live from the "Released:" line of a batch, or from its checklist. Without those it stays at Release.

- **What you can do:** Press "It's live" on the batch, or ask the thread to mark its checklist as live.
- **Who can fix it:** Control Center
- **Area:** Statuses

### The Update plugin step goes only once a thread runs the new plugin

Claude doesn't tell the page which plugin you have. It learns that from your threads, so the step stays after you updated until a new thread has started.

- **What you can do:** Start any thread after updating.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### No alert for a fixed check that came while the page was closed

If a fix was asked for and finished while the page was closed the whole time, its new check is on the card, but there is no alert for it.

- **What you can do:** Look at the number of Waiting on testing when you open the page.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Only "Build a batch" asks for a checklist by itself

A version that was released another way gets no card, unless its thread was told to save a list.

- **What you can do:** Ask the thread that built it to save the checklist.
- **Who can fix it:** Control Center
- **Area:** Statuses

### The version in a batch's title is a guess at first

Build a batch titles the new thread one version above the newest in the project's checklists and batches. A version released without those is not counted, so the number can be too low until the thread has read the project and renamed itself.

- **What you can do:** Ask the thread to rename itself, or rename it on its card.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Answers given on two devices at the same moment can replace each other

The answers of one version are saved together. An answer is added to what is saved at that moment, so one can be lost only when two devices answer within about a second.

- **What you can do:** Answer on one device at a time.
- **Who can fix it:** Control Center
- **Area:** Statuses

### A picked-up testing card hides part of the header

While it is in the header, the usage screens and the robots are behind it. On a phone, so is part of the title.

- **What you can do:** Drag it somewhere else by its robot, or press Put back.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### A picked-up testing card stays over this page only

It can't stay over a Claude thread, a test copy in another tab or another app. Picking it up isn't saved for your other devices either, though your answers are.

- **What you can do:** Keep this page open beside what you test.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### The finish of a cleared board plays only on the open page

It plays when the page sees you clear the last thread that needs you. If that happens while the page is closed, or while a usage limit hides the Next bar, you find "All clear" without the confetti. An answer you give in Claude counts after the next update, so the finish can come a little later.

- **What you can do:** Press Play beside it under Options &gt; Robots and fun &gt; Celebrations.
- **Who can fix it:** Control Center
- **Area:** What is shown

### The flag line needs the tall robot room

In the low header of a phone the screens and robots leave no room for it. The number, strip and finish on the Next bar show there, and so do the other celebrations of the robot room. With very many threads, one flag stands for several, and No gravity, Cake and Airship show only as many as fit.

- **What you can do:** See it on a wider window, or press Play beside Flag line under Options.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### While you are scrolled down, you don't see the robot room

The robot room scrolls away on the main page so that the button bar can stay. What happens in it then, such as a celebration or a robot at work, is not seen until you scroll back up.

- **What you can do:** Scroll to the top.
- **Who can fix it:** Made this way on purpose
- **Area:** Page

### Celebrations play only on the page that is open

The finish of a testing card plays where you give the last answer, not on your other devices. Lift-off, and a finish that waits for the release, play when you next look at the main page, up to 24 hours after a version went live. After that it is skipped. It also needs the time it went live, so a version that was saved without one plays only if the page was open.

- **What you can do:** Press Play beside it under Options &gt; Robots and fun &gt; Celebrations.
- **Who can fix it:** Control Center
- **Area:** Statuses

### In some apps the test copy doesn't open beside its checks

Claude shows one page inside another in some apps only. On an iPhone or iPad, in Safari and in the Claude app on Android, Start testing shows a link to the test copy instead. The checks and answers work all the same. It does open in the Windows app and in Chrome.

- **What you can do:** Press the link, and answer in Start testing or on the card. On Android, open your page in Chrome to see both. Whether the link opens from inside the Android app was not tried.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### The stop screen of a check goes by what your browser says

The page knows a phone, a computer and the browser by the name the browser gives itself. A phone that asks for desktop pages counts as a computer. A pen, a tablet and a foldable phone can't be seen, so the page asks. It only knows what a check needs if the thread that wrote the checklist says so.

- **What you can do:** Press Test it here anyway, or I have it. Each is asked once for a check, and again after a reload.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### On a phone on its side, the field you type in can be hidden in the test copy

With the keyboard open there is almost no room left. Held upright, the steps fold and the copy's header scrolls away while you type, if the copy was built to do that. The steps can stay folded if you close the keyboard and leave the cursor in the field.

- **What you can do:** Hold the phone upright, or open the test copy in its own tab. The arrow brings the steps back.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### The width of the steps in Start testing is kept for one browser only

Another device or browser starts at the usual width. In a window under about 725 pixels the steps can only get narrower, and on a phone they are always as wide as the screen.

- **What you can do:** Drag the edge once on each device.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### The test copy is not quite the real page

It has made-up data. Inside Start testing it can't paste from the clipboard or use the microphone or camera. Phone size is only the width of a phone, without its touch sizes, keyboard or browser. While the steps show, the copy is narrower than your page.

- **What you can do:** Hide the steps for more room. Press My page to test with your own data, and use a real phone for what depends on one.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### Start testing works only with a test copy that is a Claude artifact

Claude shows only its own artifacts inside a page, so for a website or a phone app the card links the copy instead. A copy that is an artifact of another project opens, but doesn't move to the page of each check unless it was built for that. Start testing is off at first for this reason.

- **What you can do:** Go through the checks on the card, or press Pick up. Both work for every project.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### Start testing itself can't be tested before a release

Start testing is a part of your page, so it is always the version that is live, also around the test copy of a newer one. A fix to it works only once that version is live.

- **What you can do:** Test such a change after the release. Until then, open the test copy in its own tab if Start testing gets in the way.
- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### W, P, L and Escape do nothing while you are in the test copy

Once you click in the copy, it gets the keys.

- **What you can do:** Press the buttons, or click beside the copy first.
- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### A tested version always waits as a rocket

Once all is tested, the picture on the testing card is a rocket, also when the version then leaves by balloon or ship. The way it leaves is only picked at that moment.

- **Who can fix it:** Made this way on purpose
- **Area:** Statuses

### A Lift-off can be silent

Browsers allow sound only after you click or press a key on a page. If Lift-off plays as the page opens, it has no sound. The finish of a testing card is not affected, because your answer is a click.

- **Who can fix it:** Claude or the browser
- **Area:** Statuses

### In a narrow window the agents are only a count

Agents are a third limit beside the 5-hour and weekly ones only where the page is about 1,150 pixels wide or more. Below that the Release agents button shows the count, such as 11/16, or how many threads wait. Amber means that there is no room. A phone shows a plug with the count, in the row of projects, and the smallest phones only how many are on.

- **What you can do:** Point at the button, or press it: the popup says how much room is left.
- **Who can fix it:** Made this way on purpose
- **Area:** Usage limits

### The how-to guide can be wrong about what something does

Each release checks that the buttons, statuses and reports in the guide exist. Nothing checks that an explanation is still right after a feature changes.

- **What you can do:** Press "Show me" and try it on the page. The READMEs say more.
- **Who can fix it:** Control Center
- **Area:** Guide

### "Show me" in the guide can only point at what is on your page now

Without a thread in Waiting on testing, for example, there is no checklist to point at. It then says so. In a closed section it points at the section until you open it.

- **What you can do:** Read the steps in the guide, and try again when there is something to show.
- **Who can fix it:** Made this way on purpose
- **Area:** Guide

### The notepad relies on the device to turn handwriting into text

The page has no handwriting reading of its own. Where the device or browser doesn't turn handwriting into text in text fields, the notepad only takes typing.

- **What you can do:** Type on the lines, or turn on handwriting in the device's pen or keyboard settings.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### A circle catches only the cards in sight, and a pen can't drag thread cards

The line can't go further than the screen, and the page doesn't scroll while you draw. Because a pen's drag draws, it no longer moves a card.

- **What you can do:** Use Select several for cards that are far apart, and a finger on the robot, or a mouse, to drag.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### The notepad's Write button shows only after a pen has been near the page

A page can't tell that a device has a pen before it is used, so the button comes once the pen is close to the screen or touches it. After a reload it has to happen again. A pen without hover has to touch the page first.

- **What you can do:** Bring the pen near the page.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### A fully tested version can stay open once you write in its thread

After your last answer the page resolves the thread, unless Claude asks you something. If you wrote there after the release, Claude's next reply can hold new work. So when that reply is newer than your last answer and has something to look at, the thread goes to Ready for review instead.

- **What you can do:** Move the card to Resolved.
- **Possible fix:** Tell a reply with new work from one that only answers you.
- **Who can fix it:** Control Center
- **Area:** Statuses

### Powering off a batch's threads needs the page open, and can miss work in the background

The threads of a batch power off only while this page is open and a thread of their project is awake. Each is turned off only if Claude says it is idle right before. Claude may also say that while a command still runs in the background, and a thread that starts in the second after the check can be stopped. After the release, Claude lists such a thread as archived, not as resolved.

- **What you can do:** Use Release agents for threads that stayed on, and Bring back for one you still need.
- **Who can fix it:** Claude or the browser
- **Area:** Task limit

### A tile has no buttons, and panels fold again when the page is reloaded

Threads in a batch, and threads you marked reviewed, show as tiles without Move to, Close and Undo review. "Show as cards" brings those back for one panel, and is not remembered after a reload or on another device.

- **What you can do:** Press "Show as cards" on the panel, or hold a tile's robot to move the thread.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### "Hold finished work" reaches new threads only

A thread keeps the instructions it started with. One that was open before you switched it on still releases by itself, and one that was open when you switched it off still waits.

- **What you can do:** Tell the open thread in a message, or say "build this now".
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### "Not set up" can't name everything that is missing

It covers only what the page can read. It doesn't know whether the plugin updates by itself, or that a project has no plugin. A project without the plugin is not on the page at all.

- **What you can do:** Turn on Sync automatically for the plugin in Claude, and install it in every project you want to see.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### The page hears that the backup app is installed only while a thread is awake

Until then "Backups on your computer" stays on top of Options as not set up, although the files are saved.

- **What you can do:** Write in any thread, then press the page once.
- **Who can fix it:** Control Center
- **Area:** Data

### Backups on your computer can't be set up from a phone

The backup app installs only from the Claude desktop app. Until then the page keeps counting it as not set up.

- **What you can do:** Press Leave off, or do it once on a computer.
- **Who can fix it:** Claude or the browser
- **Area:** Data

### Some failed reports can't be shown

The page says that a report failed only when the plugin could save that, after two failures in a row and 15 minutes without a good report. When the page's storage can't be reached, or the thread runs a plugin from before this, the button shows only how old the last report is.

- **What you can do:** If a project looks stuck, start a new thread there.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### The order of last use misses your messages in a main chat

Project buttons go by your messages in threads and by what you open from this page. What you write in a project's main chat, or open elsewhere in Claude, doesn't count.

- **What you can do:** Under Options, in Projects, pick My own to set the order by hand.
- **Who can fix it:** Claude or the browser
- **Area:** What is shown

### Full screen needs a browser that allows it, and can end by itself

The button shows only on a touch screen where full screen is possible, so it may be missing in the Claude app. Opening another app or tab, or a new version of the page, can end full screen.

- **What you can do:** Open the page in Chrome, and press Full screen again when you are back.
- **Who can fix it:** Claude or the browser
- **Area:** Phone

### The Sparks page shows all projects or one

The list in the bar picks one project at a time, so two or three can't be shown without the others.

- **What you can do:** Move the projects you use together next to each other, by the dots on their boxes.
- **Who can fix it:** Made this way on purpose
- **Area:** Sparks

### Only a finger can swipe a message away

A pen or a mouse can't swipe it. A swipe that starts at the very edge of the screen may be taken by the phone as its own back gesture.

- **What you can do:** Press the X, or start the swipe in the middle of the message.
- **Who can fix it:** Made this way on purpose
- **Area:** Alerts

### Your browser's own search finds only titles in a closed section

To stay fast, the page makes the cards of a closed section when you open it. Until then your browser's own search finds only the titles of its threads, not their text.

- **What you can do:** Open the section first, or use the search box, which looks at titles and projects in every section.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### Build a batch is worded for software only

It asks for branches, one pull request, a version number and a changelog in every project, also in one that has none of these, such as a book or a trip.

- **What you can do:** Tell the batch's thread what to do instead.
- **Possible fix:** A type for each project that sets the words and the release steps.
- **Who can fix it:** Control Center
- **Area:** Cards

### Pictures that Claude made don't show on a card

A card shows web links and files to install, but not pictures or documents that Claude saved in the project's files.

- **What you can do:** Open the thread to see them.
- **Possible fix:** Copy the newest pictures to the page. Not tested.
- **Who can fix it:** Control Center
- **Area:** Cards

### The options on a waiting card look like buttons but can't be pressed

A card under Waiting on you shows the answers that Claude offers, but only as text. It also leaves out the links in Claude's last message, such as a mock-up or a test copy, which cards in other sections do show.

- **What you can do:** Press the card's title. The links and the answers are at the end of the thread.
- **Possible fix:** Show the links and what each answer leads to, and open the thread when an answer is pressed.
- **Who can fix it:** Control Center
- **Area:** Cards

### The browser's search doesn't find an option in a closed section

Ctrl+F only looks at what shows, and the sections of Options are closed when the page opens.

- **What you can do:** Open the section first. The guide's search leads to the right one.
- **Who can fix it:** Made this way on purpose
- **Area:** Layout

### A rare celebration that you missed can't be played again

Now and then a rare celebration takes the place of the usual one. It plays once, and the animation library only keeps a small picture of it.

- **What you can do:** It can come back another time.
- **Who can fix it:** Made this way on purpose
- **Area:** What is shown

### A suggested project setting must be pasted by hand

The page can't read or change a project's instructions. So you paste the text yourself, and the page doesn't show which projects already have it.

- **What you can do:** Look in the project's settings in Claude to see whether the text is there.
- **Who can fix it:** Claude or the browser
- **Area:** Layout

### Code shows only once its thread has run

A thread's own plugin reads its code from the branch on GitHub, after a turn. So a card has no code when its thread hasn't run since this came out, when nothing was pushed yet, or when the work is on the main branch.

- **What you can do:** Write in the thread, or ask it to push its branch.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### Very large changes don't show whole

The page keeps about 900 KB of changes and 400 files for each thread. Past that, a file is cut or only named. The code is deleted an hour after its thread is resolved.

- **What you can do:** Press See on GitHub, which has all of it.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### A branch that builds on another shows both

Code is compared with the main branch. So a thread that started from another thread's unreleased branch also shows that one's changes, as GitHub does.

- **What you can do:** Once the other branch is released, the next push shows only its own.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

### Links to a branch are for GitHub only

Code from another host, such as GitLab, shows on the page, but without links.

- **What you can do:** Copy the branch's name from the top of the code.
- **Who can fix it:** Made this way on purpose
- **Area:** Cards

## Without tokens, at a usage limit

What does not work, or misleads, while the 5-hour or weekly limit is used up. Everything else on the page works then too.

### No thread or main chat works until the limit resets

Claude stops at the 5-hour or weekly limit, also in the middle of its work. A message you write is kept, and Claude goes on by itself after the reset. That can be turned off for each project, under Project settings &gt; General. Such a thread should then show under Failed; this was not tried.

- **Severity:** medium
- **What you can do:** Write your answers anyway. They wait for the reset.
- **Who can fix it:** Claude or the browser
- **Area:** Usage limits

### Start, Hand off and Combine make no thread until the reset

The plugin passes the request on without tokens, but only Claude in the main chat can make the thread. The buttons say Line up, and the spark says when it starts. All of it then starts at about the same time.

- **Severity:** low
- **What you can do:** Press it once and leave it. Line up a few things, not everything.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### Hours into a limit the buttons may stop reaching Claude

The plugin listens until after the reset, at most 12 hours after a thread's last turn, but only while Claude keeps that thread's machine on. How long that is isn't known. With no machine on, the sync dish, Start, Hand off, Rename, Resolved, Release and Bring back find nobody awake, and statuses and usage stay as they were.

- **Severity:** low
- **What you can do:** Write a message in any thread of that project. Claude answers it after the reset, but it should wake the plugin. Or copy the text that the page offers and paste it: it waits too.
- **Who can fix it:** Claude or the browser
- **Area:** Plugin

### "Spark:" in a main chat is not saved until the reset

There Claude itself saves the spark, which takes a reply. On the Sparks page and in a thread it takes no tokens.

- **Severity:** low
- **What you can do:** Add sparks on the Sparks page.
- **Who can fix it:** Claude or the browser
- **Area:** Sparks

### Nothing can be planned for a chosen time

You can't tell the page to start something after the reset, tonight or in a set order. Work sent during a limit goes on in the order Claude picks, and all at about the same time.

- **Severity:** low
- **What you can do:** Ask a thread, before the limit, to schedule its own work.
- **Possible fix:** A "run later" list that the plugin passes to Claude's scheduled tasks. Not tested.
- **Who can fix it:** Control Center
- **Area:** Usage limits

### With usage credits on, buttons may say Line up while Claude still works

The page takes a reading of 100% as the limit. It can't see whether you pay for usage beyond it, so it says that work waits when it may start at once.

- **Severity:** low
- **What you can do:** Press the button anyway. The request goes out the same way.
- **Who can fix it:** Control Center
- **Area:** Usage limits
