---
name: formroom
description: Ракурс (Rakurs). Art-direct landing pages and working web products, from a short interview and interactive moodboard to an approved responsive build. Use also to curate or review a gallery of these designs.
---

# Ракурс

Work in the client's language and existing stack. For a new design, identify whether the visitor is discovering an offer or using a product. A cinema catalogue, CRM and checkout each have their own working surface. For an editorial review of an existing collection, go directly to [gallery-review.md](references/gallery-review.md).

## Establish the brief

Run `python3 scripts/studio.py start work --request "the client's actual request" --lang ru` (or `en`) from this skill's directory using Python 3.9+. Keep the project folder for future sessions. There are three directions by default. If the client explicitly asks for one design per product or a pair of alternatives, use `--directions 1` or `--directions 2`. For a series, use each product's own brief and folder and carry over the approved style preferences.

Ask one short interview using the six returned questions, including style and references. Accept images, links or a description. Reflect the answers already in the conversation. Give the client an opportunity to respond. If they ask to proceed on assumptions, or the asynchronous host has to continue without a reply, record the open questions and label the working assumptions. Silence allows exploration. Final delivery requires their explicit decision.

State the audience, the main action, what changes after it, product facts, reference traits, preferences, required copy and assumptions. Show the short brief and record it with `python3 scripts/studio.py brief work brief.json`. For a product, record its starting state, observable result and, where relevant, what remains on return. See [board-format.md](references/board-format.md).

## Build the working directions

Use [direction-method.md](references/direction-method.md) for comparable concepts, prompts and original art. The [landing library](references/pattern-library.json) documents the original 60 briefs and their 180 directions. The [product library](references/product-library.json) contains the actual prompts and two live views of each published workspace. Look up precedents by the visitor's task. Borrow a specific decision, such as retaining the chosen seat all the way to the ticket. If accessible and useful, Mobbin can supply references for a particular flow.

For an application open [product-work.md](references/product-work.md). In each concept keep the brief, facts, primary outcome and comparable states fixed. Vary the opening composition, interaction model, imagery, typography, navigation and rhythm. In a comparison, every pair differs on at least four axes, including opening and interaction. In a single-direction commission, spend that effort on the depth of the chosen workflow.

Write a build prompt and a visual prompt for every direction. For photographs specify subject, light, crop and the purpose of each frame. For an interface built from data, specify the native chart, labels, controls and the response to an action. Build the primary interaction, capture the actual desktop and phone screens in two states, and use original or client-cleared material.

## Review and approval

Generate `python3 scripts/studio.py board work directions.json`. Share the versioned HTML or a clickable link. The client can switch devices and states, run the prototype, select a direction, comment and export a decision. Even a single requested direction gets a reviewable board. To change the count when the client requests a revision, use `board --directions` with the new count.

Import a response with `python3 scripts/studio.py feedback work response.json`. For approval or changes given in chat, record the client's exact words with `reply` as described in the format guide. A favourite or compliment is still a preference. Incorporate comments into the actual prototype, recapture the changed screens and show the new board. Ask for explicit approval of the current version.

## Deliver

After sign-off run `python3 scripts/studio.py handoff work`. Build from the approved brief, visual rules, prompt and feedback. A landing page needs a specific offer, evidence and a complete visitor action. A working product needs the entry state, selection or editor, and an inspectable result using the same data. Mark demo orders and reservations where a visitor would otherwise expect a real transaction. Check the shipped work with [delivery-review.md](references/delivery-review.md). For gallery placement, also inspect its real tile alongside neighbouring work on both devices.
