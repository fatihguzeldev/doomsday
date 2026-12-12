# Contributing to The Road to Doomsday

To fix a line, open the story in [English](locales/en/stories) or [Turkish](locales/tr/stories). The last part of the URL is the filename. For example, [`iron-man.json`](locales/en/stories/iron-man.json) supplies `/events/iron-man/`.

## Translation

Use Node.js 22.13+ on the 22.x line or Node.js 24 and up. Run these commands from the repository root.

```sh
npm ci
npm run translate -- fr iron-man
```

Replace `fr` with your language code, such as `pt-br`. The command creates only missing files. Leave out `iron-man` to start with the interface alone.

- In `locales/fr/ui.json`, check the language name and translate the interface.
- In `locales/fr/stories/iron-man.json`, translate the paragraphs, notes and image descriptions. Keep the paragraph breaks so readers can switch languages mid-story.
- In `[[@pepper-potts|Pepper Potts]]` the part after `|` is the visible text. Keep the ID and the brackets. An `@` opens a picture and note. A link like `[[iron-man|the first suit]]` goes to an earlier story.

The build finds languages automatically. Untranslated stories stay in English. Keep the same links in each paragraph, in whatever order reads naturally. Use the names readers know, and save reveals for the story where they happen.

## Check your changes

```sh
npm run format
npm run check
npm run build
npm run preview
```

Open [the local site](http://127.0.0.1:4173/) and pick your language. Preview serves the last build, so rerun `npm run build` after edits. Preview requires Python 3. For navigation changes, `npm run test:browser` runs the desktop and mobile tests in Chrome.

## Pictures and code

- [Timeline order](content/timeline.json) is shared. [Event folders](content/events) hold the cover, stills, credits and source URLs. A still’s `after` is the number of paragraphs before the image. Record its actual width and height and update the matching alt text.
- [Guide](content/guide) has one WebP per note ID with its source in `credits.json`. Use a sharp original. Check the subject in the crop.
- [Content loading](src/content) validates the files. [Page templates](src/site) render HTML. [Browser code](src/client) handles interactions. [Styles](src/styles) are grouped by page area.
- The [build](scripts/build.ts) generates thumbnails, search indexes and pages. Only commit source files.

In a pull request, mention which pages you checked and link the source for any factual correction.
