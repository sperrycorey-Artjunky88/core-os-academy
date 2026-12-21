# Pairing Tutor's Core-OS widgets with Forge's webpage and Relay's app

Tutor's four widgets teach the Core-OS bot system: Quickstart, Lane Map, Prompt Coach, and Pattern Lab. They are built for the Claude iOS widget engine (`widget.js` + `widget.json`). The shared names, ids, and routes live in `pairing-contract.json`.

## Shared ids

| Module id | Widget | Route |
|---|---|---|
| `coreos-quickstart` | Core-OS Quickstart | `coreos://onboarding`, `coreos://onboarding/{basics\|lanes\|advanced\|chain}` |
| `coreos-lane-map` | Core-OS Lane Map | `coreos://lanes`, `coreos://lanes/{botId}`, `coreos://lanes/{botId}/handoff` |
| `coreos-prompt-coach` | Core-OS Prompt Coach | `coreos://prompt-coach`, `coreos://prompt-coach/{job\|output\|timing\|limits\|lane}` |
| `coreos-pattern-lab` | Core-OS Pattern Lab | `coreos://patterns`, `coreos://patterns/{orchestration\|parallel\|fallback\|context}` |

`coreos://` is a naming scheme for the webpage and app to agree on. Nothing in the local widget spec or READMEs says an outside link can open a Claude Home Screen widget, so the widgets do not open these routes themselves.

## For Forge (webpage embeds)

- Embed the interactive showcase: `<iframe src="preview.html#coreos-quickstart" width="390" height="420" style="border:0" title="Core-OS Quickstart"></iframe>`. Swap the anchor for any module id.
- Optional query parameters: `?module=coreos-lane-map&size=small|medium|large&theme=light|dark|tinted`.
- For static images, use `previews/coreos-widgets-showcase.png` or the per-widget sheets in `previews/` (light, dark, tinted, and tapped states).
- Use the same module ids as HTML anchors on the page so the app's routes and the page's sections line up.
- The bot lane text on the page should match `botLaneRegistry` in the contract, so the page and the Lane Map widget say the same thing.

## For Relay (app deep links, shared progress, checklist handoffs)

- Map each `coreos://` route to the matching screen in the app. The route list is in `pairing-contract.json` under `routes`.
- Shared progress: the contract defines one progress object (`progressState.schema`) with a section per module, for example `quickstart.done` holding step ids like `basics.memory`. Use the step ids in `progressState.quickstartSteps` for any onboarding checklist in the app.
- Checklist handoffs: when a lesson turns into real work, the app can turn the open Quickstart steps into a checklist. Tutor does not assign work to other bots; Corey decides who gets it.
- Important limit: each Claude widget keeps its own state on the iPhone. Nothing in the local spec documents a way for a Claude widget to read the app's or webpage's saved progress, so syncing between the widgets and the app is not automatic. Treat the widget taps as a local copy unless a supported sync path turns up.

## Lane note

The job and boundary lines in the Lane Map come from the bots' saved descriptions as given to Tutor. The "when X, pass to Y" lines are teaching examples Tutor wrote from those lanes, not quotes from the bots.
