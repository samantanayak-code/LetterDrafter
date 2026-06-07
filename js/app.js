/**
 * app.js — LetterDrafter v2.4
 *
 * CHANGES:
 *  - Fast Mode (3-stage): Analyse → Direct Draft → Output
 *    Activated automatically when Gemini or Groq is available.
 *    Target: < 90 seconds end-to-end.
 *  - Slow Mode (5-stage): retained as Ollama fallback.
 *  - Backend status shown in header with active indicator.
 *  - Gemini settings wired into settings panel.
 *  - Groq enable bug fixed: key presence implies enabled.
 */

const APP = {
  primaryLetterText:   '',
  primaryFileName:     '',
  prevLetterTexts:     [],
  analysis:            null,
  checklistFields:     [],
  outline:             null,
  retrievedClauses:    [],
  retrievedPrecedents: [],
  draftText:           '',
  validatorFindings:   [],
  reviewData:          null,
  finalText:           '',
  activeBackend:       'ollama',
};

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const di = document.getElementById('inp-date');
  if (di) di.value = new Date().toISOString().split('T')[0];
  loadSettingsPanel();
  await updateConnectionStatus();
  updateRagStatus();
  updatePrecStatus();
  bindAll();
});

function updateRagStatus() {
  const el = document.getElementById('rag-status-indicator');
  if (!el || typeof RAG === 'undefined') return;
  const s = RAG.status();
  if (s.count > 0) {
    const backendTag = s.backend ? ` · ${s.backend}` : '';
    const verbatimTag = s.verbatimCount ? ` (${s.verbatimCount} verbatim)` : '';
    el.textContent = `📚 ${s.count} clauses${verbatimTag}${backendTag}`;
    el.style.color = 'var(--success)';
    el.title = `RAG index ready · Built via ${s.backend || '?'} · Click 📚 to manage`;
  } else {
    el.textContent = '📚 RAG not built';
    el.style.color = 'var(--gold)';
    el.title = 'FIDIC RAG index not built — click 📚 to open the index builder and build it with Gemini (free, ~3 min)';
  }
}

function updatePrecStatus() {
  const el = document.getElementById('prec-status-indicator');
  if (!el || typeof PREC === 'undefined') return;
  const total = PREC.count();
  const emb   = PREC.list().filter(p => p.hasEmbedding).length;
  el.textContent = total > 0 ? `📝 ${emb}/${total} precedents` : '📝 No precedents';
  el.style.color = emb > 0 ? 'var(--success)' : 'var(--text-muted)';
}

async function updateConnectionStatus() {
  // Ollama
  const olInd = document.getElementById('ollama-status-indicator');
  if (olInd) { olInd.textContent = '● Checking…'; olInd.style.color = 'var(--text-muted)'; }
  const olRes = await testOllamaConnection();
  if (olRes.ok) {
    if (olInd) { olInd.textContent = `● Ollama (${olRes.models.length})`; olInd.style.color = 'var(--success)'; }
    if (olRes.models.length) {
      const cfg = getOllamaConfig();
      populateModelSelect(document.getElementById('cfg-primary-model'), cfg.primaryModel, olRes.models);
      populateModelSelect(document.getElementById('cfg-json-model'), cfg.jsonModel, olRes.models);
    }
  } else {
    if (olInd) { olInd.textContent = '● Ollama off'; olInd.style.color = 'var(--danger)'; }
    document.getElementById('cors-fix-banner')?.classList.remove('hidden');
  }

  // Groq
  const gc = getGroqConfig();
  const gqInd = document.getElementById('groq-status-indicator');
  if (gqInd) {
    gqInd.textContent = gc.enabled && gc.apiKey ? '☁ Groq ON' : '☁ Groq OFF';
    gqInd.style.color = gc.enabled && gc.apiKey ? 'var(--accent-hover)' : 'var(--text-muted)';
  }

  // Gemini
  const gem = getGeminiConfig();
  const gmInd = document.getElementById('gemini-status-indicator');
  if (gmInd) {
    gmInd.textContent = gem.enabled && gem.apiKey ? '✦ Gemini ON' : '✦ Gemini OFF';
    gmInd.style.color = gem.enabled && gem.apiKey ? 'var(--gold)' : 'var(--text-muted)';
  }

  // Determine active backend and mode
  APP.activeBackend = getActiveBackend();
  const modeInd = document.getElementById('mode-indicator');
  if (modeInd) {
    if (APP.activeBackend === 'gemini') {
      modeInd.textContent = '⚡ Streaming (Gemini)';
      modeInd.style.color = 'var(--gold)';
    } else if (APP.activeBackend === 'groq') {
      modeInd.textContent = '⚡ Streaming (Groq)';
      modeInd.style.color = 'var(--accent-hover)';
    } else {
      modeInd.textContent = '🐢 Standard (Local)';
      modeInd.style.color = 'var(--text-muted)';
    }
  }
}

