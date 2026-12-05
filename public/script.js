// Sprites are drawn from string maps so every pixel is explicit.
const HEART = [
  "..XX.....XX..",
  ".XPPX...XPPX.",
  "XPWPPX.XPPPPX",
  "XPWPPPXPPPPPX",
  "XPPPPPPPPPPPX",
  "XPPPPPPPPPPPX",
  ".XPPPPPPPPPX.",
  "..XPPPPPPPX..",
  "...XPPPPPX...",
  "....XPPPX....",
  ".....XPX.....",
  "......X......",
];

const SAD_FACE = [
  "....XXXXX....",
  "..XXYYYYYXX..",
  ".XYYYYYYYYYX.",
  "XYYKYYYYYKYYX",
  "XYYKYYYYYKYYX",
  "XYYCYYYYYYYYX",
  "XYYCYYYYYYYYX",
  "XYYYYKKKYYYYX",
  "XYYYKYYYKYYYX",
  ".XYYYYYYYYYX.",
  "..XXYYYYYXX..",
  "....XXXXX....",
];

const CUPID = [
  "......XXXX......",
  ".....XYYYYX.....",
  "....XSSSSSSX....",
  "...XSSSSSSSSX...",
  "...XSKSSSSKSX...",
  "...XSSSSSSSSX...",
  "...XSRSSSSRSX...",
  "....XSSKKSSX....",
  ".WW..XSSSSX..WW.",
  "WWWW.XPPPPX.WWWW",
  ".WWWXPPPPPPXWWW.",
  "..WWXPPPPPPXWW..",
  ".....XPPPPX.....",
  ".....XSXXSX.....",
  ".....XSX.XSX....",
  "......X...X.....",
];

const PALETTE = {
  X: "#0d0518",
  P: "#ff2e4d",
  W: "#fff1f7",
  Y: "#ffd23f",
  S: "#ffc8a8",
  K: "#1a0b2e",
  R: "#ff5fa2",
  C: "#5ef2ff",
};

function drawSprite(ctx, sprite, palette = PALETTE, ox = 0, oy = 0) {
  sprite.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (!palette[ch]) return;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    });
  });
}

function paintCanvas(canvas, sprite) {
  canvas.width = sprite[0].length;
  canvas.height = sprite.length;
  drawSprite(canvas.getContext("2d"), sprite);
}

paintCanvas(document.getElementById("logo-heart"), HEART);
paintCanvas(document.getElementById("portrait"), CUPID);

// 8-bit sound effects via WebAudio square waves (no audio files needed).
let audio;
function beep(freq, duration = 0.08, type = "square") {
  audio ??= new AudioContext();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}

function jingle(notes, step = 0.09, type = "square") {
  notes.forEach((f, i) => setTimeout(() => beep(f, step * 1.5, type), i * step * 1000));
}

const SOUNDS = {
  start: () => jingle([392, 523, 659, 784]),
  right: () => jingle([659, 784, 1047]),
  wrong: () => jingle([311, 233, 175], 0.14, "sawtooth"),
  win: () => jingle([523, 659, 784, 1047, 784, 1047], 0.12),
  lose: () => jingle([392, 370, 349, 330], 0.25, "triangle"),
};

// Starfield with drifting pixel hearts, rendered at low resolution then upscaled.
const sky = document.getElementById("sky");
const skyCtx = sky.getContext("2d");
const SKY_SCALE = 4;
const FLOAT_PALETTE = { ...PALETTE, X: "#5b1a4a", P: "#a8306a", W: "#d45a8c" };
let stars = [];
let floaters = [];

function newFloater(anywhere = false) {
  return {
    x: Math.random() * sky.width,
    y: anywhere ? Math.random() * sky.height : sky.height + 12,
    speed: 0.1 + Math.random() * 0.25,
  };
}

function resizeSky() {
  sky.width = Math.ceil(innerWidth / SKY_SCALE);
  sky.height = Math.ceil(innerHeight / SKY_SCALE);
  stars = Array.from({ length: 70 }, () => ({
    x: Math.random() * sky.width,
    y: Math.random() * sky.height,
    phase: Math.random() * Math.PI * 2,
  }));
  floaters = Array.from({ length: 8 }, () => newFloater(true));
}

function renderSky(t) {
  skyCtx.clearRect(0, 0, sky.width, sky.height);
  stars.forEach((s) => {
    skyCtx.fillStyle = Math.sin(t / 400 + s.phase) > 0.2 ? "#fff1f7" : "#5ef2ff55";
    skyCtx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  });
  floaters.forEach((f, i) => {
    f.y -= f.speed;
    if (f.y < -12) floaters[i] = newFloater();
    drawSprite(skyCtx, HEART, FLOAT_PALETTE, Math.round(f.x), Math.round(f.y));
  });
  requestAnimationFrame(renderSky);
}

