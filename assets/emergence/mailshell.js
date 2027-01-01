// What runs on the monitor of the sorting hall's review desk: the terminal of Mailroom Reloaded, its amber tube, its banner and
// its way of starting, round the museum's own guide (terminal.js). Besides everything the guide knows it tells of the Digital
// Mailroom and of this hall, and it deals the papers that wait on the desk. The colours are that terminal's own
// (src/mailroom_reloaded/api/tui/tokens.css, dark, with its three tubes), and every number is from the case study
// (projects/digital-mailroom.qmd).
import { banner } from "./mailscreen.js";
import { outline } from "./blockletters.js";
import { kinds, wall } from "./mailroom.js";
import { sorters } from "./mailpieces.js";
import { cases } from "./cases.js";

const styles = `
.terminal.mail {
  --fg: #d8d4ce; --fg-dim: #989590; --rule: #1d2530; --soft: #0e1217; --tube: #ffb86c; --bright: #ffd09b; --halo: #ffb86c59;
  --gold: var(--tube); --rose: var(--tube); --violet: #4ade80; --green: #4ade80; --cyan: #67e8f9; --red: #ff7b72;
  font: 14.5px/1.55 var(--mono); border-color: #4a2e1b; border-radius: 22px; background: #0a0d11;
  box-shadow: inset 0 0 0 2px #050709,inset 0 0 90px #ffb86c0d,0 0 0 2px #b0793a,0 26px 90px #000a,0 0 110px #ffb86c2e;
  &[data-tube="green"] { --tube: #a3e635; --bright: #d4f881; --halo: #a3e63559; }
  &[data-tube="cyan"] { --tube: #67e8f9; --bright: #a5f3fc; --halo: #67e8f959; }
  &::after { background: repeating-linear-gradient(#0000 0 2px,#0000002e 2px 3px),radial-gradient(ellipse at center,#0000 62%,#0005); }
  &[data-crt="off"]::after { display: none; }
  & .terminal-bar { background: linear-gradient(var(--soft),#0a0d11); font-size: 13px; & i { background: var(--green); box-shadow: 0 0 7px var(--green); } & .host { color: var(--fg-dim); } & .at { color: var(--tube); } }
  & .terminal-screen { padding: 18px 22px; }
  & .terminal-card { display: block; width: auto; margin: 2px 0 16px; & svg { display: block; width: min(100%,600px); height: auto; fill: var(--tube); filter: drop-shadow(0 0 9px var(--halo)); } & .edge { opacity: .72; } }
  & button { border-radius: 3px; background: var(--soft); border-color: #2c3644; }
  & .terminal-chips .first, & .terminal-chips [aria-pressed="true"] { background: var(--tube); border-color: var(--tube); color: #1a0f04; }
  & form { border-top-color: var(--rule); background: #0a0d11; & label { color: var(--green); text-shadow: 0 0 8px #4ade8073; white-space: nowrap; & .path { color: var(--cyan); text-shadow: 0 0 6px #67e8f966; } } & input { caret-color: var(--tube); caret-shape: block; } }
  & .terminal-log { & .prompt { color: var(--green); } & .good { color: var(--green); } & .bad { color: var(--red); } & .cyan { color: var(--cyan); } & .tube { color: var(--tube); } & .no { color: var(--cyan); }
    & h3 { margin: 12px 0 6px; font: 600 1.05em/1.4 var(--mono); color: var(--tube); text-shadow: 0 0 10px var(--halo); }
    & table { border-collapse: collapse; margin: 8px 0 10px; font-size: .95em; & :is(th,td) { padding: 4px 12px; border: 1px solid #2c3644; text-align: left; vertical-align: top; } & th { color: var(--tube); font-weight: 600; } & .n { text-align: right; font-variant-numeric: tabular-nums; } & .in-use td { background: #ffb86c14; } }
    & .wide { overflow-x: auto; } & td:first-child { position: static; background: none; }
    & .pair { display: grid; grid-template-columns: 11ch minmax(0,1fr); gap: 1ch; }
    & .stations { list-style: none; margin: 6px 0 10px; padding: 0; & li { display: grid; grid-template-columns: 8.5em minmax(0,1fr); gap: 2px 14px; padding: 3px 0; } & li.aside { padding-left: 2ch; } & b { font-weight: 600; } }
    & .chart { width: 34%; min-width: 3.5em; } & .bar { display: inline-block; height: .62em; background: var(--tube); vertical-align: baseline; } }
  & .terminal-screen:focus-visible, & button:focus-visible { outline-color: var(--bright); }
}
@media (hover: hover) { .terminal.mail button:not(.first,[aria-pressed="true"]):hover { background: #131820; border-color: var(--tube); } }
@media (max-width: 600px) {
  .terminal.mail { font-size: 14px; border-radius: 16px; & .terminal-screen { padding: 14px; } & table :is(th,td) { padding: 4px 7px !important; } & .terminal-log { & .stations li { grid-template-columns: minmax(0,1fr); gap: 0; } & table :is(th,td):not(.n) { hyphens: auto; } & .study { grid-template-columns: 2.2em minmax(0,1fr); & .dim { grid-column: 2; white-space: normal; } } } }
}
@media (prefers-reduced-motion: no-preference) {
  .terminal.mail.starting {
    & .terminal-screen { animation: tube-on .5s ease-out both; }
    & .terminal-card svg { animation: tube-flare .9s ease-out both; }
    & .terminal-log > .boot { animation: tube-line .16s ease-out both; animation-delay: calc(.75s + var(--k)*.15s); }
  }
  @keyframes tube-on { from { transform: scaleY(.004); filter: brightness(6); } 60% { transform: none; filter: brightness(2); } to { transform: none; filter: none; } }
  @keyframes tube-flare { from { filter: brightness(3) drop-shadow(0 0 22px var(--halo)); } }
  @keyframes tube-line { from { opacity: 0; transform: translateY(3px); } }
}
@media (max-height: 480px) { .terminal.mail .terminal-card { display: none; } }
@media (forced-colors: active) { .terminal.mail { & .terminal-card { display: none; } } }`;