function bindAll() {
  const pz = document.getElementById('primary-upload-zone');
  const pi = document.getElementById('primary-pdf-input');
  pz.addEventListener('click', () => pi.click());
  pz.addEventListener('dragover',  e => { e.preventDefault(); pz.classList.add('drag-over'); });
  pz.addEventListener('dragleave', () => pz.classList.remove('drag-over'));
  pz.addEventListener('drop',      e => { e.preventDefault(); pz.classList.remove('drag-over'); if (e.dataTransfer.files[0]) handlePrimaryPdf(e.dataTransfer.files[0]); });
  pi.addEventListener('change',    e => { if (e.target.files[0]) handlePrimaryPdf(e.target.files[0]); });
  document.getElementById('add-prev-btn').addEventListener('click', () => document.getElementById('prev-pdf-input').click());
  document.getElementById('prev-pdf-input').addEventListener('change', async e => { for (const f of e.target.files) await handlePrevPdf(f); e.target.value = ''; });
  document.getElementById('cors-fix-dismiss')?.addEventListener('click', () => document.getElementById('cors-fix-banner').classList.add('hidden'));
  document.getElementById('analyse-btn').addEventListener('click', runAnalysis);
  document.getElementById('back-to-upload').addEventListener('click', () => showStep('upload'));
  document.getElementById('proceed-to-inputs').addEventListener('click', () => isFastMode() ? runFastDraft() : runChecklist());
  document.getElementById('toggle-raw-analysis').addEventListener('click', () => document.getElementById('raw-analysis-text').classList.toggle('hidden'));
  document.getElementById('back-to-analysis').addEventListener('click', () => showStep('analysis'));
  document.getElementById('generate-draft-btn').addEventListener('click', runDraftGeneration);
  document.getElementById('back-to-inputs').addEventListener('click', () => showStep('inputs'));
  document.getElementById('copy-draft-btn').addEventListener('click', () => copyToClipboard(document.getElementById('draft-letter-content').innerText));
  document.getElementById('review-draft-btn').addEventListener('click', runReview);
  document.getElementById('back-to-draft').addEventListener('click', () => showStep('draft'));
  document.getElementById('finalize-btn').addEventListener('click', runFinalize);
  document.getElementById('copy-final-btn').addEventListener('click', () => copyToClipboard(document.getElementById('final-letter-content').innerText));
  document.getElementById('download-html-btn').addEventListener('click', () => downloadAsHtml(APP.finalText, buildFilename()));
  document.getElementById('download-txt-btn').addEventListener('click', () => downloadAsTxt(APP.finalText, buildFilename()));
  document.getElementById('download-docx-btn')?.addEventListener('click', () => downloadAsDocx(APP.finalText, buildFilename()));
  document.getElementById('restart-btn').addEventListener('click', restartApp);
  document.getElementById('settings-btn').addEventListener('click', () => document.getElementById('settings-panel').classList.toggle('hidden'));
  document.getElementById('save-settings-btn').addEventListener('click', saveSettings);
  document.getElementById('test-connection-btn').addEventListener('click', testConnectionUI);
  document.getElementById('test-groq-btn')?.addEventListener('click', testGroqConnectionUI);
  document.getElementById('test-gemini-btn')?.addEventListener('click', testGeminiConnectionUI);
  document.getElementById('refresh-models-btn').addEventListener('click', refreshModelLists);
}