// Mobile browsers fire resize when the address bar hides on scroll; only rebuild on width changes.
let skyWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === skyWidth) return;
  skyWidth = innerWidth;
  resizeSky();
});
resizeSky();
requestAnimationFrame(renderSky);

// Pixel hearts that pop wherever you click.
const heartCanvas = document.createElement("canvas");
paintCanvas(heartCanvas, HEART);
const heartUrl = heartCanvas.toDataURL();

function throwHeart(x, y) {
  const img = document.createElement("img");
  img.src = heartUrl;
  img.className = "pixel-heart";
  img.style.left = `${x}px`;
  img.style.top = `${y}px`;
  document.body.appendChild(img);
  img.addEventListener("animationend", () => img.remove());
}

function heartBurst(count = 12) {
  for (let i = 0; i < count; i += 1) {
    setTimeout(() => throwHeart(Math.random() * innerWidth, innerHeight * (0.3 + Math.random() * 0.6)), i * 70);
  }
}

addEventListener("click", (e) => throwHeart(e.clientX, e.clientY));

// ---------------------------------------------------------------- Game

const WIN_THRESHOLD = 4;
const POINTS_PER_RIGHT = 1000;
const POINTS_PER_SECOND_LEFT = 50;
const TYPE_SPEED_MS = 25;
const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"];

const WRONG_LINES = [
  "Ouch! That answer took 999 damage.",
  "Error 404: correct answer not found.",
  "Even Nickelback is disappointed.",
  "Cupid just dropped his bow in shock.",
  "Izzy is judging you right now.",
  "Critical miss! Roll again next time.",
  "Vieta would never.",
  "Wrong... but you're still cute.",
];
const TIMEOUT_LINES = [
  "Too slow! Were you on a run in Russia?",
  "Time's up! The sunflower is wilting...",
  "Zzz... Cupid fell asleep waiting.",
];
const RIGHT_LINES = ["Nice one!", "Big brain!", "Flawless!", "+1 heart for you!"];
const TRICK_VERDICT = "TRICK QUESTION!";

const $ = (id) => document.getElementById(id);
const screens = { title: $("title-screen"), game: $("game-screen"), end: $("end-screen") };

let versions = [];
let quiz;
let deck = [];
let current = 0;
let rightCount = 0;
let results = [];
let score = 0;
let timerId;
let typingId;
let deadline = 0;

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// The last question in the file is the finale, so shuffling leaves it in place.
function buildDeck() {
  const { questions, settings } = quiz;
  if (!settings.shuffle || questions.length < 2) return [...questions];
  return [...shuffled(questions.slice(0, -1)), questions.at(-1)];
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => { el.hidden = key !== name; });
  scrollTo(0, 0);
}

function typeText(el, text) {
  clearInterval(typingId);
  el.textContent = "";
  el.classList.toggle("cyrillic", /[Ѐ-ӿ]/.test(text));
  let i = 0;
  typingId = setInterval(() => {
    el.textContent += text[i];
    i += 1;
    if (i >= text.length) clearInterval(typingId);
  }, TYPE_SPEED_MS);
}

function startGame() {
  deck = buildDeck();
  current = 0;
  rightCount = 0;
  results = [];
  score = 0;
  $("q-total").textContent = deck.length;
  SOUNDS.start();
  showScreen("game");
  showQuestion();
}

function showQuestion() {
  const q = deck[current];
  $("q-num").textContent = current + 1;
  $("score").textContent = String(score).padStart(6, "0");
  $("q-tag").textContent = [q.category, q.difficulty].filter(Boolean).join(" · ").toUpperCase();
  typeText($("question-text"), q.text);
  $("feedback").hidden = true;

  const options = $("options");
  options.replaceChildren();
  const isOpen = q.options.length === 0;
  $("open-form").hidden = !isOpen;
  if (isOpen) {
    $("open-input").value = "";
    $("open-input").focus();
  }
  q.options.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    const key = document.createElement("span");
    key.className = "key";
    key.textContent = OPTION_KEYS[i] ?? "-";
    btn.append(key, text);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      answerChoice(i);
    });
    options.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  clearInterval(timerId);
  const seconds = quiz.settings.timerSeconds;
  $("timer-wrap").hidden = seconds === 0;
  if (seconds === 0) return;
  deadline = Date.now() + seconds * 1000;
  const bar = $("timer-bar");
  timerId = setInterval(() => {
    const left = Math.max(0, deadline - Date.now());
    const ratio = left / (seconds * 1000);
    bar.style.width = `${ratio * 100}%`;
    bar.classList.toggle("low", ratio < 0.3);
    if (left === 0) finishQuestion({ isRight: false, timedOut: true });
  }, 100);
}

function secondsLeft() {
  return quiz.settings.timerSeconds ? Math.ceil(Math.max(0, deadline - Date.now()) / 1000) : 0;
}

function answerChoice(index) {
  const q = deck[current];
  const isTrick = q.correctIndex === -1;
  finishQuestion({ isRight: isTrick || index === q.correctIndex, isTrick, chosen: index });
}

