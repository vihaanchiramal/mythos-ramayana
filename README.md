# MYTHOS: The Ramayana Edition

A set-collection card game about the Ramayana, with a website where you can play it and read the story behind every card. Made by Vihaan.

- Play with 2 to 6 people on one device, or against the computer
- "Teach me" lesson for a first game
- 66 characters and vahanas, 18 powers and 4 relics, each with a fuller story
- Family tree, map of Rama's journey, comparison of different tellings, and a quiz
- English and Hindi on every page
- Can be installed from the browser and played without internet
- Android app in `android` (see `android/README.md`)

## Put it online

1. In Netlify, choose **Add new project**, then **Import an existing project**, and pick this repository.
2. Leave the settings as they are. `netlify.toml` already points to the `dist` folder.
3. For the feedback form, open **Forms** in Netlify, turn on form detection, and deploy again.

Every change pushed to this repository then updates the website.

## Change something

Edit the source files, not the `dist` folder, because `dist` is written again on each build.

| To change | Edit |
| --- | --- |
| Card stories, English and Hindi | `stories` (same order and headings in both) |
| Card names, titles and powers, English | `content.py` |
| Card names, titles and powers, Hindi | `hi1.py`, `hi2.py` |
| Game messages, Hindi | `hi_js.txt` |
| Page text, including "Making of" | `build.py` |
| Tellings and map stops | `extra.py` |
| Family tree | `trees.py` |
| Game rules | `static/js/engine.js` |
| Colours and layout | `static/style.css` |
| Music and sounds | `static/sound` |
| Main web address, for link previews | `site_address.txt` |
| Pictures | `raw/web` (`name.webp` 900x600, `name-s.webp` 420x280) |

Then build:

```
pip install pillow numpy
python3 build.py
```

## Test

```
node tests/simulate.js        # thousands of automatic games
pip install playwright && playwright install chromium
python3 tests/test_site.py    # lesson, Hindi games, links, form, layout
python3 tests/test_play.py    # saving, leaving and continuing a game
python3 tests/test_app.py     # app install check and offline pages
```

## Credits

- Inspired by common card games.
- Some help was taken from AI while making this project.
- Fonts: Abril Fatface, Mukta and Rozha One, under the SIL Open Font License (see `fonts_src`).
- Map outline: Natural Earth, public domain.
