// Turns questions.md into game data. Kept DOM-free so it can be tested outside the browser.
const TEMPLATE_MARKER = "<!-- TEMPLATE";
const CORRECT_MARK = "*";

// questions.js holds each questions/v*.md as base64 (see build.py); decode it back to UTF-8 text.
function decodeQuizData(base64) {
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function parseQuiz(markdown) {
  const body = markdown.split(TEMPLATE_MARKER)[0].replace(/<!--[\s\S]*?-->/g, "");
  const [head, ...blocks] = body.split(/^## Q\d+.*$/m);
  return {
    settings: parseSettings(head),
    questions: blocks.map(parseQuestion).filter(Boolean),
  };
}

function parseSettings(text) {
  const timer = text.match(/Timer[^:]*:\s*(\d+)/i);
  const shuffle = text.match(/Shuffle[^:]*:\s*(yes|no)/i);
  const name = text.match(/^-\s*Name:[ \t]*(.*)$/im);
  return {
    name: name ? name[1].trim() : "",
    timerSeconds: timer ? Number(timer[1]) : 0,
    shuffle: shuffle ? shuffle[1].toLowerCase() === "yes" : false,
  };
}

function parseQuestion(block) {
  const field = (name) => block.match(new RegExp(`^${name}:[ \\t]*(.*)$`, "mi"))?.[1].trim() ?? "";
  const text = field("Question");
  if (!text) return null;

  // (?!-) keeps "---" dividers from being read as an option.
  const rawOptions = [...block.matchAll(/^-(?!-)[ \t]*(\S.*)$/gm)].map((m) => m[1].trim());
  const answers = field("Answer").split("|").map((a) => a.trim()).filter(Boolean);
  if (!rawOptions.length && !answers.length) {
    console.warn(`Skipping question with no options and no Answer: "${text}"`);
    return null;
  }

  return {
    text,
    category: field("Category"),
    difficulty: field("Difficulty").toLowerCase(),
    comment: field("Comment"),
    options: rawOptions.map((o) => (o.endsWith(CORRECT_MARK) ? o.slice(0, -1).trim() : o)),
    correctIndex: rawOptions.findIndex((o) => o.endsWith(CORRECT_MARK)),
    answers,
  };
}

function normalizeAnswer(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function isOpenAnswerRight(question, typed) {
  return question.answers.some((a) => normalizeAnswer(a) === normalizeAnswer(typed));
}