$("open-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = $("open-input").value;
  if (!typed.trim()) return;
  finishQuestion({ isRight: isOpenAnswerRight(deck[current], typed) });
});

function finishQuestion({ isRight, isTrick = false, timedOut = false, chosen = -1 }) {
  clearInterval(timerId);
  const q = deck[current];
  results.push(isRight);

  [...$("options").children].forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correctIndex) btn.classList.add("right");
    if (i === chosen && !isRight) btn.classList.add("wrong");
  });
  $("open-form").hidden = true;

  const verdict = $("verdict");
  verdict.className = `verdict ${isRight ? "right" : "wrong"}`;
  if (isRight) {
    rightCount += 1;
    score += POINTS_PER_RIGHT + secondsLeft() * POINTS_PER_SECOND_LEFT;
    verdict.textContent = isTrick ? TRICK_VERDICT : "CORRECT!";
    $("reaction").textContent = isTrick ? "" : pick(RIGHT_LINES);
    SOUNDS.right();
    heartBurst(8);
  } else {
    verdict.textContent = timedOut ? "TIME'S UP!" : "WRONG!";
    const reveal = q.options.length ? "" : ` (Answer: ${q.answers[0]})`;
    $("reaction").textContent = pick(timedOut ? TIMEOUT_LINES : WRONG_LINES) + reveal;
    SOUNDS.wrong();
    screens.game.classList.remove("shake");
    void screens.game.offsetWidth; // restart the shake animation
    screens.game.classList.add("shake");
  }

  $("score").textContent = String(score).padStart(6, "0");
  $("comment").textContent = q.comment;
  $("next-btn").textContent = current === deck.length - 1 ? "FINISH ▶" : "NEXT ▶";
  $("feedback").hidden = false;
  // On phones the feedback lands below the fold; bring it (and NEXT) into view.
  $("feedback").scrollIntoView({ behavior: "smooth", block: "nearest" });
  $("next-btn").focus({ preventScroll: true });
}

$("next-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  current += 1;
  if (current < deck.length) showQuestion();
  else showEnd();
});

async function showEnd() {
  const hasWon = rightCount >= WIN_THRESHOLD;
  $("share-btn").textContent = canShareFiles() ? "SHARE ♥" : "SAVE IMAGE ♥";
  await drawResultCard($("result-card"), { rightCount, total: deck.length, results, hasWon, version: quiz.id });
  showScreen("end");
  if (hasWon) {
    SOUNDS.win();
    heartBurst(30);
  } else {
    SOUNDS.lose();
  }
}

$("share-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  shareResultCard($("result-card"));
});

$("again-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  startGame();
});

$("start-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  startGame();
});

// Keyboard: A-D (or 1-4) to answer, Enter for next.
addEventListener("keydown", (e) => {
  if (screens.game.hidden || e.target.tagName === "INPUT") return;
  const byLetter = OPTION_KEYS.indexOf(e.key.toUpperCase());
  const index = byLetter !== -1 ? byLetter : Number(e.key) - 1;
  const btn = $("options").children[index];
  if (btn && !btn.disabled) btn.click();
});

function selectVersion(id) {
  quiz = versions.find((v) => v.id === id);
  [...$("version-list").children].forEach((btn) => {
    btn.setAttribute("aria-checked", String(btn.dataset.id === id));
  });
}

function renderVersionPicker() {
  const list = $("version-list");
  list.replaceChildren();
  versions.forEach((v) => {
    const btn = document.createElement("button");
    btn.className = "version-btn";
    btn.setAttribute("role", "radio");
    btn.dataset.id = v.id;
    btn.append(v.id.toUpperCase());
    const detail = document.createElement("small");
    detail.textContent = v.settings.name || `${v.questions.length} QUESTIONS`;
    btn.appendChild(detail);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      beep(880);
      selectVersion(v.id);
    });
    list.appendChild(btn);
  });
  // With a single version there is nothing to choose.
  $("versions").hidden = versions.length < 2;
}

function loadQuiz() {
  const startBtn = $("start-btn");
  try {
    if (typeof QUIZ_VERSIONS === "undefined") throw new Error("questions.js is missing: run python3 build.py");
    versions = QUIZ_VERSIONS.map(({ id, data }) => {
      const parsed = parseQuiz(decodeQuizData(data));
      if (!parsed.questions.length) throw new Error(`questions/${id}.md has no valid questions`);
      return { id, ...parsed };
    });
    renderVersionPicker();
    selectVersion(versions.at(-1).id); // newest version by default
    startBtn.disabled = false;
    startBtn.textContent = "▶ PRESS START";
  } catch (err) {
    startBtn.textContent = "CAN'T LOAD";
    $("load-error").hidden = false;
    $("load-error").textContent = err.message;
    console.error(err);
  }
}

loadQuiz();
