# LetterDrafter v2.2 — EPC Contract Reply Engine
### 100% Local · Ollama LLM · No Paid API · FIDIC Yellow Book 1999

---

## What's new in v2.2

- **FIDIC Clause RAG** — Local retrieval over the full FIDIC YB 1999 clause map (~167 sub-clauses). Before each draft, the app pulls verbatim text for cited clauses **plus** semantically-relevant clauses you may have overlooked, and tells the model "cite only from these references". Eliminates hallucinated clause wording — the most legally dangerous failure mode.
- New header button **📚 Clauses** opens the indexer, where you can (a) build the embedding index in 30–60 sec, and (b) optionally paste your licensed verbatim FIDIC text per clause for an additional quality boost. All data stays in browser localStorage.

## What was new in v2.1

- **3-stage drafting pipeline** (Outline → Draft → Tighten) — simulates the internal reasoning frontier models do natively
- **Stance-specific instruction blocks** — every reply stance triggers tailored drafting directives
- **One-shot FIDIC exemplar** baked into the drafting prompt
- **Deterministic post-draft validator** — checks Sub-Clause coverage, paragraph sequence, banned phrases, rights-reservation, etc., and feeds findings into the Final stage for auto-correction
- **Explicit `num_ctx: 8192`** — fixes silent truncation of long letters
- **`format: "json"`** for JSON stages — grammar-constrained decoding, near-zero parse failures
- **`keep_alive: "30m"`** — models stay in VRAM between stages, no reload pauses
- **Lower-temperature finalize pass** (temp 0.15) — polish without invention
- **Recommended new primary model:** `qwen2.5:14b-instruct-q5_K_M` (much stronger formal-prose writer than `llama3.1:8b`)

See `UPGRADE_NOTES.md` for full details and the recommended next upgrade (FIDIC clause RAG).

---

## Quick Start

### Prerequisites
1. **Ollama** must be installed and running: https://ollama.com/download
2. At least two models must be pulled (see below)
3. A modern browser: Chrome or Edge recommended

### Step 1 — Pull recommended models
```bash
ollama pull qwen2.5:14b-instruct-q5_K_M    # primary drafter (recommended)
ollama pull qwen2.5-coder:7b               # JSON stages
```
If you have 24GB+ VRAM, also try:
```bash
ollama pull qwen2.5:32b-instruct-q4_K_M
ollama pull mistral-small:24b-instruct
```
The old defaults (`llama3.1:latest` + `qwen2.5-coder:7b`) still work — just lower quality.

### Step 2 — Start Ollama with CORS enabled
**Windows (PowerShell):**
```powershell
$env:OLLAMA_ORIGINS="*"; ollama serve
```
**macOS / Linux:**
```bash
OLLAMA_ORIGINS="*" ollama serve
```

### Step 3 — Open the App
Double-click `index.html` → opens in Chrome/Edge.
The green **"● Ollama connected"** indicator confirms it's working.
Click ⚙ Settings to pick your primary model.

---

## File Structure

```
Letterdrafter/
├── index.html              Main app (single-page, no build step)
├── rag-index.html          FIDIC clause indexer (build embeddings, paste verbatim)
├── README.md               This file
├── UPGRADE_NOTES.md        v2.1 + v2.2 change log + tuning guide
├── css/
│   └── style.css           Stylesheet (dark industrial theme)
└── js/
    ├── pdfExtract.js       PDF text extraction (pdf.js via CDN)
    ├── prompts.js          Prompt templates + 3-stage pipeline + validator
    ├── api.js              Ollama wrapper with num_ctx, json mode, keep_alive
    ├── fidicClauses.js     FIDIC YB 1999 clause map (titles + summaries)
    ├── ragStore.js         Local embeddings + cosine retrieval (localStorage)
    ├── ui.js               Analysis cards, review panels, downloads
    └── app.js              6-step orchestrator + 3-stage drafting + RAG injection
```

---

## First-Run Setup for RAG (one time, ~2 minutes)

1. Confirm `nomic-embed-text` is pulled:
   ```bash
   ollama pull nomic-embed-text
   ```
