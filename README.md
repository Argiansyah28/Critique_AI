# Critique AI — turning Indonesian product reviews into a repair backlog

Marketplace reviews in Indonesia are written in heavy slang: `bat nya boros bgt`, `seller fast respon`, `dus nya penyok`. Critique AI reads them, decides which product aspects each review actually talks about, scores the sentiment of each aspect separately, and rolls the result up into a short list of what a product team should fix first — with the original customer sentence attached as evidence.

## Link 
https://critique-ai-ska8.vercel.app/

**Live demo:** REPLACE_WITH_YOUR_VERCEL_URL

The demo ships with sample reviews already loaded, so you can browse it without uploading anything.

---

## Screenshots

| Summary | Per-aspect drill-down | Evaluation |
|---|---|---|
| ![Dashboard](docs/ringkasan.png) | ![Product detail](docs/produk.png) | ![Metrics](docs/evaluasi.png) |

---

## The problem

A star rating tells you a customer was unhappy. It does not tell you *what* to fix.

One review can praise the camera and complain about the battery in the same sentence, and a single overall sentiment score throws that away. Aggregating by star rating produces a number nobody can act on; aggregating by aspect produces a work item.

So the unit of analysis here is not the review. It is the **(aspect, sentiment) pair** extracted from the review, traced back to the exact words that justified it.

Eight aspects are tracked: battery, price, performance, camera, screen, delivery, packaging, and seller service.

---

## Results

Measured against 50 reviews whose labels were written by hand, covering single-aspect cases, multi-aspect cases where sentiment differs within one sentence, and reviews with no aspect at all (`bagus`, `ok sesuai pesanan`) that the system must leave empty.

| Metric | Score | What it measures |
|---|---|---|
| Macro F1 | REPLACE_WITH_YOUR_NUMBER | Aspect **and** sentiment both correct |
| Aspect detection F1 | REPLACE_WITH_YOUR_NUMBER | The aspect was found, ignoring sentiment |
| Sentiment accuracy | REPLACE_WITH_YOUR_NUMBER% | Correct sentiment, among aspects correctly detected |
| Latency p95 | REPLACE_WITH_YOUR_NUMBER s | Per request, batched at 10 reviews |

Anyone can reproduce these numbers: open `/evaluasi` and press **Jalankan evaluasi**. Every run is written to the database, so changing the prompt, the batch size, or the model produces a comparable row rather than an impression.

**Detection and sentiment are scored separately on purpose.** They fail for different reasons and need different fixes. A low detection score means the prompt's aspect definitions are too narrow — the model never learned that `dus penyok` belongs to packaging. A high detection score with low sentiment accuracy means the definitions are fine and the problem is polarity: negation (`gk jelek`), or reviews where the buyer complains and then concedes (`mahal tapi emang gk ada saingannya`). Collapsing both into one number hides which of the two is actually broken.

---

## How it works

```
CSV upload ──▶ ulasan table (raw, unanalysed)
                      │
                      ▼
            batch of 8 reviews
                      │
                      ▼
      LLM call with a fixed JSON schema
      enum-constrained aspect + sentiment
                      │
                      ▼
      validation layer: unknown aspects dropped,
      duplicates per review dropped, quote truncated
                      │
                      ▼
            aspek_ulasan table ──▶ SQL aggregation ──▶ dashboard
```

Four decisions worth explaining:

**Storage is separated from analysis.** Importing writes rows and returns immediately; analysis is a second pass over rows flagged `dianalisis = false`. Re-running the analysis after a prompt change does not require re-importing, and a failed batch never leaves a half-imported file behind.

**The model is called in batches and driven from the browser in a loop.** Each request handles 24 reviews and returns how many remain; the client keeps calling until the remainder is zero. This keeps every individual request inside the serverless time limit no matter how large the file is, and gives the user a real progress bar instead of a spinner.

**The schema is enforced twice.** The API is asked for JSON matching a schema whose aspect and sentiment fields are enums, and the response is then re-checked in code — unrecognised aspect names are discarded, a repeated aspect within one review is kept only once, and a review index outside the batch is ignored. Constrained decoding makes malformed output rare; it does not make it impossible, and the database should not be the place where that gets discovered.

**Every aggregate stays linked to its source.** The model is required to return a verbatim quote from the review, and that quote is what the dashboard shows underneath each complaint count. A number a product manager cannot trace back to a real customer sentence does not get acted on.

---

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Postgres on Neon · Gemini API

No ORM, no vector database, no agent framework. The workload is aggregation over a few thousand labelled rows, which is what SQL is for.

The interface is built mobile-first and tested from a 360px phone up to a 1440px display: the dashboard collapses from four columns to one, wide metric tables scroll horizontally instead of overflowing, and every interactive element keeps a visible keyboard focus ring. Motion is limited to a short entrance on the hero and is disabled entirely under `prefers-reduced-motion`.

---

## Running it locally

```bash
git clone REPLACE_WITH_YOUR_REPO_URL
cd critique-ai
npm install
cp .env.example .env.local     # then fill in the two values
npm run db                     # creates tables and loads the sample data
npm run dev
```

`.env.local` needs:

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon → your project → Connect → pooled connection string |
| `GOOGLE_API_KEY` | Google AI Studio → Get API key |
| `MODEL_ANALISIS` | Optional. Run `npm run model` to list what your key can reach |

Then open `http://localhost:3000/impor` and press **Analisis ulasan tertunda** to let the model read the sample reviews.

---

## Uploading your own data

`/impor` accepts a CSV with the columns `produk_id, teks, rating, tanggal, sumber`. Rows referencing an unknown `produk_id`, missing text, or a date that is not `YYYY-MM-DD` are rejected individually and reported by line number, so one bad row does not fail the whole file.

---

## Limits

- **The test set is small.** 50 hand-labelled reviews is enough to catch a broken prompt and to compare two models against each other. It is not enough to claim a production accuracy figure, and per-aspect scores for aspects appearing only twice should be read as directional.
- **Labelling is subjective at the edges.** `mahal tapi worth it` is a genuine disagreement about whether price is negative (it is expensive) or positive (the buyer accepts it). Cases like this set a ceiling on achievable F1 that no prompt change will lift.
- **Aspects are a fixed list.** A complaint falling outside the eight is silently dropped rather than surfaced as unknown. Clustering unmatched reviews into candidate new aspects is the obvious next step.
- **Sarcasm is not handled reliably**, which matters more in Indonesian marketplace reviews than the accuracy figure suggests.
- **No authentication.** Every visitor sees the same dataset — appropriate for a demo, not for real customer data.
