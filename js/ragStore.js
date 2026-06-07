/**
 * ragStore.js — LetterDrafter v2.5
 *
 * EMBEDDING BACKEND PRIORITY:
 *   1. Gemini text-embedding-004  (free, cloud, no Ollama needed)
 *   2. Ollama nomic-embed-text    (local fallback)
 *
 * The backend used to BUILD the index is stored in the store object.
 * RETRIEVE uses the SAME backend that built the store — so embeddings
 * remain in the same vector space.
 *
 * Fixes:
 *  - Web / Netlify: RAG now builds and queries fully via Gemini API
 *  - Chunking to avoid embedding context overflow
 *  - Multi-chunk embedding with averaging
 *  - Graceful fallback and failure handling
 */

const RAG_LS_KEY     = 'ld_fidic_embeddings_v3';
const RAG_LS_KEY_OLD = 'ld_fidic_embeddings_v2'; // legacy — auto-migrate

// Migrate v2 (Ollama-only) index into v3 format on first load
(function _migrateV2toV3() {
  try {
    if (!localStorage.getItem(RAG_LS_KEY) && localStorage.getItem(RAG_LS_KEY_OLD)) {
      const old = JSON.parse(localStorage.getItem(RAG_LS_KEY_OLD));
      if (old && Array.isArray(old.entries) && old.entries.length) {
        old.backend = old.backend || 'ollama'; // tag so retrieve() knows which backend
        localStorage.setItem(RAG_LS_KEY, JSON.stringify(old));
        console.info('[RAG] Migrated v2 index → v3 format');
      }
      localStorage.removeItem(RAG_LS_KEY_OLD);
    }
  } catch (e) { console.warn('[RAG] v2→v3 migration failed:', e.message); }
})();

const RAG_DEFAULTS = {
  ollamaEmbeddingModel: 'nomic-embed-text',
  geminiEmbeddingModel: 'text-embedding-004',
};

/* ═══════════════════════════════════════════════════════════════
   BACKEND DETECTION
   ═══════════════════════════════════════════════════════════════ */

/**
 * Returns the best available embedding backend descriptor.
 * Priority: Gemini > Ollama.
 */
function _getEmbedBackend() {
  // Priority 1 — Gemini (works on web, cloud, free)
  const gem = (typeof getGeminiConfig === 'function') ? getGeminiConfig() : {};
  if (gem.apiKey && gem.enabled !== false) {
    return { type: 'gemini', apiKey: gem.apiKey, model: RAG_DEFAULTS.geminiEmbeddingModel };
  }

  // Priority 2 — Ollama (local only)
  const ollama = (typeof getOllamaConfig === 'function')
    ? getOllamaConfig()
    : { baseUrl: 'http://localhost:11434' };
  const stored  = localStorage.getItem('ld_rag_config');
  const ragCfg  = stored ? JSON.parse(stored) : {};
  return {
    type:    'ollama',
    baseUrl: ollama.baseUrl,
    model:   ragCfg.ollamaEmbeddingModel || RAG_DEFAULTS.ollamaEmbeddingModel,
  };
}

function _saveRagCfg(cfg) {
  localStorage.setItem('ld_rag_config', JSON.stringify(cfg));
}

/* ═══════════════════════════════════════════════════════════════
   STORAGE
   ═══════════════════════════════════════════════════════════════ */

function _loadStore() {
  try {
    const raw = localStorage.getItem(RAG_LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function _saveStore(store) {
  localStorage.setItem(RAG_LS_KEY, JSON.stringify(store));
}

/* ═══════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════ */

function _chunkText(text, maxChars = 1500) {
  if (!text) return [];
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + maxChars));
    i += maxChars;
  }
  return chunks;
}

function _buildEmbedText(clause) {
  const v = (clause.verbatim || '').trim();
  return v
    ? `Clause ${clause.id}: ${clause.title}\n${v}`
    : `Clause ${clause.id}: ${clause.title}\n${clause.summary || ''}`;
}

function _averageVectors(vectors) {
  if (!vectors.length) return [];
  const dim = vectors[0].length;
  const avg = new Array(dim).fill(0);
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) avg[i] += v[i];
  }
  for (let i = 0; i < dim; i++) avg[i] /= vectors.length;
  return avg;
}

function _cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na  += a[i] * a[i];
    nb  += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-12);
}

/* ═══════════════════════════════════════════════════════════════
   EMBEDDING IMPLEMENTATIONS
   ═══════════════════════════════════════════════════════════════ */

/**
 * Gemini text-embedding-004
 * taskType: RETRIEVAL_DOCUMENT for indexing, RETRIEVAL_QUERY for queries
 */
async function _embedWithGemini(text, apiKey, taskType = 'RETRIEVAL_DOCUMENT') {
  const model = RAG_DEFAULTS.geminiEmbeddingModel;
  const url   = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`;

  const res = await fetch(url, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model:    `models/${model}`,
      content:  { parts: [{ text }] },
      taskType,
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Gemini embedding HTTP ${res.status}: ${t.slice(0, 200)}`);
  }

  const data = await res.json();
  if (!Array.isArray(data?.embedding?.values)) {
    throw new Error('Gemini embedding: no values in response');
  }
  return data.embedding.values; // float[], dim=768
}