// ─────────────────────────────────────────────────────────────
// PDF HANDLERS
// ─────────────────────────────────────────────────────────────
async function handlePrimaryPdf(file) {
  try {
    showToast('Extracting PDF text…');
    const { text, pages, fileName } = await extractPdfText(file);
    APP.primaryLetterText = truncateForApi(text, 10000);
    APP.primaryFileName   = fileName;
    document.getElementById('primary-file-status').textContent =
      `✓ ${fileName} — ${pages} page(s), ${text.length.toLocaleString()} chars`;
    document.getElementById('primary-file-status').classList.remove('hidden');
    document.getElementById('analyse-btn').disabled = false;
    showToast('PDF loaded', 'success');

    // Auto-analyse trigger
    setTimeout(() => runAnalysis(), 500);
  } catch (err) { showToast(err.message, 'error'); console.error(err); }
}

async function handlePrevPdf(file) {
  try {
    const { text, fileName } = await extractPdfText(file);
    APP.prevLetterTexts.push(truncateForApi(text, 3000));
    const idx = APP.prevLetterTexts.length - 1;
    const tag = document.createElement('div');
    tag.className = 'prev-letter-tag';
    tag.innerHTML = `📎 ${fileName} <button onclick="removePrevLetter(${idx},this)">×</button>`;
    document.getElementById('prev-letters-list').appendChild(tag);
    showToast(`Loaded: ${fileName}`, 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

function removePrevLetter(idx, btn) { APP.prevLetterTexts[idx] = null; btn.parentElement.remove(); }

// ─────────────────────────────────────────────────────────────
// STAGE 1: ANALYSIS (both modes)
// ─────────────────────────────────────────────────────────────
async function runAnalysis() {
  // If called too early during auto-analyse, wait a bit
  if (!APP.primaryLetterText) {
    console.warn('runAnalysis: No text yet, retrying in 500ms...');
    setTimeout(() => runAnalysis(), 500);
    return;
  }
  showStep('analysis');
  setLoading('analysis', true);
  setLoadingText('analysis', `Analysing letter via ${APP.activeBackend}…`);
  try {
    const raw = await callClaude(
      analyzePrompt(APP.primaryLetterText, APP.prevLetterTexts.filter(Boolean)),
      2000, 'json'
    );
    APP.analysis = parseJsonResponse(raw);
    setLoading('analysis', false);
    document.getElementById('analysis-result').classList.remove('hidden');
    document.getElementById('raw-analysis-text').textContent = JSON.stringify(APP.analysis, null, 2);
    renderAnalysis(APP.analysis);

    // Show mode-appropriate button label
    const btn = document.getElementById('proceed-to-inputs');
    btn.textContent = isFastMode() ? 'Generate Reply Now →' : 'Build Reply Checklist →';
    btn.classList.remove('hidden');

    showToast('Analysis complete', 'success');
  } catch (err) {
    setLoading('analysis', false);
    handleLLMError(err, 'Analysis');
  }
}

// ─────────────────────────────────────────────────────────────
// FAST MODE — Step 2: Inputs (minimal) → Step 4: Direct Draft
// Cloud backend: Gemini/Groq. Single LLM call for the letter.
// ─────────────────────────────────────────────────────────────
async function runFastDraft() {
  // In fast mode, show a minimal input form inline without going to step 3
  showStep('inputs');
  document.getElementById('checklist-loading').classList.add('hidden');
  document.getElementById('checklist-form').classList.remove('hidden');
  document.getElementById('dynamic-checklist-fields').innerHTML = `
    <div style="background:var(--bg-card);border:1px solid var(--accent);border-radius:var(--radius);
      padding:0.75rem 1rem;margin-bottom:1rem;font-size:0.82rem;color:var(--accent-hover)">
      ⚡ <strong>Fast Mode active (${APP.activeBackend.toUpperCase()})</strong> — 
      Fill the form below and click Generate. The letter will be ready in ~20–30 seconds.
    </div>`;
  document.getElementById('generate-draft-btn').textContent = '⚡ Generate Letter →';
  document.getElementById('generate-draft-btn').classList.remove('hidden');
  prefillFromAnalysis();
}

async function runFastDraftGeneration(userInputs) {
  const backend = APP.activeBackend.toUpperCase();
  setLoadingText('draft', `⚡ Generating via ${backend}…`);

  // Parallel Retrieval Hack
  let ragText = '', precText = '';
  try {
    const [clauses, precs] = await Promise.all([
      (typeof RAG !== 'undefined' && RAG.isReady()) 
        ? RAG.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 5 }) 
        : Promise.resolve([]),
      (typeof PREC !== 'undefined')
        ? PREC.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 1 })
        : Promise.resolve([])
    ]);

    if (clauses.length) {
      const capped = clauses.map(c => ({ ...c, verbatim: (c.verbatim || '').slice(0, 400) }));
      ragText = RAG.formatForPrompt(capped);
    }
    
    if (precs.length) {
      APP.retrievedPrecedents = precs;
      precText = PREC.formatForPrompt(precs);
    }
  } catch (e) { console.warn('[Retrieval failed]', e.message); }

  // Single-pass draft with STREAMING
  const draftPrompt = fastDraftPrompt(APP.analysis, userInputs, ragText, precText);
  const el = document.getElementById('draft-letter-content');
  if (el) el.textContent = 'Preparing stream...';

  const result = await callClaude(draftPrompt, 2500, 'fast', (chunk, full) => {
    if (el) {
      el.textContent = full;
      // Scroll to bottom as it streams if needed
      if (el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
    }
  });

  if (!result || result.trim().length < 100) {
    throw new Error(`${backend} returned empty response.`);
  }

  return result.trim();
}

