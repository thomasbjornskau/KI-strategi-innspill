/* KI-strategi for SSB – innspill.
   Svar lagres bare lokalt i nettleseren (localStorage) til personen selv lager markdown og sender den.
   Ingen data sendes noe sted automatisk. */

// Sett inn e-postadressen innspillene skal sendes til:
const MOTTAKER = "thb@ssb.no";
const EMNE = "Innspill til KI-strategien for SSB";

const PREFIKS = "ki-strategi-innspill:v1:";
const SIDER = [
  { id: "muligheter", nr: 1, tittel: "Analyse av muligheter og modenhet", fil: "muligheter.html" },
  { id: "prioritering", nr: 2, tittel: "Prioriterte initiativer", fil: "prioritering.html" },
  { id: "implementering", nr: 3, tittel: "Fra pilot til drift", fil: "implementering.html" },
];

// ---------- lagring som tåler at localStorage mangler ----------
const minne = {};
let lagringVirker = true;
function les(nokkel) {
  try { const v = localStorage.getItem(PREFIKS + nokkel); return v ? JSON.parse(v) : null; }
  catch (e) { lagringVirker = false; return minne[nokkel] || null; }
}
function skriv(nokkel, verdi) {
  try { localStorage.setItem(PREFIKS + nokkel, JSON.stringify(verdi)); }
  catch (e) { lagringVirker = false; minne[nokkel] = verdi; }
}
function slett(nokkel) {
  try { localStorage.removeItem(PREFIKS + nokkel); } catch (e) { /* ignorer */ }
  delete minne[nokkel];
}

// ---------- bygg vurderingsskalaer fra enkel markup ----------
function byggSkalaer() {
  document.querySelectorAll('.sporsmal[data-type="skala"], .sporsmal[data-type="nivaa"], .sporsmal[data-type="trinn"]').forEach((boks) => {
    const id = boks.dataset.id;
    const valg = { skala: ["1", "2", "3", "4", "5"], nivaa: ["Må", "Bør", "Ikke nødvendig"],
      trinn: ["1", "2", "3", "4", "5", "6", "7", "8"] }[boks.dataset.type];
    const liste = boks.querySelector("ul.kriterier");
    const grid = document.createElement("div");
    grid.className = "skala" + (boks.dataset.type === "nivaa" ? " nivaa" : "") + (boks.dataset.type === "trinn" ? " trinnvalg" : "");
    grid.setAttribute("role", "group");
    liste.querySelectorAll("li").forEach((li) => {
      const k = li.dataset.k;
      const rad = document.createElement("div");
      rad.className = "rad";
      const navn = document.createElement("div");
      navn.className = "krit";
      navn.innerHTML = li.innerHTML;
      const v = document.createElement("div");
      v.className = "valg";
      v.setAttribute("role", "radiogroup");
      v.setAttribute("aria-label", li.firstChild.textContent.trim());
      valg.forEach((verdi) => {
        const lab = document.createElement("label");
        const inp = document.createElement("input");
        inp.type = "radio";
        inp.name = `${id}__${k}`;
        inp.value = verdi;
        inp.dataset.krit = k;
        const sp = document.createElement("span");
        sp.textContent = verdi;
        lab.append(inp, sp);
        // klikk på valgt verdi igjen fjerner valget
        inp.addEventListener("click", () => {
          if (inp.dataset.var === "1") { inp.checked = false; inp.dataset.var = "0"; lagreSide(); }
          else { boks.querySelectorAll(`input[name="${inp.name}"]`).forEach((x) => (x.dataset.var = "0")); inp.dataset.var = "1"; }
        });
        v.append(lab);
      });
      rad.append(navn, v);
      grid.append(rad);
    });
    liste.replaceWith(grid);
  });
}

// ---------- les og skriv sidens svar ----------
function sporsmalTekst(boks) {
  const el = boks.querySelector(":scope > label, :scope > .tittel");
  const kopi = el.cloneNode(true);
  kopi.querySelectorAll(".qnr").forEach((n) => n.remove());
  return kopi.textContent.trim();
}

