# Control Center

<img src="docs/icon.png" width="96" alt="A small purple pixel robot ringing a bell">

One page that shows every Claude thread across all of your projects, grouped by what it needs from you. A small plugin feeds it with no model calls, so keeping it up to date uses no tokens.

Current version: 2.41 (plugin 0.49.0). See [CHANGELOG.md](CHANGELOG.md).

## In short

Control Center is a private web page inside Claude, plus the plugin that feeds it. It is for people who run many Claude threads at once and want one place to see what needs them, go there and carry on. It is made to stay open beside Claude on a computer, and also works on a phone.

**What you can do with it now:**

- **See** every project's threads sorted by what they need from you, with their open questions, steps, latest replies and files to test. Next opens the one that needs you most, and says how many are left. One switch shows only those whose machine is on.
- **Act** without opening the thread: rename, resolve, snooze or close it, change its model, or hand it to Claude to finish alone.
- **Keep ideas** as sparks, with screenshots if you like, and turn one or several into threads with one press.
- **Release together:** a switch for each project has its threads finish and wait. What waits has a status of its own, with a button that has Claude build it as one batch. Each new version then gets a checklist for you to test. If its test copy is a Claude artifact, you can test beside the steps, and it says when you need your phone for one. Its card leads you up to the release.
- **Watch the limits:** usage, and how many threads can run at once. It restarts threads that the task limit stopped.
- **Look back** in the reports: your wins of the week, the day, the time spent on each project, where your tokens went, what fills the page's storage, and whose idea each change was.
- **Look through the code** of a thread or a batch on its card, one file at a time, with a link to its branch on GitHub.
- **Find your way** with the how-to guide, which points at the real buttons.
- **Enjoy it**, if you like: robots that celebrate when nothing needs you any more, and a building that grows with each finished step. One switch turns all of that off.
- **Set it up** on one page of options, which shows what still needs an answer, with automatic backups of your sparks, settings and history.

**What it can't do:** alerts work only while the page is open, a quiet project's statuses can be old (its button says how old), and the projects' main chats are not on the page. All of it is in [the known limitations](LIMITATIONS.md).

_Checked for version 2.41._

## What it does to your token use

**Expect about 1 to 2% more on an ordinary day, and none if you only look.** Used well, it can come out lower. This is an estimate from the prices and one measurement, not a study of many users.

| What you do | What it adds |
| --- | --- |
| Look at the page, read a thread's code, get alerts, sort, rename, close, add sparks on the page | Nothing |
| Copy a suggested project setting into a project's instructions | About 170 tokens that Claude reads along in each of its new threads. The one for a quiet main chat is meant to save more than that |
| Put a screenshot on a spark | Nothing until its thread opens it: about 1,000 to 5,000 tokens for each picture |
| Have the plugin in a thread | About 120 tokens that Claude reads along, around 0.1% of a thread |
| Switch on "Hold finished work" for a project | About 170 more tokens that Claude reads along in each of its new threads. Releasing together saves more than that |
| Start a spark while the project's main chat is still cached | The main chat reads itself about 3 times, at a twentieth of the normal price: around 4% of a thread. The new thread then costs what any thread costs |
| Start a spark after the main chat was quiet for over an hour | The same, but the first read is at a higher price: around 30% of a thread |
| Have Claude write the test checklist of a new version | About 1,000 tokens for six changes, once for each version, and a few thousand (a guess) to try its steps in the test copy first. Testing with it adds nothing |
| Give a small job the Light level | Saves: that thread's tokens cost half |
| Give a hard job the Deep or Fable level | Raises it. The page asks first, and says how much more the model costs per token |

**The ordinary day** is 5 threads of 5 million tokens each, nearly all of them cheap re-reads, on Opus 5.6. Two start from sparks, with a main chat of 100,000 tokens. If both start after a quiet hour, the day costs about 13% more. If one of the 5 threads runs on Sonnet 5.6 instead, it costs about 10% less.

**Without the page** you would pay most of this too, because asking the main chat yourself to start a thread also makes it read itself. What can really raise your use is that the page makes it easy to run more threads at once. That is Claude's work, not the page's.

