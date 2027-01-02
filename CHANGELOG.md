# Changelog

Versions are the page's. The plugin version is named where it changed.

## 2.41

The main page

- **The button bar stays in sight while you scroll**, under the numbers and the limits, with search, Powered on, Compact view, Add spark and Select several. The robot room and the title scroll away above it, so the cards get more room.
- **Next says how many threads still need you**, with a strip that has a piece for each in the colour of its status. After two quick ones in a row it offers the one that waited longest.

Reports

- **Wins of the week** shows what got finished between two weekly resets, in three looks: a team photo, seven days or highlights. After a reset, a line on the main page leads there.
- **Personal bests:** the most threads cleared in a day, the most changes in one version and the most threads finished in a week. A message tells you of a new one, once. Nothing counts against you.

Robots

- **Clear the board:** each thread you clear hangs a flag in the robot room and turns a piece of the strip green. Clear the last one, and the line says "All clear" with confetti while the room celebrates: the flags wave, the robots float, a cake rolls in or an airship flies over. Each has a switch and Play under Options.
- **Building site:** each finished step of a checklist adds a piece below the robot, and the last one shows what it is. Pick what gets built under Options, or turn it off.
- Now and then, after finished work, something new turns up around the robots.
- The Game features switch turns all of these off.

Options

- **Suggested project settings** has texts to copy into a project's instructions. The first one keeps a project's main chat quiet, which saves tokens.

Testing a version

- **Drag the edge of the steps** in Start testing to make them wider or narrower. Double-click it for the usual width.
- The plugin README says how a test copy keeps its pinned rows from hanging in the middle of the screen while you type on a phone.

For whoever works on this repository

- After each merge, a job on GitHub deletes the branches whose work has been in main for at least two releases. It prints each one with its last commit, which brings it back. Its first run also deletes the old ones that are there now.

These changes use no tokens by themselves. Plugin 0.49.0 ships this page and backs up what it newly saves.

## 2.40

Speed

- **The page answers about ten times faster** in projects with many threads and released versions. Each time something changed, it worked out again where every thread belongs, and looked through every released version for each of them. Now it does that once. On a phone the pauses were longest.
- A card that gets taller no longer makes the page measure everything again.

Data

- **A busy project's cards no longer stop updating because its data is full.** A project's data can't be larger than 256 KB. The plugin now leaves room for the list of threads, shortens replies further when it has to, and forgets what threads that ended hours ago left behind. This holds for about 350 to 450 threads in one project.
- Threads at work write less often: one report at a time, and one look less when another turn follows within seconds.

Alerts

- **Each alert comes once.** The same news about a thread could come several times, when several threads reported their project at the same moment.

These changes use no tokens by themselves. Plugin 0.48.0 ships this page and has the changes to the data.

## 2.39

Reports

- **Page storage** shows what fills the 100 MB that Claude gives this page, and when it is full. Tick what can go and how old it has to be, and **Free up space** lists it before anything is deleted. Nothing is deleted by itself. From 80% full, the main page shows a line that leads there.
- Development time is right again on very busy days: readings go on in a second record when one is nearly full.

Statuses

- **A version that waits for your yes to release it is always first**, in its section and on the Next line.
- The **Sparks** tab is on the left of Threads. The page still opens on Threads.

Testing a version

- **A stop screen** when a check needs something else than what you hold, such as your phone. It says what to pick up, and leads you to the next check that you can do here. Orange tags on the card say the same. A building thread is asked to note it for each check.
- **Release it** and **Fix it first** close Start testing, so you see the lift-off. The thread is asked to put its question to release last, below its message.
- A released version keeps **Start testing** until every check is answered, also when only checks for the live page are left.
- A released version keeps its place under Waiting on testing until then, and goes to Resolved after the last answer, also when you wrote in its thread after the release.
- On a phone, the steps fold while you type in the test copy, also when the keyboard only covers the page.
- The Claude app on Android shows the link to the test copy at once, without an error page first.
- The Update plugin step shows only for versions of Control Center itself. "Build a batch" no longer names things that only this project has.

Robots

- **Play while you wait:** two small toys in the robots' room, a domino run and a ball. Press Play beside "Nothing needs you now", while a thread is at work. They close by themselves when a thread needs you. The Game features switch turns them off.

Options

- A button and a switch in one row stand level.

These changes use no tokens by themselves. Plugin 0.47.0 ships this page, starts a second record on a busy day, and tells the page how full it and its backup are.

## 2.38

Options

- **Eight sections that fold**, most useful first. Each is one line that says what is set. The sounds, levels, celebrations and auras fold inside theirs, and each project is listed once, with Show, Alerts and Hold.
- A setting that you answer on top leaves at once, and a message says which section it is in now. **Show** takes you there.
- "Backups on your computer" leaves the top within about 5 minutes after you install the app, not 15, while a thread is awake.
- "Back to threads" is gone. Press Options again to go back to where you were.

Robots

- **Change any aura:** its shape, colour, size and extras for each model and effort, under Options > Robots and fun > Auras.
- Only High effort and above have an aura now.
- The robot itself stands in the middle of its aura, also when it holds a tool.

Usage limits

- **Agents are a third limit** beside the 5-hour and weekly ones in a wide window, such as 11/16. **Release agents** is a button of its own. In a narrower window, and on a phone, the count is in that button.

Next

