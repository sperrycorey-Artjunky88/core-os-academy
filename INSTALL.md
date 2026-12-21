# Installing the Core-OS Tutor widgets on your iPhone (no Mac needed)

Each widget is a folder with `widget.js` and `widget.json`:

- `coreos-quickstart/`
- `coreos-lane-map/`
- `coreos-prompt-coach/`
- `coreos-pattern-lab/`

`sample.json` in each folder is only test data for the checker. You don't need it on the phone.

## Steps the local notes document

These come from the README files of the earlier Claude widget drops on this computer and the widget spec.

1. Open the **Claude** app on your iPhone.
2. Attach or paste one widget folder's `widget.js` and `widget.json` into a chat in the Claude app, and ask Claude to create the widget exactly as written.
3. On your Home Screen, tap and hold, then **Edit**, then **Add Widget**, then **Claude**, then **Widgets**. Pick a size and choose the widget.
4. Repeat for the other three widgets.

The widget spec adds that the awesome-widgets skill can add widgets in the Claude app straight from the two files. It also says to install `widget.json` with every field except `about`, which is catalog-only. The `about` block is kept here because the checker reads it.

## What is uncertain

- Whether attaching the files or pasting their text works better in the Claude app on your phone. The notes mention both.
- Whether the Claude app keeps the `about` block if you leave it in. If Claude complains about the manifest, try again with `about` removed.
- How to add the Lock Screen versions on iOS 27. The notes only describe adding Home Screen widgets.
- How tinted and Liquid Glass look on the real phone. The tinted previews here are a simulation.
- Nothing here was installed on a phone, so none of these steps has been checked on your iPhone 16 Pro Max.

No Mac, Xcode, or computer is needed for these steps.