function hentSvar() {
  const sideId = document.body.dataset.side;
  const side = SIDER.find((s) => s.id === sideId);
  const elementer = [];
  document.querySelectorAll(".sporsmal").forEach((boks) => {
    const type = boks.dataset.type;
    const post = { id: boks.dataset.id, type, sporsmal: sporsmalTekst(boks) };
    if (type === "tekst") {
      post.verdi = boks.querySelector("textarea").value.trim();
    } else {
      post.verdi = [];
      boks.querySelectorAll(".rad").forEach((rad) => {
        const valgt = rad.querySelector("input:checked");
        const krit = rad.querySelector(".krit").firstChild.textContent.trim();
        post.verdi.push({ k: rad.querySelector("input").dataset.krit, kriterium: krit, verdi: valgt ? valgt.value : "" });
      });
      if (type === "skala") post.skala = "1 = lite viktig, 5 = avgjørende";
    }
    elementer.push(post);
  });
  return { side: sideId, nr: side.nr, tittel: side.tittel, oppdatert: new Date().toISOString(), elementer };
}

function erBesvart(post) {
  return post.type === "tekst" ? post.verdi.length > 0 : post.verdi.some((r) => r.verdi);
}

function lagreSide() {
  skriv(document.body.dataset.side, hentSvar());
  oppdaterTeller();
}

function fyllInnSide() {
  const lagret = les(document.body.dataset.side);
  if (!lagret) return;
  lagret.elementer.forEach((post) => {
    const boks = document.querySelector(`.sporsmal[data-id="${post.id}"]`);
    if (!boks) return;
    if (post.type === "tekst") boks.querySelector("textarea").value = post.verdi;
    else post.verdi.forEach((r) => {
      if (!r.verdi) return;
      const inp = boks.querySelector(`input[data-krit="${r.k}"][value="${r.verdi}"]`);
      if (inp) { inp.checked = true; inp.dataset.var = "1"; }
    });
  });
}

// ---------- avsender ----------
function hentAvsender() {
  const f = (id) => document.getElementById(id);
  if (!f("navn")) return les("avsender") || {};
  return { navn: f("navn").value.trim(), rolle: f("rolle").value.trim(), sitat: f("sitat").checked };
}
function fyllInnAvsender() {
  const a = les("avsender");
  if (!a || !document.getElementById("navn")) return;
  document.getElementById("navn").value = a.navn || "";
  document.getElementById("rolle").value = a.rolle || "";
  document.getElementById("sitat").checked = !!a.sitat;
}

// ---------- markdown ----------
function lagMarkdown() {
  const a = hentAvsender();
  const dato = new Date().toLocaleDateString("nb-NO", { day: "numeric", month: "long", year: "numeric" });
  const ut = [];
  ut.push("# Innspill til KI-strategien for SSB", "");
  ut.push(`**Fra:** ${a.navn || "_ikke oppgitt_"}${a.rolle ? ", " + a.rolle : ""}  `);
  ut.push(`**Dato:** ${dato}  `);
  ut.push(`**Sitering:** ${a.sitat ? "Kan siteres med navn" : "Ønsker ikke å bli sitert med navn"}`, "");
  let noe = false;
  SIDER.forEach((s) => {
    const data = les(s.id);
    ut.push(`## ${s.nr} · ${s.tittel}`, "");
    const besvart = data ? data.elementer.filter(erBesvart) : [];
    if (!besvart.length) { ut.push("_Ingen innspill på denne delen._", ""); return; }
    noe = true;
    data.elementer.forEach((post, i) => {
      if (!erBesvart(post)) return;
      ut.push(`### ${i + 1}. ${post.sporsmal}`, "");
      if (post.type === "tekst") {
        ut.push(post.verdi, "");
      } else {
        const hode = { skala: "Vekt (1–5)", nivaa: "Krav før drift", trinn: "Trinn på KI-trappen (1–8)" }[post.type];
        ut.push(`| Kriterium | ${hode} |`, "|---|---|");
        post.verdi.filter((r) => r.verdi).forEach((r) => ut.push(`| ${r.kriterium} | ${r.verdi} |`));
        if (post.type === "skala") ut.push("", "_1 = lite viktig, 5 = avgjørende_");
        ut.push("");
      }
    });
  });
  return { tekst: ut.join("\n").trim() + "\n", noe };
}

// ---------- knapper ----------
function melding(t) {
  const m = document.getElementById("melding");
  if (m) m.textContent = t;
}

