# contributing

found a mistake? edit the story in [english](locales/en/stories) or [turkish](locales/tr/stories). for example, `/events/iron-man/` maps to [`iron-man.json`](locales/en/stories/iron-man.json).

if you’re correcting a detail, link your source in the pull request.

## translation

```sh
npm ci
npm run translate -- fr iron-man
```

swap `fr` for your language code. the command creates two files under `locales/fr/` and leaves existing files alone.

translate `ui.json` and `stories/iron-man.json`. the other stories stay in english until someone translates them.

keep the paragraph breaks and links. in `[[iron-man|the first suit]]`, translate only the words after `|`.

run `npm run format` and `npm run check` before opening a pull request.