// ─────────────────────────────────────────────────────────────
// SLOW MODE — Outline → Draft → Tighten  (Ollama fallback)
// ─────────────────────────────────────────────────────────────
async function runSlowDraftGeneration(userInputs) {
  // Outline
  setLoadingText('draft', 'Stage 1/3 — Planning paragraph structure…');
  let outline = null;
  try {
    const raw = await callClaude(outlinePrompt(APP.analysis, userInputs), 900, 'outline');
    if (raw && raw.trim().length > 10) { outline = parseJsonResponse(raw); APP.outline = outline; }
  } catch (e) { console.warn('[Outline] failed:', e.message); }

  // RAG
  setLoadingText('draft', 'Stage 2/3 — Retrieving FIDIC clauses…');
  let ragText = '', precText = '';
  try {
    if (typeof RAG !== 'undefined') {
      const clauses = await RAG.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 5 });
      APP.retrievedClauses = clauses;
      const capped = clauses.map(c => ({ ...c, verbatim: (c.verbatim || '').slice(0, 350) }));
      ragText = RAG.formatForPrompt(capped);
    }
  } catch (e) { console.warn('[RAG]', e.message); }

  try {
    if (typeof PREC !== 'undefined') {
      const precs = await PREC.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 1 });
      APP.retrievedPrecedents = precs;
      precText = precs.length ? precs.map(p => `--- PRECEDENT: "${p.title}" ---\n${(p.text || '').slice(0, 600)}`).join('\n') : '';
    }
  } catch (e) { console.warn('[PREC]', e.message); }

  // Draft
  setLoadingText('draft', 'Stage 2/3 — Drafting letter…');
  const firstDraft = await callClaude(
    draftFromOutlinePrompt(APP.analysis, userInputs, outline, ragText, precText), 3000, 'text'
  );
  if (!firstDraft || firstDraft.trim().length < 80) throw new Error('Model returned empty draft. Check Ollama and try again.');

  // Tighten
  setLoadingText('draft', 'Stage 3/3 — Tightening prose…');
  let tightened = firstDraft;
  try {
    const t = await callClaude(tightenPrompt(firstDraft, userInputs), 3000, 'tighten');
    if (t && t.trim().length >= 120 && t.trim().length >= firstDraft.length * 0.55) tightened = t.trim();
  } catch (e) { console.warn('[Tighten] failed:', e.message); }

  return tightened;
}

// ─────────────────────────────────────────────────────────────
// UNIFIED DRAFT ENTRY POINT
// ─────────────────────────────────────────────────────────────
async function runDraftGeneration() {
  const userInputs = collectUserInputs();
  if (!userInputs.facts || userInputs.facts.length < 5) {
    showToast('Please enter Key Facts', 'error'); return;
  }
  showStep('draft');
  setLoading('draft', true);
  
  // Show result div immediately for streaming visibility
  document.getElementById('draft-result').classList.remove('hidden');
  renderLetterContent('draft-letter-content', 'Generating letter content...');

  try {
    let draft;
    if (isFastMode()) {
      draft = await runFastDraftGeneration(userInputs);
    } else {
      draft = await runSlowDraftGeneration(userInputs);
    }

    APP.draftText = draft;
    APP.validatorFindings = validateDraft(APP.draftText, userInputs, APP.analysis);

    setLoading('draft', false);
    document.getElementById('review-draft-btn').classList.remove('hidden');

    showToast(
      APP.validatorFindings.length === 0
        ? `Letter generated via ${APP.activeBackend.toUpperCase()} ✓`
        : `Letter generated — ${APP.validatorFindings.length} item(s) to check`,
      'success'
    );
  } catch (err) {
    setLoading('draft', false);
    handleLLMError(err, 'Draft generation');
  }
}

