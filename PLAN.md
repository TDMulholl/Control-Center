# Plan

Updated: 2026-12-30

## Goal

One page that shows every Claude thread across all projects, grouped by what it needs from its owner, kept up to date by a plugin that uses no tokens. It should be good enough to replace the app's sidebar, on a computer and on a phone.

## Status

- Live: page 2.3, plugin 0.11.0. Nothing is being built.
- Newest: the animation library, with a switch for each animation. Older changes are in [CHANGELOG.md](CHANGELOG.md).
- In discussion: ideas for a better header. None is chosen yet.

## Next steps

1. Choose header ideas, draw mock-ups, then build the chosen ones. Suggested first: real usage and thread counts on the wall screens, robot names on hover, waiting and failed robots that come to the front, and robots that do not overlap.
2. Test a new thread in a project that never had the plugin added by hand.
3. Confirm with real use: the alert for a build over 2 hours, the reason on a failed thread, renaming a thread in Claude, the alert sound, and the count in the tab title.
4. Make the design better on mobile ([ROADMAP.md](ROADMAP.md)).

Suggested, not chosen: an alert when usage passes a set percentage.

## Key decisions

- **No tokens.** The plugin and the page never ask Claude for anything.
- **The page does the thinking.** The plugin sends raw messages and the page works out what to show. Prefer changes to the page only.
- **A status exists only if the owner would act on it.** So a thread waiting on a build stays under Working.
- **Big numbers stay on top**, and no width is wasted.
- **Every unfinished checklist step always shows.**
- **Releases go through a pull request,** never a direct push to main, because the plugin marketplace does not pick up direct pushes.
- **The plugin's internal name never changes** (`control-center-sync`), because that breaks installs.
- **New animations go at the end of their list,** because the ones switched off are saved by number.
- **Ideas are suggested first** and built only once approved. Looks are chosen from mock-ups.
