# ♥ LADY QUEST: a 32-bit love trivia game

A retro, pixel-art trivia game made as a gift. Pick a quest version, answer the questions before the
timer runs out, and finish with a shareable result card.

<p align="center">
  <img src="docs/screenshots/title.png" width="200" alt="Title screen with version picker" />
  <img src="docs/screenshots/question.png" width="200" alt="A question with four options" />
  <img src="docs/screenshots/feedback.png" width="200" alt="Correct answer feedback" />
  <img src="docs/screenshots/result-card.png" width="250" alt="Shareable result card" />
</p>

## Features

- **32-bit look:** pixel fonts, hand-drawn sprites, CRT scanlines, a starfield with floating hearts, 8-bit sound effects (WebAudio, no audio files).
- **Quest versions:** every `questions/vN.md` file becomes a selectable version (V1, V2, ...) on the title screen.
- **Questions in Markdown:** multiple choice, open answers, trick questions (no correct answer), categories, difficulty and a host comment per question.
- **Gameplay:** typewriter host dialog, a timer per question, a score with a speed bonus, random funny lines on wrong answers, keyboard shortcuts (A–D or 1–4).
- **Result card:** a 1080×1350 image with the score, a rank, one heart per question and a final message. **SHARE** opens the phone's share sheet, or downloads the PNG.
- **Mobile first:** tested on phone-sized screens; supports Cyrillic text.
- **No framework, no dependencies:** plain HTML, CSS and JavaScript.

## Writing questions

Each version lives in `questions/`, e.g. `questions/v2.md`:

```markdown
## Settings

- Name: First date
- Timer per question (seconds, 0 = no timer): 15
- Shuffle questions (yes / no): yes

## Q1
Question: The first computer "bug" in 1947 was a real one. What was it?
Category: Computer Science
Difficulty: easy
- A moth *
- A cockroach
- A spider
- A beetle
Comment: Grace Hopper's team taped it into the logbook!

## Q2
Question: What is the number 1010 in binary, written in decimal?
Answer: 10 | ten
```

- Put `*` after the correct option. No `*` at all makes it a trick question: any answer counts as right.
- Leave out the options and use `Answer:` for an open question; `|` separates accepted answers.
- Shuffle keeps the last question in place as the finale.
- To add a version, copy the latest file to `v3.md` and edit it.

Getting **4 or more** right shows the winning message; fewer shows a (joking) sad one.

## Run locally

Requires Python 3.

```bash
python3 serve.py          # http://localhost:8080
```

The dev server disables caching and rebuilds the questions on every refresh, so edits to
`questions/*.md` show up immediately.

## Deploy

`build.py` bundles `questions/*.md` into `public/questions.js`; `public/` is the whole site.

- **Netlify from GitHub:** connect the repo; `netlify.toml` already runs `python3 build.py` and publishes `public/`.
- **Netlify Drop:** run `python3 build.py`, then drag the `public/` folder to <https://app.netlify.com/drop>.

> The questions are base64-encoded in `public/questions.js` so they aren't readable at a glance,
> but that's not encryption: anyone with the site can decode them.

## Project structure

```
questions/          one Markdown file per quest version (v1.md, v2.md, ...)
public/
  index.html        title, game and end screens
  style.css         32-bit theme, mobile layout
  script.js         sprites, sounds, starfield, game flow, version picker
  quiz.js           Markdown question parser (no DOM, testable in Node)
  card.js           result card drawing and sharing
build.py            bundles questions into public/questions.js
serve.py            local no-cache dev server
netlify.toml        Netlify build settings
docs/screenshots/   images for this README
```

---

Made with ♥ by SMOliveira Studio.
