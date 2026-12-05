// Draws the shareable result card on a canvas, so the same pixels are shown on screen and exported as PNG.
const CARD_W = 1080;
const CARD_H = 1350; // 4:5, the portrait size Instagram and WhatsApp show uncropped
const CARD_FILENAME = "lady-quest-result.png";
const CARD_COLORS = {
  ink: "#0d0518",
  pink: "#ff5fa2",
  red: "#ff2e4d",
  gold: "#ffd23f",
  cyan: "#5ef2ff",
  white: "#fff1f7",
};
const MISSED_PALETTE = { ...PALETTE, P: "#4a3a55", W: "#6b5a7a" };
const HEARTS_PER_ROW = 6;

function rankFor({ rightCount, total, hasWon }) {
  if (rightCount === total) return "SOULMATE · LEVEL MAX";
  if (rightCount / total >= 0.75) return "TRUE LOVE";
  if (hasWon) return "CERTIFIED CUTIE";
  return "NEEDS MORE DATES";
}

function cardText(ctx, text, y, { size, color, font = "Press Start 2P", shadow = CARD_COLORS.ink, offset = size / 6 }) {
  ctx.font = `${size}px "${font}"`;
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(text, CARD_W / 2 + offset, y + offset);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, CARD_W / 2, y);
}

function wrapLines(ctx, text, maxWidth) {
  return text.split(" ").reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);
}

// Returns the y just below the last line.
function cardParagraph(ctx, text, y, style, lineHeight) {
  ctx.font = `${style.size}px "${style.font ?? "Press Start 2P"}"`;
  const lines = wrapLines(ctx, text, CARD_W - 240);
  lines.forEach((line, i) => cardText(ctx, line, y + i * lineHeight, style));
  return y + lines.length * lineHeight;
}

function drawCardBackground(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, "#1a0b2e");
  bg.addColorStop(0.6, "#2d1350");
  bg.addColorStop(1, "#4a1458");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  for (let i = 0; i < 110; i += 1) {
    const size = Math.random() > 0.85 ? 8 : 4;
    ctx.fillStyle = Math.random() > 0.5 ? CARD_COLORS.white : "#5ef2ff88";
    ctx.fillRect(Math.floor((Math.random() * CARD_W) / 4) * 4, Math.floor((Math.random() * CARD_H) / 4) * 4, size, size);
  }

  ctx.fillStyle = "rgba(13, 5, 24, 0.55)";
  ctx.fillRect(56, 56, CARD_W - 112, CARD_H - 112);
  ctx.lineWidth = 12;
  ctx.strokeStyle = CARD_COLORS.pink;
  ctx.strokeRect(66, 66, CARD_W - 112, CARD_H - 112);
  ctx.strokeStyle = CARD_COLORS.white;
  ctx.strokeRect(50, 50, CARD_W - 112, CARD_H - 112);
}

function drawScaledSprite(ctx, sprite, palette, x, y, scale) {
  sprite.forEach((row, sy) => {
    [...row].forEach((ch, sx) => {
      if (!palette[ch]) return;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x + sx * scale, y + sy * scale, scale, scale);
    });
  });
}

// One small heart per question: red = right, grey = missed. Returns the y below the grid.
function drawAnswerHearts(ctx, results, y) {
  const scale = 4;
  const w = HEART[0].length * scale;
  const h = HEART.length * scale;
  const gap = 18;
  for (let row = 0; row * HEARTS_PER_ROW < results.length; row += 1) {
    const rowItems = results.slice(row * HEARTS_PER_ROW, (row + 1) * HEARTS_PER_ROW);
    const rowWidth = rowItems.length * w + (rowItems.length - 1) * gap;
    rowItems.forEach((isRight, i) => {
      const x = (CARD_W - rowWidth) / 2 + i * (w + gap);
      drawScaledSprite(ctx, HEART, isRight ? PALETTE : MISSED_PALETTE, x, y + row * (h + gap), scale);
    });
  }
  return y + Math.ceil(results.length / HEARTS_PER_ROW) * (h + gap);
}

async function drawResultCard(canvas, result) {
  await Promise.all([document.fonts.load('48px "Press Start 2P"'), document.fonts.load('48px "VT323"')]);
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  drawCardBackground(ctx);

  cardText(ctx, "LADY", 120, { size: 76, color: CARD_COLORS.pink, shadow: CARD_COLORS.red, offset: 8 });
  cardText(ctx, "QUEST", 212, { size: 76, color: CARD_COLORS.gold, shadow: "#c77d00", offset: 8 });
  cardText(ctx, "RESULT CARD", 330, { size: 22, color: CARD_COLORS.cyan, shadow: null });

  const sprite = result.hasWon ? HEART : SAD_FACE;
  const spriteScale = 16;
  drawScaledSprite(ctx, sprite, PALETTE, (CARD_W - sprite[0].length * spriteScale) / 2, 392, spriteScale);

  cardText(ctx, `${result.rightCount}/${result.total}`, 610, { size: 88, color: CARD_COLORS.gold, offset: 8 });
  let y = cardParagraph(ctx, rankFor(result), 728, { size: 34, color: CARD_COLORS.pink }, 50);

  y = drawAnswerHearts(ctx, result.results, y + 30);

  const message = result.hasWon ? "I LIKE YOU ONE BILLION TIMES" : "Oh... I'm not good enough for you";
  const sub = result.hasWon ? "(that's 1 × 10⁹, by the way)" : "(just kidding! try again)";
  y = cardParagraph(ctx, message, y + 24, { size: 30, color: CARD_COLORS.white }, 48);
  cardText(ctx, sub, y + 10, { size: 44, color: CARD_COLORS.cyan, font: "VT323", shadow: null });

  const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  cardText(ctx, `${result.version.toUpperCase()} · ${date} · SMOLIVEIRA STUDIO`, CARD_H - 140, { size: 18, color: "#c9a8d8", shadow: null });
}

function canShareFiles() {
  const probe = new File([""], CARD_FILENAME, { type: "image/png" });
  return Boolean(navigator.canShare?.({ files: [probe] }));
}

// Phones get the native share sheet (WhatsApp, Instagram...); everything else downloads the PNG.
async function shareResultCard(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], CARD_FILENAME, { type: "image/png" });
  if (canShareFiles()) {
    try {
      await navigator.share({ files: [file], title: "LADY QUEST", text: "My LADY QUEST result ♥" });
      return;
    } catch (err) {
      if (err.name === "AbortError") return; // the user closed the share sheet
      console.error("Sharing failed, downloading the image instead", err);
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = CARD_FILENAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
