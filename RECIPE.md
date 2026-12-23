# Wrapped Links

Click a recognized fragment of a broken file link in a local or remote Herdr terminal to open the file in the same tab. The example shows a directory name split between two rows and the resulting JavaScript file in the editor.

![Wrapped Links](preview.png)

## What you see

The terminal on the left retains its existing font, colors and indentation. The example uses green path text. On the right, Herdr's standard file editor shows the filename above the content. Images use its normal preview. The mod adds no permanent controls or visual styles.

## How it behaves

Cmd-click on macOS or Ctrl-click on Linux. An explicit path beginning at the end of a row looks forward to the next row. A trailing fragment ending in a file extension looks back one row. Accept only adjacent fragments touching the line boundary, ignoring padding and indentation.

Open the first existing regular file in the tab's editor. Focus that editor if it exists, otherwise split to the right of the clicked pane. On a miss, let Herdr continue. Hover, keyboard shortcuts and working, blocked, done and idle indicators stay unchanged.

## Built from

- Create a standalone `mods/wrapped-links/` folder. In `mod.json` set `place` to `none` and declare a `file` link handler with pattern `.`. Put it after existing handlers in the user's personal layout. No layout, view, props, keys or artwork are needed in this package.
- In `link.js`, export asynchronous `handleLink({link, source})`. Return `pass` for resolved links except directory prefixes ending in a slash, non-files and missing tabs or panes. Use `panes()` to get the source pane's scroll range and `terminalRows()` to read it plus a row on either side in batches of up to 128. Read the attached screen if scroll data is absent.
- In `match.js`, merge rows marked `wrapped` before checking hard breaks. Match a head starting with `./`, `../` or a single slash after a delimiter or at the start. Match an indented or unindented continuation ending in a dot and alphanumeric extension before punctuation, whitespace or end of line. Reject a second explicit root. Require the clicked side to equal `link.raw`. Concatenate without a separator and resolve relative paths against `source.cwd`.
- Use `on = source.machine ?? null` for both commands and the editor. Call `exec("test", ["-f", path], {on, timeout: 3000})`. For a verified HTML file with `html-browser-links` enabled in `layout().link_handlers`, locate Terminal Browser with `sh -c "command -v terminal-browser"` (use `sh -lc` remotely) and split right from the clicked pane with its absolute executable, `open`, `--no-merge` and the file as separate arguments. Otherwise use `setShared("file-editor.open", {tab, path, on, at: Date.now(), select: null})`, then `run` either `pane.focus` or `pane.split` with the shipped `file-editor`. Return `handled`. Never interpolate terminal text into a shell command.

## Watch out

Herdr supplies no mouse coordinates to this handler. Repeated fragments can match another visible row. Only one hard break is supported, and both fragments need recognizable boundaries. A directory split before a slash may look like a second absolute path. Bare filenames can be skipped by Herdr. The file check relies on a Unix-style test executable. Click the directory when the next line is a bare filename. Opened HTML pages can run scripts and access the network.

## Done when

- Run `herdr-app check mods/wrapped-links` and the Node tests in `match.test.mjs` and `link.test.mjs`.
- In the repository root, run `printf '  ./mods/wrapped-\n  links/match.js\n'`. Clicking either fragment opens the same file. Repeating the click reuses the editor.
- Existing full links retain their normal handling. A missing file, a blank intervening row or two separately rooted paths open no new editor through this mod.
