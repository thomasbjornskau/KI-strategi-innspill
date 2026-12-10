# KI-strategi-innspill

Innspillssider til KI-strategien for SSB, som skrives i masterstudiet *KI og teknologistrategi* ved NHH.

Sidene ber referansepersoner om innspill på tre av strategiens fem deler:

| Side | Del | Modell |
|---|---|---|
| `muligheter.html` | 1 · Analyse av muligheter og modenhet | KI-kartet og KI-trappen |
| `prioritering.html` | 2 · Prioriterte initiativer | mulig · ønskelig · prioritert |
| `implementering.html` | 3 · Fra pilot til drift | KI-sandkassen og beslutningsporten |

`index.html` er forsiden, med kortfilmen og de to nøkkelspørsmålene.

## Slik virker innspillene

- Svarene lagres bare i den enkeltes nettleser (`localStorage`) mens de arbeider. Ingenting sendes automatisk, og det finnes ingen server.
- Knappen «Lag innspill i markdown» samler svarene fra alle tre sidene i én tekst. Teksten kan kopieres, lastes ned som `.md` eller sendes på e-post.
- Svarene følger nettleseren. Hvis noen bytter maskin eller nettleser underveis, må de lage markdown før de bytter.

## Før publisering

Sett inn e-postadressen til mottakeren øverst i `assets/app.js`:

```js
const MOTTAKER = "fornavn.etternavn@ssb.no";
```

Uten adresse åpner «Send på e-post» en ny e-post uten mottaker.

## Publisering

GitHub Pages fra `main`, rotmappen. Ingen byggesteg.

## Innhold

- `assets/style.css` – typografi og oppsett (ET Book, papirhvit, én mørkerød aksent)
- `assets/app.js` – lagring, vurderingsskalaer og markdown
- `assets/fonts/` – ET Book (MIT-lisens, se `ET-BOOK-LICENSE`)
- `assets/film.mp4` – kortfilmen til referansegruppen

Spørsmålene står direkte i HTML-filene. Et nytt fritekstspørsmål legges til slik:

```html
<div class="sporsmal" data-id="m6" data-type="tekst">
  <label for="m6"><span class="qnr">6</span>Spørsmålet</label>
  <textarea id="m6" rows="4"></textarea>
</div>
```

`data-id` må være unik på siden. Vurderingsskalaer bruker `data-type="skala"` (1–5) eller `data-type="nivaa"` (må / bør / ikke nødvendig) med en `<ul class="kriterier">` der hvert `<li data-k="...">` er et kriterium.