- The line shows the status of its thread.
- **Press the line** to go to the thread's card. The page glides there, and the card zooms and shakes. Set **Card movement** under Options > Robots and fun to Full, Gentle or Off. Only the Next button opens the thread now.
- The label of a robot in the header leads to its card in the same way.

Handing off

- The message that lets you take a hand-off back shows the time left, and closes after 5 seconds instead of 8. The time stands still while you use its text box. Once you typed a note, it waits for you.

Start testing

- **Each check starts with a fresh copy** of the new version.
- It is off at first, because it works only with a test copy that is a Claude artifact. Other copies get a link. If you saved your options before, yours stays as it was.
- Checks that work in the copy come first. Each links to the thread that made the change.
- The yellow bar is gone from the copy. A button that a check needs is under its steps.
- Links in the copy stay in the copy.
- **Put screenshots on a problem**, here or on the card. They go with the spark, or to the thread that fixes it.
- Your own alerts wait until you close it. Then one message sums them up.
- Ticked steps and the check you were at are still there after a reload.
- The popup for settings that aren't set up no longer opens over it.

Fixed

- The last tile of a group has its bottom border again.

These changes use no tokens by themselves. The text that starts a batch is about 150 tokens longer, and trying its checks takes the thread a few thousand more. Plugin 0.46.0 ships this page, and looks between backups whether the backup app was installed.

## 2.37

Speed

- The page no longer freezes while you scroll on a phone. A report used to redraw everything. Now only what changed is redrawn, and only robots on the screen move. On a simulated phone, the time the page stood still in about 10 seconds of scrolling fell to less than a tenth.

Sparks

- **Add spark** on the main page opens the same box as the Sparks page, under the button. Set the category, priority, level and screenshots first, or press Start or Hand off at once. Drag it by the six dots. What you wrote stays if you close it.
- On a phone that box opens at the top, clear of the keyboard.
- The buttons of the **Sparks page** are one line, joined to the usage limits. What is on is white. The projects are a list, which shows all of them or one.
- The dots that move a spark no longer cover "Not alike".

Testing and releasing a version

- **A track on the testing card** shows where the version is: Built, Test, Release, Update plugin, Done. Under it is the next step.
- When all is tested, the card asks whether to release. **Release it** opens the thread that built the version, and your tap there decides.
- **Fix before release**, after Problem, has Claude fix it in this version. **Save for later** makes it a spark, as before.
- The finish now plays when the version goes live. To have it after your last answer, set **Celebrate a version when** to "It's tested", under Options > Celebrations. If you saved your options in 2.36, they already say "It's tested".
- A batch's thread is titled by its version, such as "Building Version 2.38".
- Work that joins a batch later is released with it.

Start testing on a phone

- The keyboard no longer closes as soon as it opens, in the copy or in a note.
- While you type in the copy, the steps fold and its header scrolls away.
- The Claude app on Android can't show the copy inside the page. There is a link in its place now, not an error page.

Messages

- Swipe a message left or right with a finger to close it. It does what its X does.

Robots

- 50 more animations: for the statuses, toys for each category of sparks, more ways to pack, a flying saucer and a steam train as getaways, and a balloon and a ship as ways to lift off. Each can be switched off.

Fixed

- Released threads no longer come back under Waiting for release.

These changes use no tokens by themselves. The text that starts a batch is about 170 tokens longer. Plugin 0.45.0 ships this page and is otherwise the same.

## 2.36

Threads

- **Next**, a line under the usage limits, names the thread that needs you most and what it wants. Press it to open that thread, or Skip to pass over it. It scrolls away with the page.
- **Hand off to Claude** now stops for your pick before it builds a new look: the thread shows mock-ups and asks. After that it finishes alone, as before. Sparks that you hand off do the same.

Waiting for release

- Starting a batch powers off its threads, once Claude says they are idle. One that is working, asks you something or has something new stays on.
- Nothing is powered off by itself any more unless Claude clearly says that it is idle.
- **Bring back** also shows for a thread when the answer of the plugin got lost.

Testing a version

- Pressing something in the checklist no longer moves the page to another card.
- On a phone the checklist is as wide as the card, with its answers on one line.
- **Start testing** and **Pick up the checklist** can each be switched off under Options > Threads.
- **Celebrate a version when**, under Options > Celebrations: when it's tested, as before, or when it's released, for when you don't test.

Phones and tablets

- **Full screen**, at the end of the row of projects, hides the bars of the browser and the phone. It shows only by touch, in a browser that allows it, such as Chrome.

Fixed

- Handing off six sparks as one, with a long note, could fail to send because its message was too long.
- An analysis without any text could stop the page from drawing its cards.
- "While you wait" no longer offers an analysis that you marked reviewed.

These changes use no tokens by themselves. The hand-off message is about 50 tokens longer. Plugin 0.44.0 ships this page, powers off only threads that are idle, and has handed-off threads stop for a new look.

## 2.35

Header

- Two tabs, **Threads** and **Sparks**, switch between the pages. The Sparks section is gone from the list of threads. Its number stays at the top.
- A small satellite dish beside the title asks every awake thread for its latest status, then says how many projects answered.

Threads

