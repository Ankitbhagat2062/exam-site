const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const LET = "abcd";
const card = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
const codeBox = "mb-3 overflow-x-auto rounded-lg bg-slate-100 p-3 font-mono text-sm";
const field = "w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const TITLE = { written: "Theory + Coding exam", mcq: "MCQ exam" };
const WEIGHT = { written: 200 / 3, mcq: 100 / 3 };  // share of the final 100 marks

let QS = [], student = {}, attempt = null, order = [], section = null, list = [], cur = 0, final = null;
const ans = {}, marked = new Set(), done = {};

const total = s => QS.filter(q => q.section === s).reduce((n, q) => n + q.marks, 0);
const label = q => q.type === "mcq" ? `Multiple choice, ${q.marks} mark${q.marks > 1 ? "s" : ""}` : `Theory + coding, ${q.marks} marks`;
const head = q => `<p class="text-sm text-slate-500">${label(q)}</p>
  <p class="mt-1 mb-3 whitespace-pre-line font-medium"><span class="font-bold">${q.no}.</span> ${esc(q.text)}</p>
  ${q.code ? `<pre class="${codeBox}">${esc(q.code)}</pre>` : ""}`;
let warnTimer;
function noPaste(el) {
  const block = e => {
    e.preventDefault();
    $("#msg").textContent = "Pasting is disabled in this exam. Please type your answer.";
    clearTimeout(warnTimer); warnTimer = setTimeout(() => ($("#msg").textContent = ""), 3500);
  };
  el.addEventListener("paste", block);   // Ctrl+V, Shift+Insert, right-click Paste, mobile paste
  el.addEventListener("drop", block);    // dragging text or files into the box
  el.addEventListener("beforeinput", e => { if (/^insertFrom(Paste|PasteAsQuotation|Drop|Yank)$/.test(e.inputType)) block(e); });
}
const isAns = q => { const a = ans[q.id]; return Boolean(q.type === "mcq" ? a !== undefined && a !== "" : a && (a.t.trim() || a.c.trim())); };
const view = id => ["intro", "exam", "result"].forEach(s => $("#" + s).classList.toggle("hidden", s !== id));

/* ---------- start ---------- */
fetch("/api/questions").then(r => r.json()).then(q => {
  const n = { written: 0, mcq: 0 };
  QS = q.map(x => ({ ...x, no: ++n[x.section] }));
  $("#info").innerHTML = `Two exams, then one final score out of 100. <b>Theory + Coding</b>: ${n.written} questions, ${total("written")} marks, marked by Gemini. <b>MCQ</b>: ${n.mcq} questions, ${total("mcq")} marks, with different marks per question. Theory + Coding counts for 66.7% of the final score and MCQ for 33.3%. You can skip questions, come back to them, and mark them for review. Once you finish an exam you cannot return to it.`;
  $("#startBtn").disabled = false;
});

$("#startForm").onsubmit = e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  student = { name: f.name, id: f.id };
  order = f.first === "mcq" ? ["mcq", "written"] : ["written", "mcq"];
  $("#who").textContent = student.name;
  startSection(order[0]);
};

function startSection(s) {
  section = s; list = QS.filter(q => q.section === s); cur = 0; marked.clear();
  $("#secTitle").textContent = `Exam ${order.indexOf(s) + 1} of 2: ${TITLE[s]}`;
  $("#palTitle").textContent = `${TITLE[s]} (${total(s)} marks)`;
  $("#msg").textContent = "";
  view("exam"); go(0);
}

