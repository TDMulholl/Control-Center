# Upkeep

What has to be kept up by hand so that Control Center stays right, and when. A job is here if something would quietly become wrong or out of date without it.

At each release:

1. Do every job under "At each release".
2. Compare the new changelog section with "When something changes", and do the jobs it touches.
3. Look at the dates under "Every month", and do what is more than a month old.
4. Add a job for anything new that needs upkeep, and take out what no longer does. If you know what a job really took, put that in place of the estimate. Then correct the token summary below and the summary in the README.
5. Change the version below. The release check fails until then.

_Checked for version 2.40._

"Caught" says what happens if a job is forgotten. **Check** means that `node scripts/release.mjs check` or the plugin's tests fail. **By eye** means that nothing warns you.

"Tokens" is what Claude reads and writes anew when it does the job once. [How they are counted](#token-use)

## At each release

| Job | How | Caught | Tokens |
| --- | --- | --- | --- |
| **Version numbers** | `node scripts/release.mjs bump` raises them everywhere | Check | 500 |
| **Changelog** | Say in `CHANGELOG.md` what changed, for someone who uses the page | Check, but only that the section is there | 2,000 |
| **Plugin description** | "New in ..." in `plugin.json` and `marketplace.json`, the same in both and at most 500 characters. `bump` writes it | Check | 200 |
| **README** | Compare what it says about the app with the new changelog section, first in the two summaries at its top. Take what ships out of "Being worked on", then change their "Checked for version" lines | Check, but only that someone looked at the summaries | 4,000 |
| **Plugin README** | The same, and its tables of options, sorting rules, what is saved and what is changed | By eye | 15,000 |
| **Resource use** | Requests, storage and page size in both READMEs. Work them out again if the plugin reports more or differently. The page size is that of `plugin/page/index.html` | By eye | 1,000 |
| **Known limitations** | Add new ones to `limitations.json`, move fixed ones to `fixed`, then run `node scripts/release.mjs list` | Check, but only that someone looked | 12,000 |
| **Guide** | Compare `guide.json` with the new changelog section: add and correct topics, give new ones the version in `since`, raise `checked`, then run `node scripts/release.mjs list` | Check for button names, "Show me", and a topic for each status, report and section of the options. Not for an explanation that is wrong | 6,000 |
| **The live page** | After the merge, read the version in your page's footer. A page changes only when a thread starts with the new plugin | By eye | 2,000 |
| **This file** | Follow the steps at the top: add and take out jobs, correct the tokens and dates, and correct the summary in the README | Check, but only the version and the totals | 2,000 |

## When something changes

| Job | When | How | Caught | Tokens |
| --- | --- | --- | --- | --- |
| **Install steps** | The plugin's name, repository or install command changes | Change them in both READMEs | Check | 1,500 |
| **Saved data** | The page or plugin saves something new, or in another form | Describe it in the comment at the top of the page's script, keep older data loading, add it to "What it saves" in the plugin README, and add a new collection to `WHOLE` or `DAILY` in `plugin/hooks/backup.ts` and to `MORE_KEPT` in the page, or it has no backup. Name it in the Page storage report too: in `SMALL` or `DAILY`, and in `PARTS` if it can go or `NEEDED` if it has to stay, or its size isn't shown | By eye | 3,000 |
| **Backup and reset** | An option is added | Put it on the Options page, in its section's reset, in the backup and in the plugin README's list of options | By eye | 4,000 |
| **Reports** | A report is added | Give its `<main>` a `data-report` and `data-at`, so that the Reports page lists it, and name it in the README and the guide | By eye | 1,000 |
| **Animation library** | A robot animation or sound is added, changed or taken out, or a status, spark category, effort or family of models is added | Follow [the steps below](#keeping-the-animation-library-up-to-date) | Check, but not if a name, a description or the order is wrong | 2,000 |
| **Game features** | A game feature is added | Name it in `GAMES` in the page, and draw, play and save it only inside `game()`, so that the Game features switch turns it off. Then correct what the guide and the plugin README say about the switch | Check, but not for one that nobody named as a game feature | 1,000 |
| **Backup page** | `plugin/page/backup.html` changes | Raise the version in its own footer, or nobody gets the change. The installed app then asks for access to the files again, so do it only when needed | By eye | 500 |
| **Statuses** | A status is added, renamed or moved | Change the numbers, sections, "Move to" list, options and both READMEs together | By eye | 10,000 |
| **Where a check starts** | A page is added, or gets another address | Name it in `onPage`, so that Start testing can say on which page a check starts. Reports are named by themselves | By eye | 500 |
| **Word lists** | A status, category, group of alike sparks or "Already done?" is often guessed wrong | Correct the words the page looks for, such as `GUESSES` and `SAME` | By eye | 3,000 |
| **Guide** | A feature that the guide explains is added, renamed or works differently | Change its topic in `guide.json` in the same branch as the feature, then run `node scripts/release.mjs list` | Check, but not for an explanation that is wrong | 1,000 |
| **Not set up** | A new setting holds something back until it is answered | Add an entry to `SETUP` in the page, and a line to "Not set up" in the plugin README | By eye | 1,000 |
| **Hold finished work** | The words that the plugin gives to threads change | Change `HOLD_TEXT` in `register.ts` and `HOLD_SAYS` in the page together, because the page shows them | By eye | 1,000 |
| **Replies read again** | What the plugin keeps of a reply changes, in `newest` or `ends` | Raise `READER` in `register.ts` to the plugin version that brings it, and at no other time, or threads on two versions read each other's replies again for as long as both run | By eye | 500 |
| **Plugin tests** | The plugin reports or changes something new | Add a test in `plugin/tests` | By eye | 8,000 |

## Every month

These depend on Claude or on other tools, so they can go out of date without a change here. Also do one as soon as you see that it is wrong.

| Job | How | Caught | Last done | Tokens |
| --- | --- | --- | --- | --- |
| **Model prices** | Compare `PRICES` and `LONG_PRICES` in the page, and the prices in the plugin README, with [Claude's prices](https://platform.claude.com/docs/en/about-claude/pricing). A model without a price shows tokens but no dollars | By eye | 2027-01-01 | 23,000, measured |
| **Models and efforts** | Compare the choices for sparks and threads, in the page (`FABLE`, `MODELS`, `NEWEST`) and in `register.ts` (`FABLE`, `MODELS`), with what Claude offers. A new Fable or an older version has to be added by hand | By eye | 2027-01-01 | 5,000 |
| **Install menus** | Follow the install steps on claude.ai, and correct the names of its menus | By eye | 2026-12-31 | 0 |
| **Claude's own tools** | See whether new reports still reach the page. The plugin reads threads through Claude's project tools, which can change without notice | By eye | Not recorded | 0 |
| **Token measurement** | Measure the cost of starting a spark again if models, prices or caching changed, for "Sparks and tokens" in the plugin README | By eye | 2026-12-31 | 56,000, measured |
| **Versions the checks use** | Raise Claude Code, Node and the two actions in `.github/workflows/checks.yml`, the same in `branches.yml` beside it, and see that the checks pass | By eye | 2027-01-01, only Claude Code | 3,000 |

## Keeping the animation library up to date

The library shows every animation a robot has and every alert sound, so that you can look at them and switch off the ones you do not like. It opens from the footer. It does not fill itself: each animation is named by hand in `SHELVES`, in `plugin/page/index.html`. Do this in the same branch as the animation.

**To add one:**

1. Draw it in the list it belongs to. Put it **at the end**, because the ones you switched off are saved by their number.

   | What | List | Line in `SHELVES` |
   | --- | --- | --- |
   | A status, a trick or a celebration of one robot | `POSES` | The one with the same pose |
   | A trip between statuses | `HOW` | `trip` |
   | An alert sound | `TUNES`, and its name in `SOUNDS` | `sound`, with the same name |
   | A toy for a category of sparks | `TOYS`. The first toy of a category is in `TOY` and drawn in `kid` | `toy-` and the category |
   | A way to pack a spark that was started | `PACKS`. The first is drawn in `kid` | `packed` |
   | A getaway | Its driver in `POSES.getaway` and its ride in `RIDES`, in the same order. The truck, the first, is drawn in `march` | `getaway` |
   | The aura of a family of models | `AURAS`, which has its shape and usual colour, and its name in `AURA_MODELS` | `aura` |
   | A colour for auras | `INKS`. It is saved by its name | None |
   | The usual strength of an effort | `POWER`, in order from weak to strong. Efforts below High stay out: they never have an aura | `effort` |
   | A celebration of the robot room, for when the last thread is cleared | `ROOMS`, with its switch in `OPTS.fun.rooms`. Options makes its row from `ROOMS` | `room`, with the same name |
   | The power pad or cable | `CUES` | `power`, drawn in the library's `show` |
   | A hat that turns up by itself | `HATS` | `hat` |
   | A piece in the robots' room that turns up by itself | `PIECES`, with its place in the room | `piece` |
   | A rare celebration | `RARES`. A small one is drawn in `POSES.rare`, in the same order, and a big one in `SHOWS`, with a small picture of it in `RARES` | `rare` |

2. Add its name at the same place in that line of `SHELVES`. Use one to five words that say what the robot does, and no name twice on one shelf.
3. A new group, such as for a new status, needs a line of its own: part, title, colour, when you see it, pose and names. Give a status three animations. A new part also needs a filter in `PARTS`.
4. An aura is drawn behind the robot, apart from it, so neither changes the other. A new family of models gets "Plain glow" until it has a look.
5. Anything that is not in `POSES`, `HOW`, `TOYS`, `PACKS`, `TUNES`, `AURAS`, `POWER`, `HATS`, `PIECES`, `RARES` or `ROOMS` also needs a way to be drawn in `show`, and its size in `size`.
6. Something new that moves on a card needs a class in `MOVING` and a line in `animate`, or it stands still. Don't give it a timer of its own: one clock moves everything, and only what is on the screen.

**Hats, room pieces and rare celebrations** are surprises. The library lists one only after it has turned up, so don't name a new one in the changelog, the README or the guide, and don't say how many there are. Nobody has to do anything to get one: the page brings it by the calendar, after finished work. They are part of Game features.

**To change or take one out:** change its name and description if they no longer fit. Never take one out of the middle of a list or change the order, or the switches move to other animations. Put a new one in its place instead.

**To check it:**

1. Run `node scripts/release.mjs check`. It fails if an animation has no name, a name has no animation, or a sound has another name in Options.
2. Open the library and press Play all. Look whether each name fits what you see, whether the description still says when you see it, and whether a new one moves. Look at a narrow window too.
3. Correct what the README and the plugin README say about the library, if a part was added.

**What stays out:** scenes that fill the page or the header, such as the truck driving off, lift-offs, the toys of Play while you wait (`TOYBOX`), the packing line and the building site on a card (`SITES`, with its own Play under Options). The celebrations of the robot room are in it, in a small room of their own (`roomScene`). They are not one robot, and are seen where they happen. A new way to lift off goes in `SHOWS`, in `lifts` in `OPTS`, and on the Options page, in Robots and fun under Celebrations. The robots in them do belong in the library if they have an animation of their own. The check can't see a robot that is drawn outside the lists above.

## Token use

| When | Tokens |
| --- | --- |
| At each release | 44,700 |
| When something changes | 38,000 |
| Every month | 87,000 |

- **At each release:** most of it is reading the plugin README and the limitations.
- **When something changes:** the total is for every job once. A release usually needs a few of them, or none.
- **Every month:** 56,000 of it is the token measurement, which is needed only when models, prices or caching changed.
- **How they are counted:** numbers are estimates unless they say "measured". They come from the size of the files a job reads, at about 4 characters a token, plus a guess for what it writes. What Claude reads again from its cache in each step is not in them: it is cheap per token, but adds up in a long conversation.
- **0** means a job that you do yourself by looking. No job runs by itself, so nothing here uses tokens until someone does it.
