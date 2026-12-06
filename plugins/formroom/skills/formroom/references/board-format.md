# Project and board files

Run the Python helper from the installed skill folder. Its project argument is a working directory outside the plugin. `status` shows the current stage. Each board is a standalone HTML file with its preview images embedded. No service, API key or installation is needed to review it.

## Brief

Use a JSON object with four strings, `summary`, `audience`, `action`, `style`, and three lists of strings, `facts`, `references`, `assumptions`. The summary becomes the board heading. Separate established facts from guesses. References can be URLs with one observation or visual descriptions in the client's own words. Unanswered questions remain assumptions or open questions. Keep the original request in the project.

For a working service, add the following fields to the same brief. The optional `return` field records a real continuity requirement. A landing brief may specify `"surface": "landing"`. Briefs from earlier versions remain valid.

```json
{
  "surface": "product",
  "flow": {
    "entry": "A guest opens Saturday evening and sees the available seats.",
    "result": "The guest reserves B1 and B2. Both seat numbers appear on the ticket.",
    "return": "The ticket wallet still contains the reservation after a reload."
  }
}
```

## Directions

Pass a JSON object with a `directions` array. Use the number requested for the project, with three as the default. To start a single-direction commission, use `start work --request "…" --directions 1`. A one- or two-direction board supports feedback, revisions and explicit approval in the same way. To change the count for a requested revision, run `board work revised.json --directions 1` or `--directions 2`. Each record has the following shape. Use actual screenshot files relative to the directions JSON. Shared state labels allow a fair desktop and phone comparison.

```json
{
  "id": "reading-room",
  "name": "Reading room",
  "thesis": "The page opens on the lamp in use, with a readable line of print under its pool of light.",
  "display": "Newsreader",
  "body": "Inter",
  "axes": {
    "opening": "A full-width desk scene with the book and lamp to the right.",
    "type": "A small bookish title anchored to the left margin.",
    "imagery": "Paired photographs from the same seat and camera height.",
    "navigation": "Move between the reading setup, the lamp details and the reservation.",
    "interaction": "Switch the light on the same printed page.",
    "rhythm": "Room view, printed detail, object story, then a reading set."
  },
  "palette": [
    {"name":"Paper","hex":"#efe9da"},
    {"name":"Ink","hex":"#242a26"},
    {"name":"Amber","hex":"#be713c"}
  ],
  "views": [
    {"label":"Daylight","desktop":"room/day-wide.webp","mobile":"room/day-phone.webp"},
    {"label":"Amber","desktop":"room/amber-wide.webp","mobile":"room/amber-phone.webp"}
  ],
  "buildPrompt": "Write the complete project-specific build prompt here with the facts, states, scene, interaction, responsive layout and finish.",
  "artPrompt": "Specify the actual subject, proportions, materials, fixed camera, light, background, safe crop and visible variation.",
  "demoHtml": "room/interactive-demo.html"
}
```

Provide at least one working demo per direction. `demoHtml` is the path to a self-contained interactive HTML prototype. Embed its assets when making it. The board runs it inside a sandboxed frame. Alternatively, `demoUrl` is the HTTPS address of a client-approved public prototype. The rendered previews work offline in both cases.

Keep in-frame actions usable with in-memory state. For a workflow whose outcome is a downloaded file, persistent storage or a device permission, also test it at its standalone entry point. Share the local prototype alongside the board or attach its approved `demoUrl` so the client can try that part.

## Decisions

```sh
python3 scripts/studio.py start ./project --lang en --request "A reading light for shared rooms"
python3 scripts/studio.py brief ./project ./brief.json
python3 scripts/studio.py board ./project ./directions.json
python3 scripts/studio.py feedback ./project ./formroom-v1-changes.json
python3 scripts/studio.py board ./project ./revised-directions.json
python3 scripts/studio.py feedback ./project ./formroom-v2-approved.json
python3 scripts/studio.py handoff ./project
```

To record a human response given in chat, use `reply ./project --version 2 --decision approved --direction reading-room --quote "I approve the Reading room direction in version 2"`. Quote what the client actually said. For changes use `--decision changes` and their actual request. When they only pick a favourite, acknowledge the preference and ask whether they want to revise or approve. After a change request, update the actual previews and generate a new version before seeking approval. Reopen approved work with `board --reopen` or `brief --reopen` when the user requests another round. Each revision supersedes earlier approval.
