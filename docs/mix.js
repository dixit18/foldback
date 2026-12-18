const byId = (id) => document.getElementById(id);
const grid = byId("facts");
const buttons = [];
const selected = new Set();
const demo = [26, 37, 48, 59, 67, 78, 86, 97];
const progress = byId("mixStatus");

function refresh() {
  const items = buttons.filter((b) => selected.has(b.id));
  for (const b of buttons)
    b.setAttribute("aria-pressed", String(selected.has(b.id)));
  const count = items.length;
  const sheets = Math.ceil(count / 8);
  byId("quantity").textContent =
    count +
    " card" +
    (count === 1 ? "" : "s") +
    " · " +
    sheets +
    " sheet" +
    (sheets === 1 ? "" : "s");
  byId("mixPrint").disabled = !count;
  byId("empty").disabled = !count;
  const paper = byId("combined");
  paper.replaceChildren();
  let sheet;
  items.forEach(({ id }, n) => {
    if (n % 8 === 0) {
      sheet = document.createElement("div");
      sheet.className = "page";
      paper.append(sheet);
    }
    const [, a, b] = id;
    const card = document.createElement("div");
    card.className = "card";
    for (const text of [a + " × " + b, a * b]) {
      const side = document.createElement("span");
      side.textContent = text;
      card.append(side);
    }
    sheet.append(card);
  });
}

for (let i = 2; i <= 9; i++)
  for (let j = 2; j <= 9; j++) {
    const b = document.createElement("button");
    b.id = "f" + i + j;
    b.textContent = i + " × " + j;
    b.onclick = () => {
      if (selected.has(b.id)) selected.delete(b.id);
      else selected.add(b.id);
      progress.textContent = "";
      refresh();
    };
    grid.append(b);
    buttons.push(b);
  }
function example() {
  selected.clear();
  for (const id of demo) selected.add("f" + id);
  progress.textContent =
    "Example with one fact from each table. Change any selection.";
  refresh();
}
byId("example").onclick = example;
byId("empty").onclick = () => {
  selected.clear();
  progress.textContent = "";
  refresh();
};
byId("loadMisses").onclick = () => {
  const before = selected.size;
  let found = 0,
    skipped = 0;
  for (let a = 2; a <= 9; a++) {
    try {
      const data = JSON.parse(localStorage.getItem("foldback-v1.table." + a));
      if (!data) continue;
      const facts = data.text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      for (const i of new Set(data.miss)) {
        const [q, answer, ...extra] = (facts[i] || "")
          .split(/[|\t]/)
          .map((x) => x.trim());
        const match = /^([2-9])\s*×\s*([2-9])$/.exec(q);
        if (
          !match ||
          Number(match[1]) !== a ||
          String(a * match[2]) !== answer ||
          extra.length
        ) {
          skipped++;
          continue;
        }
        found++;
        selected.add("f" + a + match[2]);
      }
    } catch {
      skipped++;
    }
  }
  progress.textContent =
    (found
      ? "Added " +
        (selected.size - before) +
        " new cards from " +
        found +
        " saved misses."
      : "No matching misses saved in this browser.") +
    (skipped ? " Some edited or unavailable results were skipped." : "");
  refresh();
};
byId("mixPrint").onclick = () => window.print();
function openSelection() {
  if (location.hash === "#misses") {
    byId("loadMisses").click();
    byId("example-sheet").scrollIntoView();
  } else if (location.hash === "#demo") {
    example();
    byId("example-sheet").scrollIntoView();
  } else refresh();
}
window.addEventListener("hashchange", openSelection);
openSelection();