- **Auras**: a robot at work has flames (Opus), waves (Sonnet), a breeze (Haiku) or a star (Fable) around it, stronger with more effort. Switch them off under Options > Robots.
- Put the threads of a status in your own order: drag a card with a mouse, or hold its robot by touch. "Back to automatic order" undoes it.
- A model and its effort are written one way everywhere, such as "Opus 5.6: High".
- Project buttons show how old the last report is once it is over 15 minutes old, and "Failed" when reports don't get through. The project you used last comes first. Options > Projects has your own order back.

Waiting for release

- **Mark reviewed** folds a card to a small tile below the others, until the thread replies again. Threads in a batch are tiles too, under their batch. Analysis has the same button.
- Finished work stays here when you ask something in its thread, until new work starts or it is released.
- **Hold finished work**, a switch for each project: its new threads finish and test, then wait for one release together. It is off until you switch it on.

Sparks

- Paste, drop or pick up to 5 screenshots on a spark, and its thread opens them. They are deleted an hour after the thread is resolved.
- **Already done?** finds sparks that look like work with a thread, and offers to delete them.

Messages and popups

- Every message has an X. It only closes the message, and never cancels anything.
- The buttons of a popup stay in sight while you scroll in it.

Options

- A popup on first use, and a number on the Options button, show which settings still need an answer.
- Pressing Options again closes them.
- **Game features** has one switch for all of them. There are none yet.

Reports

- Development time: the closing text makes sense again, the Claude column fits on a phone, a day that failed to load is tried again, and each project is listed once.

These changes use no tokens by themselves. A thread pays for each screenshot it opens, and "Hold finished work" adds about 170 tokens to each new thread of its project. Plugin 0.43.0 ships this page, gives it room for screenshots, remembers what waits for release, and says when its reports fail.

## 2.34

Main page

- The numbers, the usage limits and the search line are one block under the header, and each is always one line. The cards start higher.
- **Add spark** in the search line saves an idea without leaving the page. Collapse all and Sync now are gone, and so is the phone's menu: its buttons are in the search line and the row of projects.
- The usage forecast starts closed. Press the line of limits to open it.
- After a change of plan, the usage limits go by readings since then, so the weekly limit is no longer red because of the old plan. For the first day it says "Learning your pace", unless the limit would run out soon.
- The buttons on a card no longer stay in sight after the window gets wider. They show by the room there is now.

Guide

- **Guide**, beside Options, explains each part in a few steps. "Show me" rings the real button.

Testing

- **Start testing** on a testing card opens the test copy inside the page, with one check at a time beside it.
- **Pick up** keeps the checks over the header while you move between pages.
- The card keeps its link to the test copy once the version is live.
- The card also names its thread, and Search finds it by that name or by the version.
- Each answer adds to a picture on the card, the last one sets off one of five finishes, and a rocket leaves when a version goes live. Options > Celebrations has a switch for each part.

Sparks

- Press a spark's words to edit it in its place. It saves while you type, also when you leave the page, with Undo after. The separate edit form is gone.
- The sparks you tick are in one tray with their names. "Combine into 1" and "Hand off as 1" are both there. With sparks from several projects they make one thread for each project.

Pen

- With a pen: a notepad where each line becomes a spark, and a circle around cards to hand off, snooze or move them together. By touch, the numbers sit right under the header, and an unfolded phone held sideways has a lower header.

Backup

- The plugin backs up your sparks, options and history by itself, at most every 15 minutes, to a second private page called "Control Center Backup". Install that page as an app on Windows, and it also writes each backup to a file. Turn it off under Options > Backup.
- **Choose a file** there puts a backup back. Nothing you have is removed.

Animation library

- It also shows the robots of sparks, the getaway truck's driver and crew, and the power pad.

These changes use no tokens. Plugin 0.42.0 ships this page and makes the backups.

## 2.33

Threads

- A spark with the word "analyze" puts its thread under Analysis once Claude answers, unless Claude needs you or made something. Before, only the thread's title and your last message counted.
- The Analysis section opens by itself when a thread arrives there. This is on for everyone after the update. If you had switched it off, switch it off once more under Options > Threads.
- "Waiting for build" and "Waiting for release" are also seen inside the first paragraph of a reply, and when a later answer says that the work still waits for release.
- A thread that Claude calls blocked goes to Ready for review when its reply opens with "ready for review" and asks nothing.
- Press the model on a thread's card for a list of efforts and models, also older versions of Opus and Sonnet. It says which is newer and whether it costs less.

Sparks

- Fable is a fifth level, for the hardest work. You tick a box each time before it runs, and it is never picked for you, only suggested.
- The level list looks like the priority list, and shows the model and effort of each level. The popup before a higher level compares it with Standard, with the price per token.
- Suggestions go by what most threads of the project run on, and by clearer signs of hard work, such as something that still fails after a try.
- "Usual" is now "Project setting": the model and effort you set for new threads in Claude. Options says what most threads run on now.
- A new spark shows its level under its priority, no longer behind "...". Project is last there.
- "On hold" is a priority below Low, for sparks to keep but not do now. They come last, and "While you wait" leaves them out.

These changes use no tokens.

Plugin 0.41.0 ships this page. It is needed to put a running thread on Fable or an older version.

## 2.32

Threads

- "Waiting on testing" is a status of its own, right after Waiting for release. It has one card for each new version, with a checklist of what changed: what to do, what should happen, and what Claude chose that you haven't confirmed.
- Answer each change with Works, Problem or Later. A problem becomes a bug spark with the version and the steps, and Later a low priority one. All can be undone.
- Test in the test copy before the version goes live. What can only be tested live waits until then. After your last answer on a live version, its thread goes to Resolved unless it asks you something.
- "Build a batch" asks the new thread to write the checklist. An answer is never an approval to release.

