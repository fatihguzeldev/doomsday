# contributing

found a mistake? open the folder for that language in [locales](locales) and edit the matching file in `stories/`.

if you’re correcting a detail, link your source in the pull request.

## translation

```sh
npm ci
npm run translate -- fr iron-man
```

swap `fr` for your language code. the command creates two files under `locales/fr/` and leaves existing files alone.

translate `ui.json` and `stories/iron-man.json`. the other stories stay in english until someone translates them.

keep the paragraph breaks and links. in `[[iron-man|the first suit]]`, translate only the words after `|`.

in `connections`, translate the question and answer together. if there’s a `topic`, keep it short enough for a tab. leave the story IDs as they are.

run `npm run format` and `npm run check` before opening a pull request.