/* ---------- one question at a time ---------- */
function renderQuestion() {
  const q = list[cur], a = ans[q.id];
  if (q.type === "mcq") {
    $("#qbox").innerHTML = `<div class="${card}">${head(q)}${q.options.map((o, i) => `<label class="mb-2 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
      <input type="radio" name="opt" value="${i}" ${String(a) === String(i) ? "checked" : ""} class="mt-1.5 accent-emerald-700"><span><b>${LET[i]})</b> ${esc(o)}</span></label>`).join("")}
      <button id="clearBtn" class="mt-1 text-sm text-slate-500 underline hover:text-slate-800">Clear my answer</button></div>`;
    document.querySelectorAll('input[name="opt"]').forEach(r => r.onchange = () => { ans[q.id] = r.value; refresh(); });
    $("#clearBtn").onclick = () => { delete ans[q.id]; renderQuestion(); refresh(); };
  } else {
    $("#qbox").innerHTML = `<div class="${card}">${head(q)}
      <label class="block text-sm font-medium">Theory / explanation
        <textarea id="tt" rows="9" placeholder="Explain the concepts in your own words" class="mt-1 ${field}"></textarea></label>
      <label class="mt-4 block text-sm font-medium">Code
        <textarea id="cc" rows="16" spellcheck="false" placeholder="Write your Python code here (Tab inserts 4 spaces)" class="mt-1 font-mono text-sm ${field}"></textarea></label>
      <p class="mt-3 text-xs text-slate-500">Pasting is disabled. Please type your answer.</p></div>`;
    const tt = $("#tt"), cc = $("#cc");
    noPaste(tt); noPaste(cc);
    tt.value = a ? a.t : ""; cc.value = a ? a.c : "";
    const save = () => { ans[q.id] = { t: tt.value, c: cc.value }; refresh(); };
    tt.oninput = cc.oninput = save;
    cc.onkeydown = e => { if (e.key === "Tab") { e.preventDefault(); cc.setRangeText("    ", cc.selectionStart, cc.selectionEnd, "end"); save(); } };
  }
  $("#prevBtn").disabled = cur === 0;
  $("#nextBtn").textContent = cur === list.length - 1 ? "Finish exam" : "Next";
  $("#markBtn").textContent = marked.has(q.id) ? "⚑ Unmark" : "⚑ Mark for review";
}

function refresh() {
  const n = list.filter(isAns).length;
  $("#count").textContent = `Question ${cur + 1} of ${list.length}, ${n} answered`;
  $("#bar").style.width = (n / list.length * 100) + "%";
  $("#nAns").textContent = n; $("#nMark").textContent = marked.size; $("#nLeft").textContent = list.length - n;
  $("#palette").innerHTML = list.map((q, i) => {
    const on = isAns(q), mk = marked.has(q.id);
    return `<button data-i="${i}" title="Question ${q.no}, ${q.marks} marks" aria-label="Question ${q.no}${mk ? ", marked" : ""}${on ? ", answered" : ""}"
      class="relative h-9 rounded-md border text-sm font-medium ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"} ${i === cur ? "outline outline-2 outline-offset-2 outline-slate-900" : ""}">${q.no}${mk ? `<span class="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] text-slate-900">⚑</span>` : ""}</button>`;
  }).join("");
  $("#palette").querySelectorAll("button").forEach(b => b.onclick = () => go(+b.dataset.i));
}

function go(i) { cur = i; renderQuestion(); refresh(); scrollTo(0, 0); }
$("#prevBtn").onclick = () => go(cur - 1);
$("#nextBtn").onclick = () => (cur === list.length - 1 ? finishSection() : go(cur + 1));
$("#submitBtn").onclick = finishSection;
$("#markBtn").onclick = () => {
  const id = list[cur].id;
  marked.has(id) ? marked.delete(id) : marked.add(id);
  $("#markBtn").textContent = marked.has(id) ? "⚑ Unmark" : "⚑ Mark for review";
  refresh();
};

/* ---------- finish an exam ---------- */
async function finishSection() {
  const left = list.filter(q => !isAns(q)).length;
  const note = [left && `${left} unanswered`, marked.size && `${marked.size} marked for review`].filter(Boolean).join(" and ");
  if (!confirm(`${note ? `You have ${note}. ` : ""}Finish the ${TITLE[section]}? You cannot come back to it afterwards.`)) return;
  const answers = {};
  list.forEach(q => (answers[q.id] = ans[q.id] ?? (q.type === "mcq" ? "" : { t: "", c: "" })));
  $("#msg").textContent = "";
  $("#loadMsg").textContent = section === "written" ? "Marking your answers with Gemini" : "Marking your answers";
  $("#loading").classList.replace("hidden", "flex");
  try {
    const r = await fetch("/api/submit", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attempt_id: attempt, student, section, answers }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Submit failed. Your answers are still here, so try again.");
    attempt = d.attempt_id; done[section] = d; if (d.final !== null) final = d.final;
    const next = order.find(s => !done[s]);
    next ? showBetween(next) : showFinal();
  } catch (err) {
    $("#msg").textContent = err.message;
  } finally {
    $("#loading").classList.replace("flex", "hidden");
  }
}