// A step of the way a letter goes, what it does there, and how it is drawn: as in Mailroom Reloaded's replay, by phase.
const stations = [
  ["— sorting"], ["intake","cyan","It arrives, and its text is read out."],
  ["sorter","tube","A language model names its kind, one of five, and says how sure it is. At 0.95 or above it goes straight on."],
  ["again","cyan","Below that it is read a second time.",true], ["reviewer","cyan","Still in doubt, a second model gives its opinion.",true],
  ["— facts"], ["specialist","tube","A step made for its kind takes out the facts: names, dates, amounts."],
  ["judge","cyan","Facts it is less than 0.85 sure of are checked against the page.",true],
  ["— the end"], ["archive","good","The record is written, and the letter is filed with its own kind."],
  ["review","bad","Whatever is still in doubt comes here, to this desk, and a person decides."]
];
// The case studies of the projects this hall belongs to, for the museum's reader.
const studies = [["digital-mailroom","Digital Mailroom","the pipeline this hall is about"],["mailroom-reloaded","Mailroom Reloaded","the same design rebuilt to be deployed; this terminal is its"],
  ["mailroom-ml","Mailroom ML","the small classifier, and the gate that decides when to ask a large model"],["mailroom-corpus-eda","Mailroom Corpus","where the 3,302 documents come from"]];
const tubes = ["amber","green","cyan"];

