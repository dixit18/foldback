const $ = (id) => document.getElementById(id);
const table = new URLSearchParams(location.search).get("table");
const multiplication = /^[2-9]$/.test(table);
const sample = multiplication
  ? Array.from({length:8}, (_,i)=>table+" × "+(i+2)+" | "+(Number(table)*(i+2))).join("\n")
  :
  "la lluvia | rain\nel sol | sun\nla nube | cloud\nel viento | wind\nla luna | moon\nla nieve | snow\nel cielo | sky\nla estrella | star";
const field = $("pairs"),
  modal = $("quiz"),
  key = "foldback-v1";
const storageKey = multiplication ? key + ".table." + table : key;
if (multiplication) {
  document.querySelector("h1").textContent = table + " times table";
  document.querySelector("main section p").textContent = "Practice this table, then print just the facts you missed. Changes here stay separate from your own deck.";
  $("tables").textContent = "← All tables and PDFs";
}
let text = sample,
  miss = [],
  done = 0,
  rows = [],
  paper = "A4",
  filter = false,
  index = 0,
  shown = false,
  order = [],
  batch = [];
try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (data) {
    text = data.text;
    miss = data.miss;
    done = data.done;
    paper = data.paper;
    filter = data.filter;
    if (Array.isArray(data.order)) order = data.order;
  }
} catch {}
field.value = text;
const style = document.createElement("style");
document.head.append(style);
function save() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ text, miss, done, paper, filter, order }),
    );
    $("save").textContent = "Saved on this device.";
  } catch {
    $("save").textContent = "Storage unavailable. Keep a copy of your deck.";
  }
}
function parse(reset = true) {
  if (reset) {
    order = [];
    miss = [];
    done = 0;
    filter = false;
  }
  text = field.value;
  const parsed = parseRows(text);
  rows = parsed.rows;
  const error = parsed.error;
  $("export").disabled = !rows.length;
  $("result").textContent = "";
  updateControls(reset, error);
}
function parseRows(text) {
  let rows = [];
  let error = "";
  for (const [i, line] of text.split("\n").entries()) {
    if (!line.trim()) continue;
    const pair = line
      .split(line.includes("\t") ? "\t" : "|")
      .map((s) => s.trim());
    if (pair.length !== 2 || pair.some((x) => !x || x.length > 80)) {
      error = "Line " + (i + 1) + " needs two sides, each 1–80 characters.";
      break;
    }
    rows.push(pair);
    if (rows.length > 300) {
      error = "Split your deck into groups of 300 cards or fewer.";
      break;
    }
  }
  return {rows: error ? [] : rows,error};
}
function updateControls(reset,error) {
  $("clear").textContent =
    text === sample ? "Clear sample" : text ? "Clear" : "Use sample";
  $("count").textContent = error || totals(rows.length) + " for the whole deck";
  $("count").className = error ? "error" : "";
  $("start").disabled = $("swap").disabled = !rows.length;
  if (reset) save();
  render();
}
function pairEl(pair) {
  const div = document.createElement("div");
  div.className = "pair";
  for (const value of pair) {
    const span = document.createElement("span");
    span.dir = "auto";
    span.textContent = value;
    div.append(span);
  }
  return div;
}
function render() {
  const resume = order.length > 0 && order.length === rows.length && done < rows.length;
  $("start").textContent = resume ? "Resume " + (done + 1) + "/" + rows.length : "Practice deck →";
  $("restart").hidden = !resume;
  const ids = filter ? miss : rows.map((_, i) => i);
  batch = ids.map((i) => rows[i]);
  $("panel").innerHTML =
    '<div class="row"><div class="tag">02 &nbsp; / &nbsp; PRINT PREVIEW</div><select id="size" aria-label="Paper size"><option>A4</option><option>Letter</option></select></div><div class="row summary"><b id="summary"></b><select id="which" aria-label="Cards to print"><option value="all">All cards</option><option value="miss">Missed only</option></select></div><div id="preview" class="preview"></div><button id="tryFold">See how it folds ↗</button><div class="row"><button id="print" class="primary">Print / Save PDF</button><span id="pages"></span></div><p>Print single-sided at 100% with headers off. Cut the solid lines, then fold the dashed line with the text facing out.</p>';
  $("size").value = paper;
  $("size").onchange = (e) => {
    paper = e.target.value;
    save();
    render();
  };
  $("which").value = filter ? "miss" : "all";
  $("which").options[1].disabled = !done;
  $("which").onchange = (e) => {
    filter = e.target.value === "miss";
    save();
    render();
  };
  $("summary").textContent = done
    ? done -
      miss.length +
      " / " +
      done +
      " correct · " +
      miss.length +
      " missed"
    : "8 cards per sheet";
  for (const pair of batch.slice(0, 8)) $("preview").append(pairEl(pair));
  if (!batch.length)
    $("preview").textContent = filter
      ? "No misses. Choose All cards to print the full deck."
      : "Your first eight cards will appear here.";
  $("pages").textContent = totals(batch.length);
  if (miss.length) {
    const retry = document.createElement("button");
    retry.id = "retry";
    retry.className = "second";
    retry.textContent = "Retry missed (" + miss.length + ")";
    retry.onclick = () => {
      review = miss.slice();
      index = 0;
      modal.showModal();
      card();
    };
    $("preview").before(retry);
  }
  if (multiplication && miss.length) {
    const combined = document.createElement("a");
    combined.href = "multiplication.html#misses";
    combined.textContent = "Combine misses from all tables ↗";
    combined.style.display = "block";
    combined.style.marginTop = "16px";
    $("preview").before(combined);
  }
  $("tryFold").disabled = !batch.length;
  $("tryFold").onclick = previewFold;
  $("print").disabled = !batch.length;
  $("print").onclick = () => window.print();
  $("paper").replaceChildren();
}
function prepare() {
  const a4 = paper === "A4";
  style.textContent = "@page{size:" + paper + " portrait;margin:12mm}";
  const target = $("paper");
  target.replaceChildren();
  target.style.setProperty("--h", a4 ? "33.5mm" : "31mm");
  let page;
  batch.forEach((pair, i) => {
    if (i % 8 === 0) {
      page = document.createElement("div");
      page.className = "sheet";
      target.append(page);
    }
    const el = pairEl(pair);
    for (let j = 0; j < 2; j++)
      el.children[j].style.fontSize =
        (pair[j].length <= 15 ? 18 : pair[j].length <= 36 ? 14 : 10) + "pt";
    page.append(el);
  });
}
window.addEventListener("beforeprint", prepare);
let review = null;
function activeOrder() { return review || order; }
function card() {
  shown = false;
  $("progress").textContent = (review ? "Retry " : "Card ") + (index + 1) + " of " + activeOrder().length;
  $("question").textContent = rows[activeOrder()[index]][0];
  $("answer").textContent = "";
  $("answer").hidden = true;
  $("choices").innerHTML =
    '<button class="primary" id="reveal" aria-describedby="question">Reveal answer</button>';
  $("reveal").onclick = reveal;
  $("reveal").focus();
}
function reveal() {
  if (shown) return;
  shown = true;
  $("answer").hidden = false;
  $("answer").textContent = rows[activeOrder()[index]][1];
  $("choices").innerHTML =
    '<button class="second" id="no" aria-describedby="answer">Missed</button><button class="primary" id="yes" aria-describedby="answer">Knew it</button>';
  $("no").onclick = () => rate(false);
  $("yes").onclick = () => rate(true);
  $("no").focus();
}
function rate(good) {
  if (!shown) return;
  shown = false;
  if (review) {
    if (good) miss = miss.filter(id => id !== review[index]);
    if (++index === review.length) finish();
    else { save(); card(); }
    return;
  }
  if (!good) miss.push(order[index]);
  done = ++index;
  if (index === order.length) finish();
  else {
    filter = miss.length > 0;
    save();
    card();
  }
}
function finish() {
  if (done === order.length) order = [];
  filter = !!review || !!miss.length;
  review = null;
  modal.close();
  render();
  save();
  $("summary").tabIndex = -1;
  $("summary").focus({ preventScroll: true });
  $("panel").scrollIntoView({ block: "nearest" });
}
$("restart").onclick = () => {
  if (confirm("Discard this round and its results? Your cards will stay.")) parse();
};
$("start").onclick = () => {
  if (!$("restart").hidden) {
    index = done;
    modal.showModal();
    card();
    return;
  }
  index = done = 0;
  miss = [];
  order = rows.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  modal.showModal();
  card();
};
modal.oncancel = (e) => {
  e.preventDefault();
  finish();
};
$("exit").onclick = finish;
modal.onkeydown = (e) => {
  // A held key can otherwise activate the button that just received focus.
  if (e.repeat && ["Enter", " ", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    return;
  }
  if (e.key === " " && !shown && e.target !== $("exit")) {
    e.preventDefault();
    reveal();
  }
  if (shown && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    rate(e.key === "ArrowRight");
  }
};
field.oninput = () => parse();
$("clear").onclick = () => {
  if (text && text !== sample && !confirm("Clear your deck and scores?"))
    return;
  field.value = text ? "" : sample;
  parse();
  field.focus();
};
$("swap").onclick = () => {
  field.value = rows.map(([a, b]) => b + "\t" + a).join("\n");
  parse();
};
$("forget").onclick = () => {
  if (confirm("Erase the saved deck and results?")) {
    field.value = "";
    parse();
    try {
      localStorage.removeItem(storageKey);
      $("save").textContent = "Saved deck erased.";
    } catch {}
  }
};
parse(false);

function totals(n) {
  const pages = Math.ceil(n / 8);
  return (
    n +
    (n === 1 ? " card · " : " cards · ") +
    pages +
    (pages === 1 ? " sheet" : " sheets")
  );
}
const fold = $("fold");
let step = 0,
  cardIndex = 0;
function pose(value) {
  step = value;
  const pair = batch[cardIndex];
  $("front").textContent = pair[0];
  $("back").textContent = pair[1];
  $("front").classList.toggle("long", pair[0].length > 16);
  $("back").classList.toggle("long", pair[1].length > 16);
  $("model").dataset.step = value;
  $("step").textContent = [
    "Cut out one row",
    "Fold away from you",
    "Turn the card over",
  ][value];
  $("guide").textContent = [
    "Cut along solid lines only. Keep the two sides together.",
    "The answer folds behind the front. Press the crease flat.",
    "The answer is on the outside. No double-sided printing needed.",
  ][value];
  $("advance").textContent = ["Fold card →", "Flip card →", "Unfold ↺"][value];
  $("number").textContent = cardIndex + 1 + " / " + batch.length;
  $("prev").disabled = cardIndex === 0;
  $("next").disabled = cardIndex === batch.length - 1;
}
function previewFold() {
  if (!batch.length) return;
  cardIndex = 0;
  pose(0);
  fold.showModal();
}
$("advance").onclick = () => pose((step + 1) % 3);
$("prev").onclick = () => {
  cardIndex--;
  pose(step);
};
$("next").onclick = () => {
  cardIndex++;
  pose(step);
};
$("dismiss").onclick = () => fold.close();
$("export").onclick = () => {
 const json = JSON.stringify({ format:key, text, miss, done, paper, filter, order });
 const url = URL.createObjectURL(new Blob([json], {type:"application/json"}));
 const a = document.createElement("a");
 a.href = url;
 a.download = "foldback-" + Date.now() + ".json";
 a.click();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
 const file = $("file").files[0];
 if(!file)return;
 $("file").value="";
 try {
  if(file.size > 1048576) throw Error();
  const d = JSON.parse(await file.text());
  if(d.format!==key || typeof d.text!=="string" || d.text.includes("\r")) throw Error();
  const count = parseRows(d.text).rows.length;
  const validList = arr => Array.isArray(arr) && arr.length<=count &&
    new Set(arr).size===arr.length && arr.every(n=>Number.isInteger(n)&&n>=0&&n<count);
  if(!count || !validList(d.miss) || !validList(d.order) ||
     !Number.isInteger(d.done) || d.done<d.miss.length || d.done>count ||
     typeof d.filter!=="boolean" || (d.filter && !d.done) ||
     !["A4","Letter"].includes(d.paper)) throw Error();
  if(d.order.length && (d.order.length!==count || d.done>=count ||
    d.miss.some(i=>d.order.indexOf(i)>=d.done))) throw Error();
  if(text && !confirm("Replace this deck and progress with "+count+" cards from the file?"))return;
  field.value=d.text;
  ({miss, done, paper, filter, order}=d);
  parse(false);
  save();
  $("result").textContent="Deck opened. "+done+" of "+count+" cards practiced.";
 } catch {
  $("result").textContent="Choose a valid Foldback JSON file under 1 MB. Your deck is unchanged.";
 }
};