// Wire both entry points to the same function
async function runChecklist() {
  showStep('inputs');
  setLoading('inputs', true);
  try {
    const raw = await callClaude(checklistPrompt(APP.analysis), 1200, 'json');
    APP.checklistFields = parseJsonResponse(raw);
    setLoading('inputs', false);
    document.getElementById('checklist-form').classList.remove('hidden');
    renderChecklist(APP.checklistFields);
    document.getElementById('generate-draft-btn').classList.remove('hidden');
    prefillFromAnalysis();
    showToast('Checklist ready', 'success');
  } catch (err) {
    setLoading('inputs', false);
    document.getElementById('checklist-form').classList.remove('hidden');
    document.getElementById('generate-draft-btn').classList.remove('hidden');
    prefillFromAnalysis();
    showToast('Checklist unavailable — standard form loaded', 'error');
  }
}

// Alias so bindAll works for both modes
const runSlowDraft = runChecklist;

function prefillFromAnalysis() {
  if (!APP.analysis) return;
  const a = APP.analysis, el = id => document.getElementById(id);
  if (a.recipient?.organization && !el('inp-contractor').value) el('inp-contractor').value = a.recipient.organization;
  if (a.contract?.package && !el('inp-project').value) el('inp-project').value = a.contract.package;
  if (a.subClausesInvoked?.length && !el('inp-subclauses').value) el('inp-subclauses').value = a.subClausesInvoked.join(', ');
}

// ─────────────────────────────────────────────────────────────
// STAGES: REVIEW + FINALIZE
// ─────────────────────────────────────────────────────────────
async function runReview() {
  APP.draftText = document.getElementById('draft-letter-content').innerText;
  APP.validatorFindings = validateDraft(APP.draftText, collectUserInputs(), APP.analysis);
  showStep('review');
  setLoading('review', true);
  setLoadingText('review', `Reviewing via ${APP.activeBackend}…`);
  try {
    const raw = await callClaude(reviewPrompt(APP.analysis, collectUserInputs(), APP.draftText), 2000, 'json');
    APP.reviewData = parseJsonResponse(raw);
    if (APP.validatorFindings.length) {
      APP.reviewData.redFlags = APP.reviewData.redFlags || [];
      for (const f of APP.validatorFindings)
        APP.reviewData.redFlags.push({ severity: 'MEDIUM', issue: f, recommendation: 'Auto-corrected in Final stage.' });
    }
    setLoading('review', false);
    document.getElementById('review-result').classList.remove('hidden');
    renderReview(APP.reviewData);
    document.getElementById('finalize-btn').classList.remove('hidden');
    showToast('Review complete', 'success');
  } catch (err) {
    setLoading('review', false);
    APP.reviewData = { overallRating: 'ADEQUATE', overallAssessment: 'Review unavailable.', findings: [], redFlags: APP.validatorFindings.map(f => ({ severity: 'MEDIUM', issue: f, recommendation: 'Fix in Final stage.' })), suggestions: [], fidic_compliance: 'PARTIAL', fidic_notes: '', tone_assessment: '', missingElements: [] };
    document.getElementById('review-result').classList.remove('hidden');
    renderReview(APP.reviewData);
    document.getElementById('finalize-btn').classList.remove('hidden');
    showToast('Review AI failed — validator findings shown', 'error');
  }
}

