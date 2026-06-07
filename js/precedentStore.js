/**
 * precedentStore.js — LetterDrafter v2.3
 *
 * Local RAG over your own previously-drafted contractual letters.
 * Architecture mirrors ragStore.js (FIDIC clauses) but for free-text letters.
 *
 * Embeddings via Ollama nomic-embed-text.
 * Vectors + text stored in localStorage (key: ld_precedent_store_v1).
 * All data stays local — nothing uploaded.
 *
 * Public API:
 *   PREC.count()
 *   PREC.list()
 *   PREC.add({ title, text, stance, subClauses, date })  → id
 *   PREC.remove(id)
 *   PREC.buildEmbedding(id)           — embed a single entry
 *   PREC.buildAllMissing(onProgress)  — embed all unembedded entries
 *   PREC.retrieve(query, opts)        → top-k entries
 *   PREC.retrieveForDraft({ analysis, userInputs, k })
 *   PREC.formatForPrompt(entries)     → string for prompt injection
 *   PREC.clear()
 */

const PREC_LS_KEY  = 'ld_precedent_store_v1';
const PREC_MAX_INJ = 2000; // max chars per precedent injected into prompt

function _precLoad() {
  try { return JSON.parse(localStorage.getItem(PREC_LS_KEY) || '[]'); }
  catch { return []; }
}
function _precSave(entries) {
  localStorage.setItem(PREC_LS_KEY, JSON.stringify(entries));
}
function _precBaseUrl() {
  return (typeof getOllamaConfig === 'function')
    ? getOllamaConfig().baseUrl
    : 'http://localhost:11434';
}
function _precEmbedModel() {
  return (typeof getOllamaConfig === 'function')
    ? (getOllamaConfig().embeddingModel || 'nomic-embed-text')
    : 'nomic-embed-text';
}

async function _precEmbed(text) {
  const res = await fetch(`${_precBaseUrl()}/api/embeddings`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ model: _precEmbedModel(), prompt: text }),
  });
  if (!res.ok) throw new Error(`Embedding HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.embedding)) throw new Error('No embedding returned');
  return data.embedding;
}

function _precCosine(a, b) {
  let dot=0, na=0, nb=0;
  const n = Math.min(a.length, b.length);
  for (let i=0; i<n; i++) { dot+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; }
  return dot / (Math.sqrt(na)*Math.sqrt(nb) + 1e-12);
}

function _uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

const PREC = {
  count() { return _precLoad().length; },

  list() {
    return _precLoad().map(e => ({
      id:         e.id,
      title:      e.title,
      stance:     e.stance,
      subClauses: e.subClauses,
      date:       e.date,
      hasEmbedding: !!e.embedding,
      textPreview: (e.text || '').slice(0, 120) + '…',
    }));
  },

  /**
   * Add a precedent letter.
   * @param {object} p — { title, text, stance, subClauses[], date }
   * @returns {string} id
   */
  add(p) {
    const entries = _precLoad();
    const id = _uid();
    entries.push({
      id,
      title:      p.title      || 'Untitled',
      text:       (p.text      || '').trim(),
      stance:     p.stance     || '',
      subClauses: p.subClauses || [],
      date:       p.date       || new Date().toISOString().split('T')[0],
      embedding:  null,
      addedAt:    new Date().toISOString(),
    });
    _precSave(entries);
    return id;
  },

  remove(id) {
    _precSave(_precLoad().filter(e => e.id !== id));
  },

  /** Embed a single entry by id. */
  async buildEmbedding(id) {
    const entries = _precLoad();
    const idx = entries.findIndex(e => e.id === id);
    if (idx === -1) throw new Error(`Precedent ${id} not found`);
    const e = entries[idx];
    const embedText = `${e.title}\nStance: ${e.stance}\nSub-Clauses: ${(e.subClauses||[]).join(', ')}\n\n${e.text.slice(0, 3000)}`;
    e.embedding = await _precEmbed(embedText);
    _precSave(entries);
  },

  /** Embed all entries that don't yet have an embedding. */
  async buildAllMissing(onProgress) {
    const entries = _precLoad();
    const needsEmbed = entries.filter(e => !e.embedding);
    for (let i=0; i<needsEmbed.length; i++) {
      await this.buildEmbedding(needsEmbed[i].id);
      if (onProgress) onProgress({ done: i+1, total: needsEmbed.length, title: needsEmbed[i].title });
    }
    return needsEmbed.length;
  },

  /** Semantic retrieval. */
  async retrieve(query, { k=3 } = {}) {
    const entries = _precLoad().filter(e => e.embedding);
    if (!entries.length) return [];
    const qVec = await _precEmbed(query);
    const scored = entries.map(e => ({
      id:         e.id,
      title:      e.title,
      stance:     e.stance,
      subClauses: e.subClauses,
      text:       e.text,
      score:      _precCosine(qVec, e.embedding),
    }));
    scored.sort((a,b) => b.score - a.score);
    return scored.slice(0, k);
  },

  /**
   * Retrieve best-matching precedents for a draft situation.
   * Combines: stance exact-match boost + semantic similarity.
   */
  async retrieveForDraft({ analysis, userInputs, k=2 }) {
    const a  = analysis    || {};
    const u  = userInputs  || {};
    const query = [
      u.stance     || '',
      a.subject    || '',
      u.facts      || '',
      (u.subclauses|| ''),
    ].filter(Boolean).join(' ').slice(0, 2000);

    if (!query.trim()) return [];

    try {
      const results = await this.retrieve(query, { k: k * 2 });
      // Boost exact stance matches
      const boosted = results.map(r => ({
        ...r,
        score: r.stance === u.stance ? r.score + 0.15 : r.score,
      }));
      boosted.sort((a,b) => b.score - a.score);
      return boosted.slice(0, k);
    } catch (e) {
      console.warn('[PREC] retrieval failed:', e);
      return [];
    }
  },

  /** Format retrieved precedents for injection into a drafting prompt. */
  formatForPrompt(entries) {
    if (!entries || !entries.length) return '';
    const blocks = entries.map(e => {
      const excerpt = (e.text || '').slice(0, PREC_MAX_INJ);
      return `--- PRECEDENT: "${e.title}" (Stance: ${e.stance}) ---\n${excerpt}${e.text.length > PREC_MAX_INJ ? '\n[... excerpt]' : ''}`;
    });
    return blocks.join('\n\n');
  },

  clear() { localStorage.removeItem(PREC_LS_KEY); },
};
