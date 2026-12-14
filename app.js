// SHA-256 of the correct answer. The gift details are AES-GCM encrypted with a
// key derived from the answer, so nothing is readable via view-source.
const ANSWER_HASH = "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce";
const VAULT = {
  salt: "rsuLvYBL4SBv1avfdPvxuQ==",
  iv: "kUIMqMRr3CdUKM27",
  ct: "2qZTzp6A++3RhiC5GbnBxXYPqch3LPWe5QQAyXiAsSrnm9Pfgz8AoK+AYaDwVhUcj5yZVFyGiJdZEPt5h5/LOuu2bZHKMulvfwecspf9C8yhPcroiP24MYZoJ24=",
  iterations: 200000,
};

const enc = new TextEncoder();
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function decryptGift(answer) {
  const base = await crypto.subtle.importKey("raw", enc.encode(answer), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64(VAULT.salt), iterations: VAULT.iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(VAULT.iv) }, key, b64(VAULT.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}

const form = document.getElementById("unlock-form");
const input = document.getElementById("answer");
const status = document.getElementById("status");
const terminal = document.querySelector(".terminal");
const padlock = document.querySelector(".padlock");

function setStatus(text, cls) {
  status.textContent = text;
  status.className = "status " + (cls || "");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const answer = input.value.replace(/\s+/g, "").replace(/^d=/i, "");
  if (!answer) return;

  setStatus("> VERIFYING...", "");
  const hash = await sha256Hex(answer);

  if (hash !== ANSWER_HASH) {
    setStatus("> ACCESS DENIED. Incorrect private key.", "denied");
    terminal.classList.remove("shake");
    void terminal.offsetWidth; // restart animation
    terminal.classList.add("shake");
    input.select();
    return;
  }

  setStatus("> ACCESS GRANTED. Decrypting payload...", "granted");
  padlock.classList.add("open");
  input.disabled = true;

  const giftPromise = decryptGift(answer);
  await sleep(1200);
  await spin();
  reveal(await giftPromise);
  hideSpinner();
});

// Full-screen spinning photo between "ACCESS GRANTED" and the reveal.
async function spin() {
  const spinner = document.getElementById("spinner");
  spinner.hidden = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  await sleep(reduced ? 1500 : 3400);
}

async function hideSpinner() {
  const spinner = document.getElementById("spinner");
  spinner.classList.add("out");
  await sleep(500);
  spinner.hidden = true;
}

function reveal(gift) {
  document.getElementById("amount").textContent = gift.amount;
  document.getElementById("what").textContent = gift.what;
  document.getElementById("place").textContent = gift.place;
  document.getElementById("where").textContent = gift.where;

  document.getElementById("vault").hidden = true;
  document.getElementById("gift").hidden = false;
  document.body.className = "unlocked";
  document.title = "🎄 Merry Christmas! 🎁";

  makeSnow();
  confettiBurst();
}

function makeSnow() {
  const snow = document.querySelector(".snow");
  const glyphs = ["❄", "❅", "❆", "•"];
  for (let i = 0; i < 60; i++) {
    const f = document.createElement("span");
    f.className = "flake";
    f.textContent = glyphs[i % glyphs.length];
    f.style.left = Math.random() * 100 + "vw";
    f.style.fontSize = 8 + Math.random() * 18 + "px";
    f.style.animationDuration = 6 + Math.random() * 10 + "s";
    f.style.animationDelay = -Math.random() * 15 + "s";
    snow.appendChild(f);
  }
}

function confettiBurst() {
  const colors = ["#ffd76a", "#d4002a", "#ffffff", "#2ecc71", "#ff8fa3"];
  for (let i = 0; i < 120; i++) {
    const c = document.createElement("span");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
    c.style.animationDelay = Math.random() * 0.8 + "s";
    c.addEventListener("animationend", () => c.remove());
    document.body.appendChild(c);
  }
}
