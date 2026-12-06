---
name: formroom
description: Ракурс (Rakurs). Art-direct a website or landing page with a short client interview, three genuinely distinct working concepts, a visual feedback board, explicit sign-off and a responsive final build. Use for a new design or a substantial visual redesign.
---

# Ракурс

Work in the client's language. Use the current product, audience, assets and constraints. The included examples are material for decisions, never a theme to reskin. Run `scripts/studio.py` with Python 3.9+ from this skill's directory. Keep the project folder with the work so another session can resume it.

## Interview and brief

1. Run `python3 scripts/studio.py start work --request "the client's actual request" --lang ru` (or `en`). Ask the client a single short interview using the six questions it returns. Ask about the visual style and invite links or images. Offer a description in ordinary words if they have no references. Reflect answers already given and invite corrections instead of making the client repeat them.
2. Give the person a real opportunity to answer. If they want to proceed without answers, or the host must continue asynchronously and there is no response, keep the questions visible, label your working assumptions and build exploratory concepts from the request and relevant product evidence. Silence can advance exploration. Only an explicit decision can advance the final build.
3. Write a brief in the client's language. State who visits, the single action, what actually changes after that action, known product facts, supplied references and what each contributes, visual preferences, and unresolved assumptions. Record any “avoid” and required copy. Show the concise brief to the client. Save with `python3 scripts/studio.py brief work brief.json`. The brief file keys and board format are in [board-format.md](references/board-format.md).

## Direct three concepts

Read [direction-method.md](references/direction-method.md). Look up two relevant precedents in [pattern-library.json](references/pattern-library.json) using the product or interaction, then a third from a different field. A glasses shop can borrow the comparison behaviour of a light instrument without borrowing its appearance.

Keep the product, facts, primary task and preview states constant. Develop three visually testable proposals. Change the opening composition, the way the user acts, the image treatment, type system, reading rhythm or navigation. Each pair must differ on at least four axes, including opening and interaction. Describe differences with observable decisions. Test by swapping colours to see whether the concepts remain recognisable.

For each route write a complete build prompt and an art prompt grounded in material, light, camera, framing and crop. Build a small working slice, including the actual product action and two states. Capture genuine desktop and mobile screenshots in both states. Use original or client-cleared imagery and relevant real assets. Keep a product's shape and camera stable where two states are compared. Board renders and prompts must describe the same work.

## Show the board and iterate

Run `python3 scripts/studio.py board work directions.json`. Open the resulting versioned HTML and give the client a clickable link or the file. It contains their request, brief, three visual directions, switchable previews, palette and type. A person can pick a direction, comment separately on its images, type, layout or behaviour, and export a response file. Present this as an actual review surface, even when the client originally asked only for a final page.

Ask whether to revise or approve. Import their exported response using `python3 scripts/studio.py feedback work response.json`. If they respond in chat, preserve their exact decision with `reply` (see the format guide). A preference, a compliment and a request for changes each keep the project in review. For revisions, implement the feedback in the actual concepts, recapture changed renders and generate the next version. Show what changed. Ask for final approval of that version. A previous version's decision cannot approve a replacement.

## Deliver the selected design

After explicit sign-off run `python3 scripts/studio.py handoff work`. Read the approved direction, brief, prompt, visual rules and feedback in its handoff. Build the complete site in the user's existing stack or an appropriate local stack. Use the hero to introduce a specific product, a story to explain a real design or business decision, and proof that a visitor can inspect. Extend the interaction all the way to its result. A purchase gets an order review and confirmation, a configuration exports the actual choices, a booking gets a date and duration. Mark fictional offers as demos where a visitor would otherwise expect a real transaction.

Use [delivery-review.md](references/delivery-review.md). Open the project through its normal entry point, inspect desktop, tablet and phone renders, and perform the primary task with keyboard and touch. Fix any failure and retest. Deliver the runnable site, design handoff and concise UX findings with observed results.