function showBetween(next) {
  const d = done[section];
  view("result");
  $("#result").innerHTML = `<div class="${card}">
    <h1 class="text-2xl font-bold">${TITLE[section]} finished</h1>
    <p class="mt-3 text-5xl font-bold">${d.score} / ${d.max}</p>
    <p class="mt-2 text-slate-600">This exam is now locked. Next up: <b>${TITLE[next]}</b> (${total(next)} marks). Your final score appears after both exams.</p>
    <button id="nextExam" class="mt-5 rounded-lg bg-emerald-700 px-6 py-2.5 font-semibold text-white hover:bg-emerald-800">Start ${TITLE[next]}</button></div>`;
  $("#nextExam").onclick = () => startSection(next);
  scrollTo(0, 0);
}

/* ---------- final result and review ---------- */
function review(s) {
  return `<h2 class="pt-6 text-xl font-bold">${TITLE[s]}</h2>` + QS.filter(q => q.section === s).map(q => {
    const r = done[s].results[q.id], full = r.score === r.max, good = r.score >= r.max / 2;
    let body;
    if (q.type === "mcq") {
      body = q.options.map((o, i) => {
        const cls = i === r.correct ? "border-emerald-600 bg-emerald-50" : i === r.given ? "border-red-500 bg-red-50" : "border-slate-200";
        return `<div class="mb-2 rounded-lg border px-3 py-2 ${cls}"><b>${LET[i]})</b> ${esc(o)}${i === r.correct ? " ✓" : i === r.given ? " (your answer)" : ""}</div>`;
      }).join("");
    } else {
      body = `<p class="text-sm font-medium">Your explanation</p><pre class="${codeBox} whitespace-pre-wrap font-sans">${esc(r.theory || "(no answer)")}</pre>
        <p class="text-sm font-medium">Your code</p><pre class="${codeBox} whitespace-pre-wrap">${esc(r.code || "(no answer)")}</pre>
        ${r.feedback ? `<p class="text-sm text-slate-600">${esc(r.feedback)}</p>` : ""}`;
    }
    return `<div class="${card}" data-full="${full}">${head(q)}${body}<p class="mt-2 text-sm font-semibold ${good ? "text-emerald-700" : "text-red-700"}">${r.score} / ${r.max} marks</p></div>`;
  }).join("");
}

function showFinal() {
  const msg = final >= 80 ? "Excellent work." : final >= 60 ? "Good job. Review the missed points below." : final >= 40 ? "A fair start. Study the review below." : "Keep practicing. Study the review below.";
  const row = s => { const d = done[s], pc = d.score / d.max * 100;
    return `<tr class="border-t border-slate-200"><td class="py-2">${TITLE[s]}</td><td>${d.score} / ${d.max}</td><td>${WEIGHT[s].toFixed(1)}%</td><td class="font-semibold">${(pc * WEIGHT[s] / 100).toFixed(1)} / ${WEIGHT[s].toFixed(1)}</td></tr>`; };
  view("result");
  $("#result").innerHTML = `<div class="${card}">
    <h1 class="text-3xl font-bold">Final result</h1>
    <p class="mt-3 text-5xl font-bold">${final} / 100</p>
    <p class="mt-1">${msg}</p>
    <table class="mt-4 w-full text-left text-sm"><thead><tr class="text-slate-500"><th class="pb-1 font-medium">Exam</th><th class="font-medium">Score</th><th class="font-medium">Weight</th><th class="font-medium">Counts as</th></tr></thead>
      <tbody>${["written", "mcq"].map(row).join("")}</tbody></table>
    <div class="mt-5 flex gap-3">
      <button onclick="location.reload()" class="rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800">Retake exam</button>
      <button id="only" class="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold hover:bg-slate-100">Show missed questions only</button>
    </div></div>
    <div id="review" class="space-y-5">${["written", "mcq"].map(review).join("")}</div>`;
  let only = false;
  $("#only").onclick = e => {
    only = !only;
    e.target.textContent = only ? "Show all questions" : "Show missed questions only";
    document.querySelectorAll("#review > div[data-full]").forEach(c => c.classList.toggle("hidden", only && c.dataset.full === "true"));
  };
  scrollTo(0, 0);
}