The shares go by [list prices](https://platform.claude.com/docs/en/about-claude/pricing), because Claude does not publish how plan limits count each kind of token. Larger main chats and smaller threads make them higher. [The measurement, and how to use fewer tokens](plugin/README.md#sparks-and-tokens).

_Checked for version 2.41._

## What it does

- Groups threads into Waiting on you, Failed or stopped, Ready for review, Working, Waiting for release, Waiting on testing, Analysis, Idle and Resolved, in that order, mostly by how much they need you, each acted out by a small pixel robot. A thread waiting on a build is under Working, with the build and its time on the card.
- Keeps ideas, bugs and other work for later as sparks: baby robots with a page of their own, that grow up into threads when you start them. Add one on either page, in a thread or in a project's main chat. The page guesses its category for no tokens. Start one or several with one press, each in its own thread or combined into one. Sparks about the same thing are put together for you, for no tokens. One button finds sparks that may already be done or have a thread, and offers to delete them. Move and resize the projects on that page as you like. Paste a screenshot on a spark and its thread sees it. [How sparks work](plugin/README.md#sparks)
- Saves tokens by starting small jobs on a smaller model: each spark gets a level (Quick, Light, Standard, Deep or Fable), suggested from its words for no tokens and yours to change. Anything above Standard asks first, and Fable runs only once you tick a box for it. Each thread's card shows its model and effort, and changes them. [How the levels work](plugin/README.md#model-and-effort)
- In each status, puts a version that waits for your yes to release it first, then the urgent threads, then those whose cloud machine is on, by rules that fit it, such as the threads closest to done. [The order](plugin/README.md#the-order-of-the-cards)
- Counts the cloud machines that are on and estimates how many more fit under Claude's limit on tasks at the same time. Shows what is on, sorted into what is safe to release and what to check first, with one button to release all the safe ones, and starts threads that the limit stopped again when there is room. To make room it archives resolved threads by itself, unless you turn that off. [How it works](plugin/README.md#claudes-limit-on-tasks-at-the-same-time)
- Shows at each robot whether the thread's cloud machine is on, with a lit pad and a plugged-in cable. [What it can tell](plugin/README.md#whether-a-machine-is-on)
- Names the thread that needs you most, with its status and what it wants from you, and opens it when you press Next. Skip passes over it, and a press on its name goes to its card. It uses no tokens. [How Next picks](plugin/README.md#next)
- Has two small toys in the robots' room, a domino run and a ball, for when your threads are busy and none needs you. They close by themselves when one does. [Play while you wait](plugin/README.md#play-while-you-wait)
- Shows how many threads each status has at the top, with Waiting and Failed tinted. They stay in sight while you scroll. The usage limits and a search line sit right under them, as one block that is always as wide as the page. On the main page they and the search line stay in view while the robot room above them scrolls away. [The top of the page](plugin/README.md#the-top-of-the-page) When a thread changes status, its robot carries it there along the top of the numbers.
- Gives each card a thick outline in the colour of its status, with a green light running along it while the thread's machine is on. Long text shows two lines until you press Show more. [How the cards work](plugin/README.md#what-a-card-shows)
- Shows what a thread changed in its code, one file at a time, and links its card to the branch on GitHub. It uses no tokens, and it can be turned off. [Code changes](plugin/README.md#code-changes)
- Builds something below a working robot: each finished step of its checklist adds a piece, and the last step shows what it is. It can be turned off. [Building site](plugin/README.md#building-site)
- Warns under a robot when its thread's context is 75% full, in red from 90%.
- Shows each checklist open, with finished steps folded under the last one, and every project label links to its project.
- Has a footer below the last section, where a robot packs a box for each thread finished in the last 7 days. It also has the version, a link to what is new, the plugin status of your projects, Pause robots and Back to top.
- Has a how-to guide beside Options: search for what you want to do, read it in a few steps, and "Show me" rings the real button. It uses no tokens. [How it works](plugin/README.md#the-guide)
- Puts an aura around each robot at work on High effort or more. You can change its shape, colour and size for each model and effort.
- Has an animation library, opened from the footer: view every robot animation, those of sparks, the auras and the celebrations of the robot room included, and every alert sound, and switch off the ones you do not like.
- Now and then, after finished work, something new turns up around the robots. It costs no tokens, asks nothing of you and only changes how things look. Turn it off with Game features, under Options.
- Moves a card when you press and hold its robot, by touch or mouse: the other sections close to one row, and you drop the robot on the one you want.
- Keeps the threads of a status in your own order: drag a card with a mouse, or hold its robot by touch, and see where it lands before you let go.
- With a pen, such as on a foldable phone: write sparks by hand on a notepad, one on each line, and draw around cards to hand off, snooze or move them together. [Using a pen](plugin/README.md#using-a-pen)
- On an Android phone or tablet, has a Full screen button that hides the bars of the browser and the phone. [Where it works](plugin/README.md#the-top-of-the-page)
- On a phone, keeps Snooze, Move to, Mark reviewed and Close behind the "..." button on each card. They open inside the card.
- Links to the newest file to install and test, such as an APK.
- Renames threads, here and in Claude.
- Resolves or reopens a thread in Claude when you move its card.
- Closes a thread with Close on its card: the card leaves the page and the thread is archived in Claude, with 8 seconds to undo. A list under the sections brings it back. [How it works](plugin/README.md#closing-a-thread)
- Keeps lists and analyses apart from finished work: when you asked a thread to assess something, its answer is under [Analysis](plugin/README.md#analysis).
- Collects finished threads that wait to be released together, has Claude build them as one batch, powers off those that are idle, and resolves them once it is live. You can mark the ones you have looked over: [how it works](plugin/README.md#waiting-for-release).
- Gives you one checklist for each new version to test, before and after it goes live, and shows the next step up to the release. What doesn't work is fixed first or becomes a spark. Pick the checklist up, and it stays in the header while you move between pages: [how it works](plugin/README.md#waiting-on-testing).
- Opens the test copy of a new version inside the page, with what to test beside it. [How it works](plugin/README.md#testing-in-the-test-copy).
- Celebrates when a version goes live, or as soon as you have tested it. [Each part can be switched off](plugin/README.md#celebrations).
- Hands a thread to Claude with "Hand off to Claude" on its card. Claude finishes it alone, stops only for your pick of a new look, and asks for your review: [how it works](plugin/README.md#handing-off-to-claude).
- Shows the 5-hour and weekly usage limits on two screens in the header, beside a sign with the Claude plan you picked. On wide pages, a line under the status numbers says whether each limit lasts until its reset or when it runs out, and stays in sight while you scroll.
- Has a robot room in the header, under a neon rooftop sign, with a window that follows the time of day. The small dish beside the sign asks every awake thread for its latest status. Point at a robot, or tap it, to see its name, thread and status, and to go to its card.
- Reads the start and the end of a long reply, so a question at the end is not missed. How much it reads is an option.
- Tracks the development time spent on each project, for no tokens: how long it was active, about how much of that was you, and how long Claude worked. [What counts](plugin/README.md#development-time)
- Has every setting on one Options page, in nine sections that each say in one line what is set: alerts, projects, suggested project settings (texts to copy into a project's instructions), threads, sparks, limits, look, robots and fun, and backup. [What you can set](plugin/README.md#options)
- Backs up your sparks, options and history by itself to a second private page, and to files on a Windows computer if you install that page as an app. Restoring one removes nothing. [How it works](plugin/README.md#backups)
- Alerts that close by themselves with a countdown, a warning when a usage limit passes the percentage you choose, snooze, dragging cards between statuses, project icons, light and dark, and an accent colour.
- Has a Reports page: a shelf of small screens, one for each report, with a picture of its data. It holds your wins of the week with your personal bests, the day's activity, the development time per project, token use by thread, project, model, effort and skill, the page's storage with a way to free up space, and the known limitations.
- Lists its own known limitations, most severe first: [the full list](LIMITATIONS.md).

## What is here

- `plugin/`: Control Center Dashboard (`control-center-sync`), a Claude Code plugin. Each project's threads report their own status to the page's database.
- `plugin/page/index.html`: the page, a single file that runs as a Claude artifact with a database. The plugin creates it on first use.
- `plugin/page/backup.html`: the backup page, made the same way. Installed as an app it writes backups to files.

The page's text sizes, corners, gaps and control heights are named once at the top of its styles. Use those names in new styles instead of numbers.

The page and the plugin have separate version numbers. Most changes only touch the page.

## Install

On claude.ai, for the threads in your projects:

1. Open **Customize**, then **Plugins**. Press **Add**, then **Add marketplace**.
2. Choose to add from a repository and enter `TDMulholl/Control-Center`. The repository is public, so you don't need to connect GitHub.
3. Turn on **Sync automatically**, so that new versions arrive by themselves.
4. In the list of plugins, select **Control Center Dashboard**, then press **Add**.
5. Start a new thread in any Claude project and send it a message. After about half a minute the plugin creates your own private page, called Control Center, in your artifacts.
6. Start a new thread in each other project you want on the page.

In a terminal, for Claude Code on that computer:

```
claude plugin install control-center-sync --marketplace TDMulholl/Control-Center
```

A plugin installed in a terminal stays on that computer. It is not added to your claude.ai account, so the threads in your projects need the claude.ai steps. The other way round works: Claude Code gets the plugins of the claude.ai account you sign in with.

**To update or remove it:** on claude.ai, open Manage Marketplace and select **Check for updates** in the Control-Center menu, or open the plugin and select **Remove** in its menu. In a terminal, use `claude plugin update` or `claude plugin uninstall`, then `control-center-sync@control-center`. Your page stays in your artifacts until you delete it.

The page updates itself when the plugin ships a newer one. [plugin/README.md](plugin/README.md) covers versions and setting the page up by hand.

## Resource use

No tokens for keeping the page up to date: neither the plugin nor the page asks Claude for anything. A thread you hand to Claude uses what Claude's work there takes. Turning a spark into a thread, and saving one from a project's main chat, do use tokens: [how many, and how to use fewer](plugin/README.md#sparks-and-tokens). Saving from the main chat takes one Claude reply, and the skill for it adds a few lines to what Claude reads. Each thread sends a few small requests when a turn starts or ends, about 700 in its first idle hour (plus up to 12 for each other thread whose machine is on), 24 an hour after that, and none after 12 hours. Storage is roughly 5 to 30 KB per project. [Details](plugin/README.md#resource-use)

## Checking the plugin

```
node scripts/release.mjs check
claude plugin validate plugin
claude plugin test plugin
```

GitHub runs these on every pull request. The first one finds versions or descriptions that do not match, a missing changelog entry, a changed plugin name, install steps that do not match the plugin, a summary in this README that was not looked through for the new version, a button, status or report that the how-to guide has wrong or leaves out, and private details in a file. GitHub also installs the plugin from the repository's files.

To raise the version everywhere, with the page's version first and the plugin's second:

```
node scripts/release.mjs bump 2.8 0.16.0 "what is new"
```

## Upkeep

Some parts go out of date unless someone looks after them. [UPKEEP.md](UPKEEP.md) lists each job, how to do it, about how many tokens it takes Claude and whether a check catches it when forgotten. In short:

- **At each release** (10 jobs, about 44,700 tokens): version numbers, changelog, description, both READMEs with their resource use, known limitations, the how-to guide, the upkeep list itself, and a look at the live page.
- **When something changes** (15 jobs, about 38,000 tokens): the guide's topic for a changed feature, what goes along with a new option, report, status, animation, game feature or kind of saved data, with a change of the backup page, with a setting that has to be answered, with the rule that holds finished work, with what the plugin keeps of a reply, and with a move of the repository.
- **Every month** (6 jobs, about 87,000 tokens): what depends on Claude, such as model prices, the models on offer and the menu names in the install steps.

The release check fails until the list was gone through for the new version, and when these numbers differ from it. The tokens are [mostly estimates](UPKEEP.md#token-use), for doing every job of a group once.

## Privacy

Thread titles and messages are stored only in the databases of your own two private artifacts, Control Center and its backup, and in backup files on your computer if you turn those on. None are in this repository.