async function runFinalize() {
  showStep('output');
  setLoading('output', true);
  setLoadingText('output', `Finalising via ${APP.activeBackend}…`);
  try {
    const userInputs = collectUserInputs();
    const precText   = (APP.retrievedPrecedents || []).length
      ? APP.retrievedPrecedents.map(p => `--- PRECEDENT: "${p.title}" ---\n${(p.text || '').slice(0, 600)}`).join('\n')
      : '';

    APP.finalText = await callClaude(
      finalizePrompt(APP.draftText, APP.reviewData, userInputs, APP.validatorFindings, precText),
      3000, 'finalize'
    );

    if (!APP.finalText || APP.finalText.trim().length < 80) {
      APP.finalText = APP.draftText;
      showToast('Finalize returned empty — draft used as final', 'error');
    } else {
      const finalIssues = validateDraft(APP.finalText, userInputs, APP.analysis);
      showToast(finalIssues.length === 0 ? 'Final letter ready ✓' : `Final letter ready — ${finalIssues.length} item(s) to check`, 'success');
    }

    setLoading('output', false);
    document.getElementById('final-result').classList.remove('hidden');
    renderLetterContent('final-letter-content', APP.finalText);

  } catch (err) {
    setLoading('output', false);
    APP.finalText = APP.draftText;
    document.getElementById('final-result').classList.remove('hidden');
    renderLetterContent('final-letter-content', APP.finalText);
    showToast('Finalize AI failed — draft used as final', 'error');
  }
}

// ─────────────────────────────────────────────────────────────
// SETTINGS — Ollama + Groq + Gemini
// ─────────────────────────────────────────────────────────────
const KNOWN_MODELS = ['llama3.1:latest','qwen2.5:14b-instruct-q5_K_M','deepseek-r1:14b','qwen2.5-coder:7b','deepseek-coder:6.7b-instruct-q4_K_M','gpt-oss:20b-cloud','kimi-k2.5:cloud'];

function loadSettingsPanel() {
  const oc = getOllamaConfig(), gc = getGroqConfig(), gem = getGeminiConfig();
  const ue = document.getElementById('cfg-base-url');
  if (ue) ue.value = oc.baseUrl;
  populateModelSelect(document.getElementById('cfg-primary-model'), oc.primaryModel);
  populateModelSelect(document.getElementById('cfg-json-model'), oc.jsonModel);

  // Groq
  const gk = document.getElementById('cfg-groq-key'), ge = document.getElementById('cfg-groq-enable'), gm = document.getElementById('cfg-groq-model');
  if (gk) gk.value     = gc.apiKey  || '';
  if (ge) ge.checked   = gc.enabled || false;
  if (gm) { gm.innerHTML = ''; GROQ_MODELS.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; if (m === gc.model) o.selected = true; gm.appendChild(o); }); }

  // Gemini
  const gmk = document.getElementById('cfg-gemini-key'), gme = document.getElementById('cfg-gemini-enable'), gmm = document.getElementById('cfg-gemini-model');
  if (gmk) gmk.value   = gem.apiKey  || '';
  if (gme) gme.checked = gem.enabled || false;
  if (gmm) { gmm.innerHTML = ''; GEMINI_MODELS.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; if (m === gem.model) o.selected = true; gmm.appendChild(o); }); }
}

function populateModelSelect(selectEl, currentValue, modelList = KNOWN_MODELS) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  const list = modelList.includes(currentValue) ? modelList : [currentValue, ...modelList];
  list.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; if (m === currentValue) o.selected = true; selectEl.appendChild(o); });
}

async function refreshModelLists() {
  showToast('Fetching local models…');
  const models = await listOllamaModels();
  if (!models.length) { showToast('No local models found', 'error'); return; }
  const cfg = getOllamaConfig();
  populateModelSelect(document.getElementById('cfg-primary-model'), cfg.primaryModel, models);
  populateModelSelect(document.getElementById('cfg-json-model'), cfg.jsonModel, models);
  showToast(`${models.length} models loaded`, 'success');
}

function saveSettings() {
  // Ollama
  saveOllamaConfig({ ...getOllamaConfig(), baseUrl: document.getElementById('cfg-base-url').value.trim().replace(/\/$/, ''), primaryModel: document.getElementById('cfg-primary-model').value, jsonModel: document.getElementById('cfg-json-model').value });
  // Groq
  saveGroqConfig({ ...getGroqConfig(), apiKey: document.getElementById('cfg-groq-key')?.value.trim() || '', enabled: document.getElementById('cfg-groq-enable')?.checked ?? false, model: document.getElementById('cfg-groq-model')?.value || GROQ_DEFAULTS.model });
  // Gemini
  saveGeminiConfig({ ...getGeminiConfig(), apiKey: document.getElementById('cfg-gemini-key')?.value.trim() || '', enabled: document.getElementById('cfg-gemini-enable')?.checked ?? false, model: document.getElementById('cfg-gemini-model')?.value || GEMINI_DEFAULTS.model });

  document.getElementById('settings-panel').classList.add('hidden');
  updateConnectionStatus();
  showToast('Settings saved', 'success');
}