2. Open `index.html`, click **📚 Clauses** in the top-right header.
3. Click **Build / Rebuild Index**. Watch the progress bar — embedding all ~167 sub-clauses takes 30–60 seconds.
4. Done. The main app header now shows "📚 RAG: 167 clauses" in green. Every draft from now on uses RAG automatically.

### Optional but powerful — paste your licensed verbatim FIDIC text
On the Clauses page, for any clause you cite often (8.4, 13.7, 13.8, 20.1, 20.4, 3.5, 17.6, …), paste your licensed verbatim FIDIC YB 1999 sub-clause text into the textarea. Click **Build / Rebuild Index** again. The model will now quote your exact licensed wording instead of paraphrasing.

**Privacy:** All verbatim text and embeddings live in your browser's localStorage. Nothing is uploaded.

---

## Recommended Model Assignment

| Stage | Model Used | Why |
|-------|-----------|-----|
| Step 2: Analyse | `qwen2.5-coder:7b` (JSON mode) | Best JSON accuracy from local models |
| Step 3: Checklist | `qwen2.5-coder:7b` (JSON mode) | Structured field generation |
| Step 4a: Outline | Primary model | JSON paragraph plan |
| Step 4b: Draft | Primary model | First-pass prose |
| Step 4c: Tighten | Primary model (temp 0.2) | Compress, sharpen, de-hedge |
| Step 5: Review | `qwen2.5-coder:7b` (JSON mode) | Reliable structured output |
| Step 6: Finalize | Primary model (temp 0.15) | Low-temp polish, incorporates validator findings |

---

## Suggested Models — Suitability Guide

| Model | Use For | Notes |
|-------|---------|-------|
| `qwen2.5:14b-instruct-q5_K_M` | ✅ **Recommended primary** | Best writer in 11–15GB range |
| `qwen2.5:32b-instruct-q4_K_M` | ✅ Best primary if 20GB+ VRAM | Near-Sonnet on formal writing |
| `mistral-small:24b-instruct` | ✅ Excellent alternative | Great formal/contractual register |
| `llama3.3:70b-instruct-q4_K_M` | ✅ Top tier (40GB+ VRAM) | Closest to GPT-4 class |
| `qwen2.5-coder:7b` | ✅ **Recommended JSON model** | Best structured output |
| `llama3.1:latest` | ⚠ Legacy | Works but noticeably weaker prose |
| `deepseek-r1:14b` | ⚠ Heavy reasoning | Excellent but slow |
| `gpt-oss:20b-cloud` | ✅ Cloud alternative | If your Ollama install supports it |
| `nomic-embed-text` | ❌ Not for drafting | Embedding model only |

---

## The 6-Step Workflow

| Step | What Happens | Avg Time (qwen2.5:14b) |
|------|-------------|---------|
| **1 Upload** | Drop incoming PDF; optionally add previous letters | Instant |
| **2 Analyse** | Extracts: parties, refs, sub-clauses, deadlines, risks | 30–60 sec |
| **3 Inputs** | AI checklist + standard fields | 20–40 sec |
| **4 Draft** | Outline → Draft → Tighten (3 LLM calls) + validator | 120–180 sec |
| **5 Review** | FIDIC compliance, red flags, validator findings shown | 30–60 sec |
| **6 Output** | Low-temp polish + validator-driven auto-fix; download | 60–120 sec |

Total: ~5–8 minutes per letter. Slower than v2.0 but much higher quality.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `● Ollama not reachable` | Restart Ollama with `OLLAMA_ORIGINS=*` |
| Step 4 slow | Switch to a smaller primary model (`qwen2.5:7b-instruct`) or raise timeout in `api.js` (`OLLAMA_DEFAULTS.timeout`) |
| Tighten pass making letter worse | Edit the draft manually then click "Submit for Contractual Review" — the tighten pass is auto-skipped if it shrinks the text by >50% |
| Validator flagging too much | Inspect findings via browser console (`APP.validatorFindings`) — they're informational, the Final stage attempts to fix them |
| Out of memory | Use a smaller-quant model: `qwen2.5:14b-instruct-q4_K_M` instead of `q5_K_M` |

---

## Cost: ₹0.00 per letter. Forever.

*Built for L&T MAHSR-T3 Contracts & Commercial Team*
*Version 2.1 · Quality-tuned Ollama Edition · April 2026*