Testing uses no tokens. Writing a checklist takes the thread that builds the version roughly 3,000 to 5,000.

Plugin 0.40.0 ships this page.

## 2.31

Threads

- "Analysis" is a status for answers to go through, such as a list of suggestions or a data analysis, so they don't hide between finished work. Its section is closed until you open it, and its number shows only while a thread has it.
- "Powered on only", beside Select several, shows just the threads whose machine is on, and says how many hidden ones need you.
- Waiting for release comes right after Working, in the numbers and in the sections.
- Fixed: in windows over 900 pixels wide, the text on narrow cards was squashed into two columns. Snooze, Close and the model now share one line on most cards, and the pencil stays beside the title.
- The list of running machines keeps its title in view while you scroll, and a press outside closes it.

Sparks

- Hold a spark and a trash can comes up. Drop the spark in to delete it, with Undo for 10 seconds. The whole card can be held, by mouse or touch.
- A spark you hand to Claude leaves an empty pedestal until its thread is there. Its robot comes back only if you cancel, or if it was not sent.
- Fixed: sparks asked you to pick their thread when Claude left out a word. If a spark still has to ask, the likeliest thread comes first.

Header

- A sign beside the usage limits names your Claude plan. Claude doesn't tell the page which plan you have, so press the sign once to pick it.

Documents

- The README starts with a summary of the app and an estimate of what it does to your token use.
- UPKEEP.md lists what has to be kept up by hand, when, and about how many tokens it takes. The release check fails until it was gone through. The roadmap file is gone.

None of this uses tokens.

Plugin 0.39.0 ships this page.

## 2.30

Threads

- "Waiting for release" is a status of its own for finished work that is held for a later release. Its number shows only while a thread has it.
- "Build a batch" hands the threads you tick to one new thread, which combines, tests and reviews them once and stops before merging. After the release the page resolves those threads and releases their machines, except any with something new.

Options

- Every setting is on one Options page: look, robots, alerts, projects, threads, limits, sparks and backup. It replaces the Alerts, Theme, model and project windows.
- New options: a message when a limit passes a percentage you choose (on, at 80%), less motion when your device asks for it, when a morning snooze ends, which sections open by themselves, and whether full threads make room by themselves.
- Each section can be reset, with Undo. Your options and sparks can be copied as a backup and restored, and a restore never removes a spark.

Reports

- "Reports" replaces "Today's activity". Each report has a small screen with a picture of its data.
- Token use shows what threads and main chats used, by project, thread, model, effort, skill and connector, and as a share of your limits. It starts when your threads run this plugin.
- Development time is a report of its own, no longer part of the day's activity.
- The Originality Report shows whose idea each change was, once entries are saved for it.

Sparks

- The usage limits and the spark controls stay in view while you scroll.
- The message with a new spark lies over the list in wider windows, so no spark moves.
- With Group alike on, groups come before single sparks in every sort.

None of this uses tokens, except the thread that builds a batch.

Plugin 0.38.0 ships this page.

## 2.29

Threads

- While a usage limit is reached, "While you wait" shows one thing at a time that only you can do: urgent first, then the quickest. A message says when Claude is back.
- "Today's activity" shows the time per project: how long each was active, about how much of that was you, and how long Claude worked, for a day, 7 days or 30 days. This uses no tokens.
- Failed is in the numbers at the top only while a thread has failed. It slides in and out, and the other numbers share the room.

Sparks

- Put sparks in your own order by dragging the six dots on a card, or its robot with a mouse. "My order" is the new default under Sort. A project where you moved nothing stays in order of priority.
- The bar at the bottom shows each spark you selected, with its robot and title. Press one to unselect it.
- Group alike is always in view beside the search box, and says On or Off.
- A started spark's thread no longer opens by itself, as it did since 2.28, because it could open in a new window. The message about it keeps its Open thread link.

Phone and tablet

- By touch the numbers join the header, and cards no longer show through between them while you scroll.
- An unfolded phone held sideways has a lower header, so more cards fit.
- Select several is in sight on a phone, for threads and sparks. A tap anywhere on a card ticks it, and "Hand off with others" is in a card's "..." menu.

Install steps

- The READMEs have complete install, update and remove steps. GitHub checks them against the plugin on every change.

Plugin 0.37.0 ships this page.

## 2.28

Threads

- Close on every card takes a thread off the page and archives it in Claude, with 8 seconds to undo. A thread that is working, or that a usage limit paused, asks first. On a phone it is in the "..." menu.
- A button under the last section lists the closed threads, with Bring back. A closed thread also returns by itself when something new happens in it.
- Threads whose cloud machine is on, the ones with a lit pad, come first in every section. Only urgent ones stay above them: waiting over 24 hours, stopped by the task limit, or a handoff that Claude did not get or has not started.
- A thread's card shows its model and effort. Pick another there, and the thread's own plugin changes it.
- The list behind the machine counter is now "Release agents". The ones that are safe to release are in a green box at the top, and one button releases them all. The others are under "Check first", with the reason, or "Keep on" while they work. Released agents, with Bring back, are in a box of their own at the end.

Sparks