async function testConnectionUI() {
  showToast('Testing Ollama…');
  const r = await testOllamaConnection();
  const ind = document.getElementById('ollama-status-indicator');
  if (r.ok) {
    showToast(`Ollama connected — ${r.models.length} model(s)`, 'success');
    if (ind) { ind.textContent = `● Ollama (${r.models.length})`; ind.style.color = 'var(--success)'; }
    document.getElementById('cors-fix-banner')?.classList.add('hidden');
    if (r.models.length) { const cfg = getOllamaConfig(); populateModelSelect(document.getElementById('cfg-primary-model'), cfg.primaryModel, r.models); populateModelSelect(document.getElementById('cfg-json-model'), cfg.jsonModel, r.models); }
  } else {
    showToast('Cannot reach Ollama', 'error');
    if (ind) { ind.textContent = '● Ollama off'; ind.style.color = 'var(--danger)'; }
    document.getElementById('cors-fix-banner')?.classList.remove('hidden');
  }
}

async function testGroqConnectionUI() {
  showToast('Testing Groq…');
  const key = document.getElementById('cfg-groq-key')?.value.trim();
  if (!key) { showToast('Enter a Groq API key first', 'error'); return; }
  saveGroqConfig({ ...getGroqConfig(), apiKey: key, enabled: true });
  const r = await testGroqConnection();
  const ind = document.getElementById('groq-status-indicator');
  if (r.ok) { showToast('Groq connected ✓', 'success'); if (ind) { ind.textContent = '☁ Groq ON'; ind.style.color = 'var(--accent-hover)'; } updateConnectionStatus(); }
  else { showToast(`Groq failed: ${r.reason}`, 'error'); if (ind) { ind.textContent = '☁ Groq error'; ind.style.color = 'var(--danger)'; } }
}

async function testGeminiConnectionUI() {
  showToast('Testing Gemini…');
  const key = document.getElementById('cfg-gemini-key')?.value.trim();
  if (!key) { showToast('Enter a Gemini API key first', 'error'); return; }
  saveGeminiConfig({ ...getGeminiConfig(), apiKey: key, enabled: true });
  const r = await testGeminiConnection();
  const ind = document.getElementById('gemini-status-indicator');
  if (r.ok) { showToast('Gemini connected ✓', 'success'); if (ind) { ind.textContent = '✦ Gemini ON'; ind.style.color = 'var(--gold)'; } updateConnectionStatus(); }
  else { showToast(`Gemini failed: ${r.reason}`, 'error'); if (ind) { ind.textContent = '✦ Gemini error'; ind.style.color = 'var(--danger)'; } }
}

// ─────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────
function collectUserInputs() {
  const dyn = {};
  document.querySelectorAll('.field-dynamic').forEach(el => { dyn[el.id.replace('dyn-', '')] = el.type === 'checkbox' ? el.checked : el.value; });
  return { contractor: val('inp-contractor'), project: val('inp-project'), ref: val('inp-ref'), date: val('inp-date'), stance: val('inp-stance'), facts: val('inp-facts'), subclauses: val('inp-subclauses'), requests: val('inp-requests'), annexures: val('inp-annexures'), tone: val('inp-tone'), extra: val('inp-extra'), research: document.getElementById('inp-research')?.checked || false, tables: document.getElementById('inp-tables')?.checked || false, reviewInstructions: val('inp-review-instructions'), dynamicAnswers: dyn };
}

function val(id) { return document.getElementById(id)?.value || ''; }
function buildFilename() { return (val('inp-ref').replace(/[^a-zA-Z0-9_-]/g, '_') || 'Reply_Letter') + '_' + (val('inp-date') || new Date().toISOString().split('T')[0]); }

function setLoading(step, on) {
  const m = { analysis: { loading: 'analysis-loading', result: 'analysis-result' }, inputs: { loading: 'checklist-loading', result: 'checklist-form' }, draft: { loading: 'draft-loading', result: 'draft-result' }, review: { loading: 'review-loading', result: 'review-result' }, output: { loading: 'final-loading', result: 'final-result' } }[step];
  if (!m) return;
  document.getElementById(m.loading).classList.toggle('hidden', !on);
  if (on) document.getElementById(m.result).classList.add('hidden');
}

