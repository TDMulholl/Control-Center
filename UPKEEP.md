# Upkeep

What has to be kept up by hand so that Control Center stays right, and when. A job is here if something would quietly become wrong or out of date without it.

At each release:

1. Do every job under "At each release".
2. Compare the new changelog section with "When something changes", and do the jobs it touches.
3. Look at the dates under "Every month", and do what is more than a month old.
4. Add a job for anything new that needs upkeep, and take out what no longer does. The README has a summary of this file: correct it too.
5. Change the version below. The release check fails until then.

_Checked for version 2.30._

"Caught" says what happens if a job is forgotten. **Check** means that `node scripts/release.mjs check` or the plugin's tests fail. **By eye** means that nothing warns you.

## At each release

| Job | How | Caught |
| --- | --- | --- |
| **Version numbers** | `node scripts/release.mjs bump` raises them everywhere | Check |
| **Changelog** | Say in `CHANGELOG.md` what changed, for someone who uses the page | Check, but only that the section is there |
| **Plugin description** | "New in ..." in `plugin.json` and `marketplace.json`, the same in both and at most 500 characters. `bump` writes it | Check |
| **README** | Compare what it says about the app with the new changelog section | By eye |
| **Plugin README** | The same, and its tables of options, sorting rules, what is saved and what is changed | By eye |
| **Resource use** | Requests, storage and page size in both READMEs. Work them out again if the plugin reports more or differently. The page size is that of `plugin/page/index.html` | By eye |
| **Known limitations** | Add new ones to `limitations.json`, move fixed ones to `fixed`, then run `node scripts/release.mjs list` | Check, but only that someone looked |
| **The live page** | After the merge, read the version in your page's footer. A page changes only when a thread starts with the new plugin | By eye |

## When something changes

| Job | When | How | Caught |
| --- | --- | --- | --- |
| **Install steps** | The plugin's name, repository or install command changes | Change them in both READMEs | Check |
| **Saved data** | The page or plugin saves something new, or in another form | Describe it in the comment at the top of the page's script, keep older data loading, and add it to "What it saves" in the plugin README | By eye |
| **Backup and reset** | An option is added | Put it on the Options page, in its section's reset, in the backup and in the plugin README's list of options | By eye |
| **Reports** | A report is added | Give its `<main>` a `data-report` and `data-at`, so that the Reports page lists it, and name it in the README | By eye |
| **Animation library** | A robot animation or sound is added | Add it at the end of its list, because switched-off ones are saved by number, and name it in `SHELVES` | By eye |
| **Statuses** | A status is added, renamed or moved | Change the numbers, sections, "Move to" list, options and both READMEs together | By eye |
| **Word lists** | A status, category or group of alike sparks is often guessed wrong | Correct the words the page looks for, such as `GUESSES` and `SAME` | By eye |
| **Plugin tests** | The plugin reports or changes something new | Add a test in `plugin/tests` | By eye |

## Every month

These depend on Claude or on other tools, so they can go out of date without a change here. Also do one as soon as you see that it is wrong.

| Job | How | Caught | Last done |
| --- | --- | --- | --- |
| **Model prices** | Compare `PRICES` and `LONG_PRICES` in the page, and the prices in the plugin README, with [Claude's prices](https://platform.claude.com/docs/en/about-claude/pricing). A model without a price shows tokens but no dollars | By eye | 2027-01-01 |
| **Models and efforts** | Compare the choices for sparks and threads, in the page and in `register.ts`, with what Claude offers | By eye | Not recorded |
| **Install menus** | Follow the install steps on claude.ai, and correct the names of its menus | By eye | 2026-12-31 |
| **Claude's own tools** | See whether new reports still reach the page. The plugin reads threads through Claude's project tools, which can change without notice | By eye | Not recorded |
| **Token measurement** | Measure the cost of starting a spark again if models, prices or caching changed, for "Sparks and tokens" in the plugin README | By eye | 2026-12-31 |
| **Versions the checks use** | Raise Claude Code, Node and the two actions in `.github/workflows/checks.yml`, and see that the checks pass | By eye | 2027-01-01, only Claude Code |