- Each spark has a level: Quick, Light, Standard or Deep. It says which model and effort its thread starts on, so that small jobs use less of your limits. The page suggests one from the spark's words, for no tokens, and you can pick another. "Change levels" sets the model and effort of each level, and how much is suggested: Careful, Thrifty or Off.
- Anything above Standard asks first. A risky spark says "Deep suggested" and runs on Standard until you confirm Deep. Raising a level above Standard under "Change levels" asks too.
- Sparks of one project that are about the same thing now sit together in a dashed frame on the Sparks page, such as "3 alike: map". The page goes by the words they share, so it uses no tokens. Each frame has Combine into 1, Hand off as 1 and Not alike, and Take out of group, in a spark's details, takes out one. Group alike, beside Select several, turns the frames off and on.
- When you start one spark, or combine several into one, its thread opens by itself as soon as it appears. Claude or your browser may block that, so the message about it now has an Open thread link too. Hand off and several threads at once show only the link.

Usage limits

- A thread that a 5-hour or weekly limit stopped is under Working with "paused until" and the time, without an alert. Claude goes on by itself after the reset. If it hasn't 15 minutes later, the thread is under Failed. A handoff that a limit pauses stays with Claude.
- While a limit is reached, Start says Line up and Hand off asks whether to line the work up. Claude keeps the request and starts after the reset. The spark says when, and is no longer called lost before that.
- The plugin goes on listening until after the reset, so the buttons work for longer during a limit.
- The Usage limits section is a framed panel that leads with the answer: whether each limit lasts until its reset, or when it runs out.

Look

- The header has a neon sign on a rooftop that reads "Claude Control Center".

Plugin 0.36.0 ships this page.

## 2.27

- "Known limitations" in the footer opens a list of what the page can't do or gets wrong, most severe first, with what you can do about each. Search it, or sort it by date or area.

Plugin 0.35.0 ships this page.

## 2.26

- A counter beside Sync now says how many cloud machines are on in all projects, and about how many more fit under Claude's limit ("Too many tasks at once"). Claude doesn't say the number, so the plugin learns it from starts that work and starts that are refused.
- Press the counter to see what is on, the least useful first. Release archives a thread, which turns its machine off, and Bring back restores it.
- A thread that the limit stopped waits in line: the plugin tries again by itself when there is room. Its card is under Working and says its place and the next try. After 12 hours, or with no awake thread in its project, it is under Failed as before.
- When it is full and something waits, the plugin archives the thread that was resolved longest ago, one a minute at most. Threads that are not resolved are never archived by themselves.

Plugin 0.34.0 ships this page.

## 2.25

- A question at the end of a long reply is no longer missed: the plugin now keeps the start and the end of it, not only the start.
- New under Alerts: "Read long replies" sets how much is kept. Normal is 6,000 characters.

Plugin 0.33.0 ships this page.

## 2.24

- On the Sparks page, the Sparks number goes back to your threads.

Plugin 0.32.0 ships this page.

## 2.23

- The status numbers and usage limits stay in sight while you scroll.
- While you scroll, the usage limits are one or two short lines. Click them to see the forecast over the cards, and click again to close it.
- On a phone the numbers stay too. The header already has the limits there. A phone on its side keeps only the header, to leave room for the cards.
- Jumping to a section or card, and holding a robot, take the new space at the top into account.

Plugin 0.31.0 ships this page.

## 2.22

- Cards beside each other are the same height: a short card is as tall as the tallest in its row.

Plugin 0.30.0 ships this page.

## 2.20

- Thread cards have a new look: a thick outline in the status colour with cut corners, and less empty space.
- A green light runs along the outline while the thread's machine is on. Pause robots stops it.
- Long text shows two lines. Show more opens the whole card.
- A card on its own is as wide as the others, and short cards no longer stretch.
- With a mouse, Snooze and Mark reviewed wait beside the time until you point at the card.
- A sign under the robot warns when a thread's context is 75% full, in red from 90%. For this the plugin now saves how full each thread's context is.
- "Your part" no longer repeats a list from the reply.

Plugin 0.28.0 ships this page.

## 2.19

- Hand off a spark and Claude steals it: a truck drives in with a masked Claude at the wheel, its grabber pulls each robot off its card, and it speeds off with them at work in hard hats. It replaces the march.
- Handed off as one thread, the robots become one big one. Six sparks take about 5 seconds.
- "Pause robots" still stops it.

Plugin 0.27.0 ships this page.

## 2.18

