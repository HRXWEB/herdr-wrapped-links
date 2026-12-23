# Wrapped Links for Herdr

Cmd-click a recognized fragment of a local or remote file path split across two terminal lines. On Linux, use Ctrl-click. The file opens in Herdr's built-in editor or image preview.

![A path split after image- on the left opens palette.js on the right](preview.png)

A CLI can insert a newline and indentation inside a long path. Herdr sees two separate links. Wrapped Links reads the neighboring line, joins the fragments and checks that the result points to an existing file.

## Install

In Herdr Desktop, ask your agent to install [HRXWEB/herdr-wrapped-links](https://github.com/HRXWEB/herdr-wrapped-links) and place `wrapped-links` after `editor-links` in your personal layout.

For a manual install, review [the recipe](RECIPE.md) and the files under [mods/wrapped-links](mods/wrapped-links). Run these commands from a fresh directory with the default Herdr home.

```sh
git clone https://github.com/HRXWEB/herdr-wrapped-links.git
cd herdr-wrapped-links
dest="$HOME/.config/herdr-app/mods/wrapped-links"
mkdir "$dest" && cp mods/wrapped-links/* "$dest/" && herdr-app check "$dest"
```

Herdr may add the handler automatically. In your personal layout's root-level `link_handlers`, keep existing entries and put `wrapped-links` last. A minimal example looks like this.

```json
{
  "link_handlers": ["editor-links", "wrapped-links"]
}
```

In remote spaces, install the mod on the computer showing the Herdr window. Install Terminal Browser on the machine running the terminal if you want HTML previews. The file stays on that machine.

## Try it

From the repository root, print a path with an intentional line break.

```sh
printf '  ./mods/wrapped-\n  links/match.js\n'
```

Cmd-click or Ctrl-click either fragment to open `match.js`. To remove the mod, remove its entry from the layout and move its installed folder out of `mods/`.

## Scope and access

- Unix-style paths starting with `./`, `../` or `/` and ending in a file extension. The split may occur inside a directory name. Spaces inside paths and more than one hard break are unsupported.
- Herdr must recognize the clicked fragment as a file link. If a line ends in a directory slash and only a filename appears below, click the directory. Herdr skips bare filenames. If the same fragment appears several times, the first matching regular file wins.
- Reads terminal rows near the viewport and invokes `test -f` on the terminal’s machine with separate arguments. For HTML files, an active `html-browser-links` layout entry enables a shell lookup on that same machine for `terminal-browser`. When available, it opens the page in a new split. Pages can run scripts and load network resources. Other files and HTML without a browser open in the editor.

## Development

Tested on Herdr Desktop 0.1.21 for macOS. Use Node.js 22.18+ for the tests.

```sh
node --test link.test.mjs mods/wrapped-links/match.test.mjs
herdr-app check mods/wrapped-links
```
