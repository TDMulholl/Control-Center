---
name: spark
description: This skill should be used when a message starts with "Spark:" or "Sparks:", or the user asks to "add the following sparks", "add a spark", "make a spark" or "save this as a spark". It saves each one to the Control Center page as something to work on later, without starting a thread or the work. Not for questions about what sparks are.
---

# Save sparks

A spark is an idea, a bug or other work the user wants to keep for later. It waits on their Control Center page until they start it there. Saving is the whole job.

- Never start a thread, or suggest one, for a spark. Do not message another thread about it.
- Never begin, research, plan or comment on the work in it.
- Ask nothing. Save what the user wrote.

## Split the message

- Text on the same line as "Spark:" is one spark. The lines under it are its details, even when they are a list.
- With nothing after the colon, each numbered or bulleted item is a spark of its own. Indented lines belong to the item above.
- "Save this as a spark", about something in the conversation: write one spark that a new thread could understand by itself. Keep it to what was said.
- When the message also asks for something else, save the sparks, then do the rest as usual.

## Save

1. Find the page: call `list_artifacts` on the claude-artifacts server with `query: "Control Center"`. Use the slug of the artifact titled exactly "Control Center" with `rel` "mine", leaving out any with `soft_deleted: true`. If there are several, use the slug that sorts first. If there is none, say so and stop. Never create one.
2. Call `db_write` once with that slug and one op for each spark, at most 50. Leave out `ifVersion`:

```json
{"op": "set", "path": "sparks/<message id>-1", "data": {
  "title": "The first line, at most 100 characters",
  "text": "Everything the user wrote for this spark, unchanged, at most 4,000 characters",
  "kind": "feature, bug or other",
  "project": "chan_...",
  "from": {"where": "chat", "message": "cmsg_..."},
  "at": "2026-12-30T23:01:46.000Z",
  "order": 1798671706000,
  "state": "waiting"
}}
```

- The project id, message id and time are on the message that asked: `<project id>`, `<message id>` and `current-time`.
- Number the paths `-1`, `-2` and so on, in the order given.
- `order` is that time in milliseconds, plus 1 for each spark after the first.
- `kind` is `feature` or `bug` only when the text makes it plain. Otherwise it is `other`.
- In a thread, `from` is `{"where": "thread", "thread": "<the thread's id>", "message": "cmsg_..."}`.
- When the user named a skill for the work, add `"skill": "its name"`.
- When the message holds pictures, save them first, as below.

## Save pictures

Each spark holds at most 5. A picture goes with the spark it was sent for. If that isn't plain, give it to the first one.

1. Make a copy of any file over 1 MB or 2,000 pixels on its longest side that is within both, or the thread can't open it later.
2. Call `upload_asset` on the claude-artifacts server with that slug and each file's `path`, a `name` that ends in its type, such as `shot.png`, and `"origin": "person"`.
3. Add to the spark's data, with the width and height in pixels: `"shots": [{"id": "<opaque_id from the answer>", "w": 1280, "h": 720}]`.

If a picture can't be saved, save the spark without it and say so.

If the write is refused because a document exists, the message was saved before: say so, and do not write again. If it fails otherwise, say that nothing was saved.

## Reply

Reply in one or two lines, every time with where adding is free:

> Saved 2 sparks to Control Center. Adding them on the dashboard, or by starting a message in a thread with "Spark:", uses 0 tokens.
