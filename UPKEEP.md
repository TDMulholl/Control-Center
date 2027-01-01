# Upkeep

What has to be kept up by hand so that Control Center stays right, and when. A job is here if something would quietly become wrong or out of date without it.

At each release:

1. Do every job under "At each release".
2. Compare the new changelog section with "When something changes", and do the jobs it touches.
3. Look at the dates under "Every month", and do what is more than a month old.
4. Add a job for anything new that needs upkeep, and take out what no longer does. If you know what a job really took, put that in place of the estimate. Then correct the token summary below and the summary in the README.
5. Change the version below. The release check fails until then.

_Checked for version 2.33._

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
| **Saved data** | The page or plugin saves something new, or in another form | Describe it in the comment at the top of the page's script, keep older data loading, add it to "What it saves" in the plugin README, and add a new collection to `WHOLE` or `DAILY` in `plugin/hooks/backup.ts` and to `MORE_KEPT` in the page, or it has no backup | By eye | 3,000 |
| **Backup and reset** | An option is added | Put it on the Options page, in its section's reset, in the backup and in the plugin README's list of options | By eye | 4,000 |
| **Reports** | A report is added | Give its `<main>` a `data-report` and `data-at`, so that the Reports page lists it, and name it in the README | By eye | 1,000 |
| **Animation library** | A robot animation or sound is added | Add it at the end of its list, because switched-off ones are saved by number, and name it in `SHELVES` | By eye | 1,500 |
| **Backup page** | `plugin/page/backup.html` changes | Raise the version in its own footer, or nobody gets the change. The installed app then asks for access to the files again, so do it only when needed | By eye | 500 |
| **Statuses** | A status is added, renamed or moved | Change the numbers, sections, "Move to" list, options and both READMEs together | By eye | 10,000 |
| **Word lists** | A status, category or group of alike sparks is often guessed wrong | Correct the words the page looks for, such as `GUESSES` and `SAME` | By eye | 3,000 |
| **Guide** | A feature that the guide explains is added, renamed or works differently | Change its topic in `guide.json` in the same branch as the feature, then run `node scripts/release.mjs list` | Check, but not for an explanation that is wrong | 1,000 |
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
| **Versions the checks use** | Raise Claude Code, Node and the two actions in `.github/workflows/checks.yml`, and see that the checks pass | By eye | 2027-01-01, only Claude Code | 3,000 |

## Token use

| When | Tokens |
| --- | --- |
| At each release | 44,700 |
| When something changes | 33,500 |
| Every month | 87,000 |

- **At each release:** most of it is reading the plugin README and the limitations.
- **When something changes:** the total is for every job once. A release usually needs a few of them, or none.
- **Every month:** 56,000 of it is the token measurement, which is needed only when models, prices or caching changed.
- **How they are counted:** numbers are estimates unless they say "measured". They come from the size of the files a job reads, at about 4 characters a token, plus a guess for what it writes. What Claude reads again from its cache in each step is not in them: it is cheap per token, but adds up in a long conversation.
- **0** means a job that you do yourself by looking. No job runs by itself, so nothing here uses tokens until someone does it.