async function kopier(tekst) {
  try { await navigator.clipboard.writeText(tekst); return true; }
  catch (e) {
    const ta = document.querySelector("#utdata textarea");
    ta.focus(); ta.select();
    try { return document.execCommand("copy"); } catch (e2) { return false; }
  }
}

function kobleKnapper() {
  const lag = document.getElementById("lag");
  if (!lag) return;
  const utdata = document.getElementById("utdata");
  const felt = utdata.querySelector("textarea");

  lag.addEventListener("click", () => {
    if (document.body.dataset.side) lagreSide();
    skriv("avsender", hentAvsender());
    const md = lagMarkdown();
    felt.value = md.tekst;
    utdata.classList.add("vis");
    melding(md.noe ? "Her er alle innspillene dine samlet. Kopier, last ned eller send dem." :
      "Du har ikke svart på noe ennå, men du kan likevel se formatet.");
    utdata.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.getElementById("kopier").addEventListener("click", async () => {
    melding((await kopier(felt.value)) ? "Kopiert. Lim det inn i en e-post eller en melding til Thomas." :
      "Klarte ikke å kopiere automatisk. Merk teksten og kopier den selv.");
  });

  document.getElementById("last-ned").addEventListener("click", () => {
    const a = hentAvsender();
    const navn = (a.navn || "innspill").toLowerCase().replace(/[^a-z0-9æøå]+/g, "-").replace(/^-|-$/g, "");
    const blob = new Blob([felt.value], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const lenke = document.createElement("a");
    lenke.href = url;
    lenke.download = `ki-strategi-innspill-${navn || "innspill"}.md`;
    document.body.append(lenke);
    lenke.click();
    lenke.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    melding("Lastet ned. Legg filen ved i en e-post til Thomas.");
  });

  document.getElementById("epost").addEventListener("click", async () => {
    const tekst = felt.value;
    let kropp = tekst;
    if (tekst.length > 1500) {
      await kopier(tekst);
      kropp = "Innspillene mine er kopiert til utklippstavlen. Lim dem inn her (Ctrl+V / Cmd+V):\n\n";
      melding("Innspillet var for langt for en e-postlenke, så det er kopiert. Lim det inn i e-posten som åpnes.");
    }
    window.location.href = `mailto:${MOTTAKER}?subject=${encodeURIComponent(EMNE)}&body=${encodeURIComponent(kropp)}`;
  });

  const tom = document.getElementById("tom");
  let bekreft = false;
  tom.addEventListener("click", () => {
    if (!bekreft) {
      bekreft = true;
      tom.textContent = "Klikk igjen for å slette alle svarene dine";
      setTimeout(() => { bekreft = false; tom.textContent = "Slett mine svar"; }, 4000);
      return;
    }
    SIDER.forEach((s) => slett(s.id));
    slett("avsender");
    location.reload();
  });
}

// ---------- status på forsiden og teller på sidene ----------
function oppdaterTeller() {
  const t = document.getElementById("teller");
  if (!t) return;
  const d = hentSvar();
  const n = d.elementer.filter(erBesvart).length;
  t.textContent = n ? `${n} av ${d.elementer.length} spørsmål besvart · lagret i denne nettleseren` : "";
}

function visStatus() {
  SIDER.forEach((s) => {
    const el = document.querySelector(`.status[data-side="${s.id}"]`);
    if (!el) return;
    const d = les(s.id);
    if (!d) return;
    const n = d.elementer.filter(erBesvart).length;
    el.textContent = n ? `${n} av ${d.elementer.length} besvart` : "";
  });
}

// ---------- oppstart ----------
document.addEventListener("DOMContentLoaded", () => {
  byggSkalaer();
  if (document.body.dataset.side) {
    fyllInnSide();
    document.querySelectorAll(".sporsmal textarea").forEach((t) => t.addEventListener("input", lagreSide));
    document.querySelectorAll(".sporsmal input[type=radio]").forEach((r) => r.addEventListener("change", lagreSide));
    oppdaterTeller();
  }
  fyllInnAvsender();
  ["navn", "rolle", "sitat"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(el.type === "checkbox" ? "change" : "input", () => skriv("avsender", hentAvsender()));
  });
  visStatus();
  kobleKnapper();
  if (!lagringVirker) melding("Nettleseren din lagrer ikke svar mellom sidene. Lag markdown før du går videre.");
});