function setLoadingText(step, txt) {
  const el = document.querySelector(`#${step}-loading .loading-text`);
  if (el) el.textContent = txt;
}

function handleLLMError(err, context) {
  console.error(context, err);
  const msg = err.message || '';
  if (msg === 'CORS_OR_CONNECTION' || msg.includes('Failed to fetch')) {
    showToast(`${context}: Cannot reach Ollama — see fix banner`, 'error');
    document.getElementById('cors-fix-banner')?.classList.remove('hidden');
  } else if (msg.includes('timed out')) {
    showToast(`${context} timed out — check network / API key`, 'error');
  } else if (msg.includes('Gemini') || msg.includes('Groq')) {
    showToast(`${msg.slice(0, 160)}`, 'error');
  } else if (msg.includes('empty response') || msg.includes('empty draft')) {
    showToast(msg.slice(0, 200), 'error');
  } else {
    showToast(`${context} failed: ${msg.slice(0, 150)}`, 'error');
  }
}

function restartApp() {
  Object.assign(APP, { primaryLetterText: '', primaryFileName: '', prevLetterTexts: [], analysis: null, checklistFields: [], outline: null, retrievedClauses: [], retrievedPrecedents: [], draftText: '', validatorFindings: [], reviewData: null, finalText: '' });
  document.getElementById('primary-pdf-input').value = '';
  document.getElementById('primary-file-status').classList.add('hidden');
  document.getElementById('analyse-btn').disabled = true;
  document.getElementById('prev-letters-list').innerHTML = '';
  document.getElementById('dynamic-checklist-fields').innerHTML = '';
  document.getElementById('generate-draft-btn').textContent = 'Generate Draft Reply →';
  showStep('upload');
  showToast('Ready for new letter');
}

// ─────────────────────────────────────────────────────────────
// DOCX + ZIP (unchanged from v2.3)
// ─────────────────────────────────────────────────────────────
function downloadAsDocx(letterText, filename) {
  const xmlParas = letterText.split('\n').map(line => {
    const t = line.trim();
    if (!t) return `<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr></w:p>`;
    const bold   = (/^(Yours faithfully|For and on behalf)/i.test(t) || (t === t.toUpperCase() && t.length < 80)) ? '<w:b/>' : '';
    const indent = /^\d+\.\s/.test(t) ? '<w:ind w:left="360"/>' : '';
    const esc    = t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
    return `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/>${indent}</w:pPr><w:r><w:rPr>${bold}<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t xml:space="preserve">${esc}</w:t></w:r></w:p>`;
  }).join('\n');

  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${xmlParas}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1800" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`,
  };

  const blob = new Blob([buildZip(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename + '.docx' });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

function buildZip(files) {
  const enc=new TextEncoder(),entries=[],central=[];let offset=0;
  const u16=n=>{const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,n,true);return b;};
  const u32=n=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n,true);return b;};
  const cat=(...a)=>{const t=a.reduce((s,x)=>s+x.length,0),o=new Uint8Array(t);let p=0;for(const x of a){o.set(x,p);p+=x.length;}return o;};
  const crc32=d=>{let c=0xFFFFFFFF;const t=new Uint32Array(256);for(let i=0;i<256;i++){let v=i;for(let j=0;j<8;j++)v=v&1?0xEDB88320^(v>>>1):v>>>1;t[i]=v;}for(const b of d)c=t[(c^b)&0xFF]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};
  for(const[name,content]of Object.entries(files)){const nb=enc.encode(name),db=enc.encode(content),crc=crc32(db),sz=db.length;const lfh=cat(new Uint8Array([0x50,0x4B,0x03,0x04]),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(sz),u32(sz),u16(nb.length),u16(0),nb);entries.push(cat(lfh,db));central.push(cat(new Uint8Array([0x50,0x4B,0x01,0x02]),u16(20),u16(20),u16(0),u16(0),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(sz),u32(sz),u16(nb.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),nb));offset+=lfh.length+sz;}
  const cd=cat(...central);
  return cat(...entries,cd,cat(new Uint8Array([0x50,0x4B,0x05,0x06]),u16(0),u16(0),u16(central.length),u16(central.length),u32(cd.length),u32(offset),u16(0)));
}