/**
 * Ollama /api/embeddings (local fallback)
 */
async function _embedWithOllama(text, model, baseUrl) {
  const res = await fetch(`${baseUrl}/api/embeddings`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt: text }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Ollama embedding HTTP ${res.status}: ${t.slice(0, 200)}`);
  }

  const data = await res.json();
  if (!Array.isArray(data.embedding)) throw new Error('Ollama: no embedding returned');
  return data.embedding;
}

/**
 * Unified embed — dispatches to correct backend.
 * @param {string} text
 * @param {object} backend  — descriptor from _getEmbedBackend()
 * @param {boolean} isQuery — use RETRIEVAL_QUERY task type for Gemini
 */
async function _embed(text, backend, isQuery = false) {
  if (backend.type === 'gemini') {
    const taskType = isQuery ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT';
    return _embedWithGemini(text, backend.apiKey, taskType);
  }
  // Ollama
  return _embedWithOllama(text, backend.model, backend.baseUrl);
}

/* ═══════════════════════════════════════════════════════════════
   CORE RAG OBJECT
   ═══════════════════════════════════════════════════════════════ */

const RAG = {

  isReady() {
    const s = _loadStore();
    return !!(s && Array.isArray(s.entries) && s.entries.length);
  },

  status() {
    const s = _loadStore();
    // Infer backend from model name if backend field is missing (older index)
    let backend = s?.backend || null;
    if (!backend && s?.model) {
      backend = s.model.includes('embed') && !s.model.includes('nomic') && !s.model.includes('mxbai')
        ? 'gemini'
        : s.model === 'text-embedding-004' ? 'gemini' : 'ollama';
    }
    return {
      count:         s?.entries?.length || 0,
      model:         s?.model  || null,
      backend,
      builtAt:       s?.builtAt || null,
      verbatimCount: (s?.entries || []).filter(e => e.hasVerbatim).length,
    };
  },

  /**
   * Verify index integrity — call from browser console: RAG.verify()
   * Returns a summary of what's actually stored.
   */
  verify() {
    const s = _loadStore();
    if (!s) { console.warn('[RAG] No index found in localStorage'); return null; }
    const info = {
      key:      RAG_LS_KEY,
      backend:  s.backend  || '(not set)',
      model:    s.model    || '(not set)',
      builtAt:  s.builtAt  || '(not set)',
      entries:  s.entries?.length || 0,
      sampleId: s.entries?.[0]?.id || '(none)',
      embDim:   s.entries?.[0]?.embedding?.length || 0,
    };
    console.table(info);
    return info;
  },

  /**
   * Returns a human-readable label for what embedding backend will be used.
   */
  detectBackendLabel() {
    const b = _getEmbedBackend();
    if (b.type === 'gemini') return `✦ Gemini (${b.model}) — cloud, free`;
    return `● Ollama (${b.model}) — local`;
  },

  /**
   * Build or rebuild the FIDIC clause embedding index.
   *
   * @param {object} opts
   *   ollamaModel  — override Ollama model (only used if Ollama is the backend)
   *   onProgress   — ({ done, total, current }) => void
   *   force        — force rebuild even if already indexed
   */
  async buildIndex({ ollamaModel, onProgress, force } = {}) {

    if (typeof FIDIC_YB_1999_CLAUSES === 'undefined') {
      throw new Error('FIDIC_YB_1999_CLAUSES not loaded');
    }

    // Resolve backend (Gemini > Ollama)
    const backend = _getEmbedBackend();

    // Allow caller to override Ollama model
    if (backend.type === 'ollama' && ollamaModel) {
      backend.model = ollamaModel;
    }

    // Skip rebuild if same backend+model and same clause count
    if (!force && this.isReady()) {
      const s = _loadStore();
      const sameBackend = (backend.type === 'gemini')
        ? (s.backend === 'gemini')
        : (s.backend === 'ollama' && s.model === backend.model);
      if (sameBackend && s.entries.length === FIDIC_YB_1999_CLAUSES.length) {
        return s;
      }
    }

    const verbatimMap = JSON.parse(
      localStorage.getItem('ld_fidic_verbatim') || '{}'
    );

    const entries = [];
    const total   = FIDIC_YB_1999_CLAUSES.length;
    let   done    = 0;

    for (const clause of FIDIC_YB_1999_CLAUSES) {

      const merged = {
        ...clause,
        verbatim: verbatimMap[clause.id] || clause.verbatim || '',
      };

      const text   = _buildEmbedText(merged);
      const chunks = _chunkText(text, 1500);
      const vectors = [];

      for (const chunk of chunks) {
        try {
          const vec = await _embed(chunk, backend, false);
          vectors.push(vec);
        } catch (e) {
          console.warn(`[RAG] Chunk embed failed: Clause ${clause.id}`, e.message);
        }
      }

      if (!vectors.length) {
        console.warn(`[RAG] Skipping clause ${clause.id} — all chunks failed`);
        continue;
      }

      entries.push({
        id:         clause.id,
        title:      clause.title,
        summary:    clause.summary,
        verbatim:   merged.verbatim || '',
        hasVerbatim: !!merged.verbatim,
        embedding:  _averageVectors(vectors),
      });

      done++;
      if (onProgress) onProgress({ done, total, current: clause.id });
    }

    const store = {
      backend:  backend.type,
      model:    backend.type === 'gemini' ? RAG_DEFAULTS.geminiEmbeddingModel : backend.model,
      builtAt:  new Date().toISOString(),
      entries,
    };

    try {
      _saveStore(store);
    } catch {
      // Storage quota fallback — strip verbatim text from stored entries
      const lite = {
        ...store,
        entries: entries.map(e => ({ ...e, verbatim: '' })),
      };
      _saveStore(lite);
    }

    _saveRagCfg({ ollamaEmbeddingModel: backend.model });
    return store;
  },

  // ── Verbatim text management ──────────────────────────────────

  setVerbatim(id, text) {
    const map = JSON.parse(localStorage.getItem('ld_fidic_verbatim') || '{}');
    if (text && text.trim()) map[id] = text.trim();
    else delete map[id];
    localStorage.setItem('ld_fidic_verbatim', JSON.stringify(map));
  },

  getVerbatim(id) {
    const map = JSON.parse(localStorage.getItem('ld_fidic_verbatim') || '{}');
    return map[id] || '';
  },

  clearIndex() {
    localStorage.removeItem(RAG_LS_KEY);
  },

  // ── Semantic retrieval ────────────────────────────────────────

  /**
   * Embed a query and return top-k most similar clauses.
   * Uses the SAME backend that was used to build the store.
   */
  async retrieve(query, { k = 5 } = {}) {
    if (!this.isReady()) return [];

    const store = _loadStore();

    // Reconstruct the backend descriptor from store metadata
    let queryBackend;
    if (store.backend === 'gemini') {
      const gem = (typeof getGeminiConfig === 'function') ? getGeminiConfig() : {};
      if (!gem.apiKey) {
        console.warn('[RAG] Index was built with Gemini but no Gemini key is set — cannot retrieve');
        return [];
      }
      queryBackend = { type: 'gemini', apiKey: gem.apiKey, model: store.model };
    } else {
      // Ollama
      const ollama = (typeof getOllamaConfig === 'function')
        ? getOllamaConfig()
        : { baseUrl: 'http://localhost:11434' };
      queryBackend = { type: 'ollama', baseUrl: ollama.baseUrl, model: store.model };
    }

    const qVec = await _embed(query, queryBackend, true /* isQuery */);

    const scored = store.entries.map(e => ({
      id:       e.id,
      title:    e.title,
      summary:  e.summary,
      verbatim: e.verbatim || RAG.getVerbatim(e.id),
      score:    _cosine(qVec, e.embedding),
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, k);
  },

  // ── Draft-time retrieval (explicit + semantic) ────────────────

  async retrieveForDraft({ analysis, userInputs, k = 8 }) {
    const a   = analysis   || {};
    const u   = userInputs || {};
    const out = [];

    // Explicit clause lookups (no embedding needed)
    const explicit = new Set([
      ...extractClauseNumbers(u.subclauses || ''),
      ...extractClauseNumbers((a.subClausesInvoked || []).join(' ')),
      ...extractClauseNumbers(u.facts || ''),
    ]);

    for (const id of explicit) {
      const c = FIDIC_CLAUSE_INDEX[id];
      if (c) {
        out.push({
          id:       c.id,
          title:    c.title,
          summary:  c.summary,
          verbatim: RAG.getVerbatim(c.id) || c.verbatim || '',
          score:    1.0,
          source:   'explicit',
        });
      }
    }

    // Semantic top-up (only if index is ready)
    if (this.isReady()) {
      const semQuery = [
        a.subject || '',
        (a.keyPoints || []).join(' '),
        (a.requests  || []).join(' '),
        u.facts   || '',
        u.stance  || '',
      ].filter(Boolean).join('\n').slice(0, 1500);

      try {
        const sem = await this.retrieve(semQuery, { k: k * 2 });
        for (const r of sem) {
          if (!out.find(x => x.id === r.id)) {
            out.push({ ...r, source: 'semantic' });
          }
          if (out.length >= k) break;
        }
      } catch (e) {
        console.warn('[RAG] Semantic retrieval failed', e.message);
      }
    }

    return out.slice(0, k);
  },

  // ── Prompt formatter ──────────────────────────────────────────

  formatForPrompt(clauses) {
    if (!clauses || !clauses.length) return '';
    return clauses.map(c => {
      const body = c.verbatim || `[Summary] ${c.summary}`;
      return `--- Clause ${c.id}: ${c.title} ---\n${body}`;
    }).join('\n\n');
  },
};