function drawnBanner() {
  const holder = document.createElement("div");
  holder.innerHTML = '<svg viewBox="-.5 -.5 '+(banner.across+1)+" "+(banner.down+1)+'" aria-hidden="true"><path class="edge" d="'+outline(banner.lines)+'"/><path d="'+outline(banner.blocks)+'"/></svg>';
  return holder.firstChild;
}
// papers(): deals the papers on the desk. read(slug, title): opens a case study in the museum's reader.
export function mailShell({ papers, read }) {
  if (!document.querySelector("#mail-styles")) document.head.append(Object.assign(document.createElement("style"),{ id:"mail-styles", textContent:styles }));
  return {
    host:"mailroom@floor", title:"Mailroom terminal", label:"Mailroom terminal, on the review desk in the Sorting hall", card:drawnBanner(),
    chips:[["Review papers","review","first"],["Route","route"],["Kinds","kinds"],["Sorters","sorters"],["This hall","hall"]],
    commands:[["review","the papers on this desk: decide where each one goes"],["route","the way a letter goes, station by station"],["kinds","the five kinds of document, and how many of each"],["sorters","four models, one test: who sorted best, and for how much"],
      ["hall","what stands in this hall, and what it is for"],["studies","the case studies of the mailroom’s projects"],["neofetch","the mailroom at a glance"],["theme","the tube: amber, green or cyan"],["crt","the scan lines, on or off"]],
    other:{ papers:"review", queue:"review", resolve:"review", inspect:"review", pipeline:"route", stations:"route", replay:"route", sorter:"sorters", runs:"sorters", models:"sorters", types:"kinds", documents:"kinds", dataset:"kinds", mailroom:"neofetch", project:"neofetch", projects:"studies" },
    boot(line, span) {
      const rows = [line("mailroom@floor — sorting hall, museum of emergence"),line(span("dim","boot: tty · crt on · theme amber")),line(span("good","[ ok ] pigeonholes · "+(wall.columns*wall.rows).toLocaleString("en-US")+" documents")),line(span("good","[ ok ] kinds · "+kinds.length)),
        line(span("good","[ ok ] review desk · "+cases.length+" papers waiting")),line(span("good","[ ok ] museum guide · mounted")),line(span("tube","type 'help' to begin.")," ",span("dim","“review” deals the papers, and “map” lists the museum."))];
      rows.forEach((row,k) => { row.classList.add("boot"); row.style.setProperty("--k",k); });
      return rows;
    },
    does({ say, line, span, make, chip, panel, usual, leave, offer }) {
      panel.classList.remove("starting");
      void panel.offsetWidth;
      panel.classList.add("starting");
      const tube = () => panel.dataset.tube ?? "amber", pair = (color, name, what) => Object.assign(line(span(color,name+" "),what),{ className:"pair" });
      const head = text => make("h3",{ textContent:text }), cell = (tag, text, n) => make(tag,{ textContent:text, className:n ? "n" : "" });
      const table = (heads, rows, numbers) => make("div",{ className:"wide" },make("table",{},make("tr",{},...heads.map((text,k) => cell("th",text,numbers.includes(k)))),...rows));
      return {
        review() { say(line("Dealing ",span("tube",cases.length+" papers"),". You decide what each one is.")); leave(papers); },
        route() {
          say(head("How a letter finds its place"),make("ul",{ className:"stations" },...stations.map(([name,color,what,aside]) =>
            what ? make("li",{ className:aside ? "aside" : "" },make("b",{ className:color, textContent:name }),make("span",{ textContent:what })) : make("li",{ className:"dim", textContent:name }))),
            line(span("dim","The two marks, 0.95 and 0.85, are the defaults. A kind can have its own.")));
          usual();
        },
        kinds() {
          const all = kinds.reduce((sum,[,n]) => sum+n,0), most = Math.max(...kinds.map(([,n]) => n));
          say(head("The Mailroom Dataset"),table(["kind","documents",""],[...kinds].sort((a,b) => b[1]-a[1]).map(([name,n]) => {
            const bar = make("span",{ className:"bar" });
            bar.style.width = (100*n/most).toFixed(1)+"%";
            return make("tr",{},cell("td",name),cell("td",n.toLocaleString("en-US"),true),make("td",{ className:"chart" },bar));
          }),[1]),line(all.toLocaleString("en-US")+" documents, all from public sources: one pigeonhole on the wall for each."),line(span("dim","The project’s partner company gave none of them.")));
          usual();
        },
        sorters() {
          say(head("One test, four models"),table(["model","cost","to a person","wrong, unnoticed"],sorters.map(([name,dollars,sent,wrong],k) => make("tr",{ className:k===3 ? "in-use" : "" },cell("td",name+(k===3 ? " ◂ in use" : "")),cell("td","$"+dollars.toFixed(2),true),cell("td",String(sent),true),cell("td",String(wrong),true))),[1,2,3]),
            line("The same 1,000 documents went to all four models. The thresholds were tuned for qwen3.7-flash. It sent seven for review and let two errors through."),line(span("dim","jev-1.14 refused one long contract. Its cost uses list price. The other costs are billed amounts.")));
          usual();
        },
        hall() {
          say(head("The sorting hall"),...[["the wall","a pigeonhole for every document, in blocks as large as the five kinds"],["the tree","the gate in the middle reads each letter that drops from the roof, and sends it to its kind or round again"],["this desk","where the letters nobody was sure of come down, into the tray on your left"],
            ["the plates","by the door: how a letter is sorted, and which ones still needed a person"],["the case","one claim, and the facts the mailroom writes down from it"],["the safe","the 323 documents kept out of training"],["the lens","a check that no file’s name gives its kind away"]].map(([name,what]) => pair("tube",name,span("dim",what))));
          usual();
        },
        studies() {
          say(head("Written about the mailroom"),...studies.map(([slug,title,what]) => {
            const button = make("button",{ type:"button", className:"place study" },span("no","▸"),span("name",title),span("dim",what));
            button.onclick = () => leave(() => read(slug,title));
            return button;
          }));
          usual();
        },
        neofetch() {
          say(...[["project","Digital Mailroom 0.10.0"],["what","reads a business document, decides what it is, notes its facts and files it"],["why","to spend a large model only on the pages that need one"],["built on","LangGraph, in five Python packages"],["documents","3,302, public sources only"],["sorted right","99.8% of 1,000, by the model in use"],
            ["made as","a master’s capstone at UW–Madison, 2026"],["terminal","mailroom-reloaded, "+tube()+" tube"]].map(([name,what]) => pair("dim",name,span("",what))));
          usual();
        },
        theme(said) {
          const asked = said.toLowerCase();
          if (tubes.includes(asked)) { panel.dataset.tube = asked; say(line(span("good","theme: "+asked))); }
          else say(line((asked ? "theme: usage theme [amber|green|cyan]. " : "")+"The tube is ",span("tube",tube()),"."));
          offer(...tubes.map(name => { const button = chip(name[0].toUpperCase()+name.slice(1),"theme "+name); button.setAttribute("aria-pressed",String(name===tube())); return button; }),chip("Help","help"));
        },
        crt(said) {
          const on = said==="on" || said!=="off" && panel.dataset.crt==="off";
          panel.dataset.crt = on ? "on" : "off";
          say(line(span("good","crt: "+(on ? "on" : "off"))));
          usual();
        }
      };
    }
  };
}