- Handing a thread to Claude is now an action on its card, not a status. The card shows under Working while Claude has it, then asks for your review.
- "Hand off to Claude" is at the end of Move to (on a phone, in the card's "..." menu), and has a place of its own when you drag a card or hold its robot. Select several works as before.
- Until Claude has it the card stays in its section, still shows what it needs, and says when it was not sent. It then comes first there, and a message says so too, because the section may be closed.
- Handed-off threads keep their three robot animations, now under Working.

Plugin 0.26.0 ships this page.

## 2.17

- Sparks page: move each project where you want it, and make it wider, up to the whole width.
- Drag the six dots on a project to move it, by mouse or touch. With a mouse, drag a side to resize it. Press the dots for a menu that does both, and resets the layout.
- The arrangement is saved for all your devices. Until you move a project, the one you used last still comes first.
- Sparks in a wide project use its whole width.

Plugin 0.25.0 ships this page.

## 2.15

- Every spark has a category: Feature, Design, Research or Bug, or Other when nothing fits. The page guesses it from the title, for no tokens, and a dashed edge marks a guess. Yours always wins.
- The spark you add last opens under its box, in a speech bubble of its baby robot. Change the text, category, priority, project or skill there, start it or hand it off. It saves as you type.
- Each category has an icon on the cards and a toy for the robot. The filter "All types" is now "All categories".

Plugin 0.23.0 ships this page.

## 2.14

- Hand off, beside Start on every spark: Claude does the work in a new thread and then asks for your review. It replaces "Start and hand off" and no longer needs the page to stay open or a thread with the newest plugin.
- Select several hands off up to 6 sparks, as a thread for each or all in one.
- One message has 8 seconds to cancel and a note, for one spark or for all of them.
- The sparks' robots line up behind a captain and march off together. In one thread they become one robot.

Plugin 0.22.0 ships this page.

## 2.13.1

- Editing a spark and changing several at once now use the same priority list as the cards.
- While you edit a spark, its suggested priority follows what you type. For several sparks, the button shows their level when they share one.

Plugin 0.21.1 ships this page.

## 2.13

- Sparks have a fourth level, Critical, above High. Only you can set it: the page suggests High at most.
- The priority list opens around its button, with the current level on the button and a few words on what each level means.

Plugin 0.21.0 ships this page.

## 2.12

- A Claude Handoff status: move a card there and Claude finishes that thread alone, then asks for your review. You have 8 seconds to undo it.
- Add a note to a handoff, such as "keep it simple". Once you begin one, nothing is sent until you press Send.
- When a usage limit is nearly used up, the page asks before it hands anything to Claude.
- Select several: tick up to 6 cards and hand them off together, with one note for all.
- Start and hand off, beside Start on a spark: its thread goes to Claude as soon as it appears.
- The card says how far it is: sent, with Claude, waiting on a build, or not sent and why, with a way to copy the words.
- When Claude is done the card moves by itself to Ready for review, Waiting on you or Failed, with a "From Claude Handoff" tag.
- Three new robot animations: Relay run, Captain and Serving tray.

Plugin 0.20.0 passes the handoff on to its thread, which can start Claude there. Older plugins can't, so the card then says "Not sent".

## 2.11.2

- The project buttons at the top no longer show counts. Pick a project in the list beside the search to see its numbers.

Plugin 0.19.2 ships this page.

## 2.11.1

- The statuses are in order of how much they need you: Waiting on you, Failed or stopped, Ready for review, Working, Idle, Snoozed, Resolved. The sections, the numbers at the top, the bar for dragging and the Move to list all follow it.

Plugin 0.19.1 ships this page.

## 2.11

- Combine into 1: tick 2 to 6 sparks of one project on the Sparks page to start one thread that holds all of them. Start 3 threads, beside it, still gives each its own.
- Under Started, a shared thread is one entry with the titles of its sparks. They also go back together.
- The alert for a thread that grew from a spark now shows the name and robot its card has.
- A thread started from a spark is still found when it has said more since, or when its first message was long.

Plugin 0.19.0 ships this page, and saves the code of the spark a thread grew from.

## 2.10

- A real footer in the header's colours, below the last section. You see it only after scrolling down, also when the page is short.
- A robot packs a box for each thread finished in the last 7 days, as many as fit, and a sign shows the number.
- Back to top, and a link to what is new beside the version.
- "All projects up to date" or "2 projects behind" replaces "Plugin by project". Press it for the version of each project.
- The Sparks page no longer has the row of links at the bottom.

Plugin 0.18.0 ships this page.

## 2.9.3

- A held robot no longer stays stuck when the page is not told that you let go. The page now listens for a second sign of it, the next press puts everything back, and so does leaving the page.

Plugin 0.17.3 only ships this page.

## 2.9.2

- Press and hold a robot to move its card, by touch or mouse. Every section closes to one row, also the empty ones, and you drop the robot on the one you want. After that the sections are as they were. Until now cards could not be dragged by touch.
- A swipe that starts on a robot still scrolls, and a tap still opens its name.
- Escape during a drag no longer opens the name box.

Plugin 0.17.2 only ships this page.

## 2.9.1

- Working and Waiting have switched places in the row of numbers at the top. The sections below keep their order.

Plugin 0.17.1 ships this page.

## 2.9

- Start sends a spark to its project's main chat by itself, so there is nothing to paste. It needs a thread in that project that was used in the last hour. Otherwise it copies the text, as before, and the project's box says so.
- Select several has a Start for all the ticked sparks. Sparks of one project go in one message. The bar now stays in view at the bottom.
- Each project's box shows how large its main chat is and whether starting is cheap now.
- A spark says where its start is: sending, waiting for its thread, or not sent, with a way to copy it or put it back.

Plugin 0.17.0 ships this page, sends the start requests and saves each main chat's size.

## 2.8

- Sparks: ideas, bugs and other work wait as baby robots until you start them, instead of in threads of their own. Their number is the first in the top row and opens the Sparks page.
- The Sparks page has a box for each project. Type in it and press Enter to add a spark there. Buttons pick which projects show, with search, type, sort and changing several at once beside them.
- Each spark has a priority: high, normal or low. The page suggests one and says why, until you set your own.
- Start copies a text and opens the project, where you paste it to make the thread. The page then finds that thread, and the spark's robot grows up into it, with the same name and colours.
- The main page has a Sparks section too, closed until you open it.
- In a project's thread, a message that begins with "Spark:" is saved as a spark and never reaches Claude, so it uses no tokens. "Add the following sparks:" and a list saves each one. In a project's main chat, Claude saves them with a short reply. [How sparks work](plugin/README.md#sparks)

Plugin 0.16.0 ships this page, saves sparks from threads and adds a skill that saves them from the main chat.

## 2.7.3

- Every robot has a pad and cable. A thread with no recent report of its machine shows as off, unless Claude is working there now. Pointing at the robot says when that is an assumption.

Plugin 0.15.3 only ships this page.

## 2.7.2

- Archived threads show a grey pad and a loose plug. They showed none before. This needs plugin 0.15.2 in one of the project's threads.

Plugin 0.15.2 ships this page and reports archived threads as off.

## 2.7.1

- The pads and cables no longer disappear when a thread on an older plugin reports. This needs plugin 0.15.1 in one of the project's threads. Plugin 0.15.0 alone shows none.

Plugin 0.15.1 ships this page and saves machine states apart from the list of threads, which older plugins replace.

## 2.7

- Each robot stands on a power pad with a cable under its name plate, which show whether the thread's cloud machine is on. On: the pad is green, the cable is plugged in and power runs up it. Off: the pad is grey and the plug hangs beside its socket. Compact view has the pad only.
- Pointing at a robot says it in words.
- The pad and cable are left out when the state is not known, or when "on" comes from a report older than 15 minutes. This needs plugin 0.15.0 in one of the project's threads. [What it can tell](plugin/README.md#whether-a-machine-is-on)

Plugin 0.15.0 ships this page and reports whether each thread's machine is connected.

## 2.6

- Cards are in order of urgency, with rules for each status. For example, Waiting on you starts with threads that have waited over 24 hours, then those closest to done. Threads where nothing has started come last. [All rules](plugin/README.md#the-order-of-the-cards)
- A thread that Claude's limit for tasks at the same time kept from starting is at the top of Failed, with what to do about it. It looked like it was working before. This needs plugin 0.14.0 in one of the project's threads.
- Cards keep their places while you point at their list or have a card's actions open.

Plugin 0.14.0 ships this page and passes on the errors that Claude leaves in a thread.

## 2.5

Phones only (pages up to 560 px wide):

- Snooze, Move to, Mark reviewed, Undo move and Wake now are behind one "..." button on each card, and open inside the card.
- Search, sync, alerts, today's activity, Collapse all and Compact view are in one menu at the top right. It pushes the page down instead of covering it.
- The six status numbers are in one row. Waiting and Failed are solid blocks of colour while they hold threads.
- On each card, the project and the time share one line above the title. A thread waiting on a build says "Build" and the time there.
- Thread titles are 44 px tall to tap.

Plugin 0.13.0 ships this page.

## 2.4

- A bigger robot room in the header on computers: 207 px tall in all, up from 135.
- Two screens on its wall show the 5-hour and weekly usage and when each resets, in place of made-up charts.
- Point at a robot, or tap it, for a label with its name, thread and status. Click the label to go to its card. Clicking the robot still plays a trick.
- A window follows the time of day, and lamps light the room at night.
- Flags go up when no thread in any project is waiting or failed.
- Walking robots step to the front of the floor, so they pass the ones at work.
- On phones and narrow pages, the robots get a full-width strip under the title, with both limits on it. About five fit on a phone instead of one.
- Phones no longer have the Usage limits section, because the strip shows the limits. The forecast and the pace setting are on wider pages.

Plugin 0.12.0 ships this page.

## 2.3

- Animation library, opened at the bottom of the page beside "Pause robots": all 27 status animations, 6 tricks, 6 trips between statuses and 5 alert sounds, each with a name and when it is used.
- Play all, previous and next (arrow keys too), pause, slow, and a choice of robot colour, antenna and feet.
- A switch for each status animation, trick and trip. Robots stop using the ones switched off, on every device. Each status keeps at least one.

Plugin 0.11.0 ships this page.

## 2.2

- Checklists are open by default. Finished steps fold under the last one, with a button such as "+2 done", and every unfinished step shows.
- An open checklist is not repeated in the "Step" and "Waiting for" lines.
- Robots wear a name tag under them, with a band in their own colour. Click the robot or its tag to rename it.
- The project label is beside the thread's name, and it opens the project. This works in alerts and Today's activity too.
- Threads that moved while the page was in another tab travel when you come back, the last three at most.

Plugin 0.10.0 ships this page.

## 2.1

- When a thread changes status, its robot carries it to the new one along the top of the numbers. A light trail follows under the robot with a soft spotlight around it, then spreads across the new status.
- Six ways to travel, picked at random and never the same twice in a row: walk, skateboard, jetpack, big hops, cartwheels and moonwalk.
- The old number drops when the robot leaves, and the new one rises when it lands.
- The numbers sit 14 px lower (16 px on phones), so the robots have room.

Plugin 0.9.9 ships this page.

## 2.0

- Waiting on a build is no longer a status. Those threads are under Working, after the active ones, with "Waiting on a build" and the time in teal on the card. They keep their builder robots.
- An alert when a build has run for over 2 hours, in place of the alert when one starts. The time on the card turns amber then too.
- Six big numbers instead of seven, in two even rows on phones.

Plugin 0.9.8 ships this page.

## 1.9

- The seven big numbers are back at the top, in place of the slim bar. Waiting and Failed are tinted while they hold threads, and empty statuses, Idle and Resolved are quiet.
- Search, the project filter, the view buttons and the tools share one row under the numbers. On phones that row is icons, and Search and View open from it.
- Everything else from 1.8 stays.

Plugin 0.9.7 ships this page.

## 1.8

- Threads start much higher. Statuses and tools share one slim bar, and Search and View open from buttons. Closing Search clears it, so a hidden search never hides threads.
- Waiting and Failed are filled in when they hold threads. Idle and Resolved are quiet.
- A status with no threads no longer takes up space.
- The compact view never cuts off how long a thread has waited or worked.
- The gap above "steps done" is the same on every card.
- "Turn on sound" replaces "Alerts: click for sound", and project buttons carry an arrow because they open the project.
- Removed the Projects, Open threads and Longest wait figures. "Updated" is now under the title.

Plugin 0.9.6 ships this page.

## 1.7

- Waiting on you is a darker amber in light mode, so its bars stand out on white.
- No text is smaller than 13 px. On phones the seven counts take two rows, so their names fit at full size.
- Buttons, menus and links to files are 36 px tall with a mouse and 44 px by touch.
- One set of sizes for the whole page: five text sizes plus the big numbers, two corner sizes and six gaps.
- One style each for small tags and text buttons.
- The compact view shows the full waiting time on computer screens instead of cutting it off.

Plugin 0.9.5 ships this page.

## 1.6

- Alerts close by themselves after 10 seconds and show a countdown. It holds while you point at the alert or the page is out of sight. The time is a setting under Alerts, including "I close them".
- Idle and Resolved stay closed until you open them, even when a thread moves there.
- Waiting on a build needs a job that is running now or an open checklist step. A promise about a later job no longer counts.
- Ready for review needs something to check or a request. Other replies go to Idle, whose header shows how many are new.

Plugin 0.9.4 ships this page:

- Fixed: the page had stopped updating itself. It had grown past what one read returns, and Claude refuses to replace a page that was not read to its end. The plugin now reads all of it.
- The README explains the sorting, and that merged releases arrive by themselves.

Plugin 0.9.3 shipped the same page without the fix.

## 1.5.2

- Corrected again how updates arrive: a running thread keeps its version until its cloud machine restarts, which can take hours. Plugin 0.9.2 carries the same change, and its README explains how to update by hand.

## 1.5.1

- Corrected how updates reach a thread, on the page and in the README: a running thread updates by itself after a quiet spell, so no new thread is needed. Plugin 0.9.1 carries the same change.

## 1.5

- "Plugin by project" no longer switches between versions. It shows the newest version in each project and names threads that still run an older one.

Plugin 0.9.0:

- Updates the page by itself when it ships a newer one. Settings are kept.
- Each thread reports its own version.
- The README lists expected resource use, including tokens (none).

## 1.4

- Moving a card into or out of Resolved resolves or reopens the thread in Claude. Other statuses can't be changed from outside, so those moves still show only on the page. Needs plugin 0.8.0.
- A card says when a move applies only on the page, for example because the thread is no longer running.
- The download button is always first, and Mark reviewed and Snooze stay together.

Plugin 0.8.0:

- Creates the Control Center page on first use, so nothing has to be published by hand.
- A description within the marketplace's 500 characters.

## Plugin 0.7.1

- Removed the icon setting, which claude.ai does not support and warned about.
- A fuller description for the plugin's Overview, and a README without the raw image code.

## 1.3

- A card links to the newest file to install and test. If the file is only attached in the thread, the link opens the thread.
- A pencil after each thread's name renames it, here at once and in Claude the next time the thread runs. Claude refuses for a thread you named yourself, and the card says so.
- The plugin versions at the bottom of the page are collapsible and say which projects are behind.
- Plugin 0.7.0: shown as Control Center Dashboard, with a robot icon. Keeps the newest file link and renames threads.

## 1.2.1

- The bottom of the page lists the plugin version each project is running.

## Plugin 0.6.1

- This repository is now a plugin marketplace, so claude.ai can keep the plugin up to date.
- The plugin finds the page by its title instead of an id in the code.

## 1.2

- The usage limits section collapses to one line per limit, with a warning only when you are on pace to run out. It starts closed on phones and remembers your choice.
- Cleaner usage limits on phones.
- Theme menu: light, dark or automatic, and an accent colour from a palette or your own pick. Status and project colours stay the same.

## 1.1

- Shows the 5-hour and weekly usage limits, with a forecast from your pace over a time you choose.
- Drag a card to another status, or use Move to on a phone. It stays until something changes in the thread, and can be undone.
- Pixel-art title.
- Plugin 0.6.0 records the usage limits and token totals.

## 1.0

- Clicking a robot in the header plays a trick.
- Each project has its own icon and colour, shown wherever the project is named.

## Before this repository

- 0.9: robots with three animations per status, alerts, snooze, compact view and today's activity.
- 0.8: cards sit side by side where they fit neatly.
- 0.7: control room header, project bar, and sections that open and close themselves.
- 0.6: Ready for review and Waiting on a build are worked out by the page.
- 0.5: plugin 0.5.0 sends messages as written, so most changes need no new plugin.
