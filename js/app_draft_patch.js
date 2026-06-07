// ─────────────────────────────────────────────────────────────
// STAGE 3: DRAFT  (Outline → Draft → Tighten)
// v2.3.1 FIXES:
//  - Empty response detection with user-visible error + retry hint
//  - useExemplar flag: FIDIC_EXEMPLAR only sent when Groq is active
//  - RAG text budget enforced (delegated to prompts.js _budgetRagText)
//  - Tighten guard strengthened: skip if draft < 100 chars
//  - Loading text shows actual model being used
// ─────────────────────────────────────────────────────────────
async function runDraftGeneration() {
  const userInputs = collectUserInputs();
  if (!userInputs.facts || userInputs.facts.length < 15) {
    showToast('Please fill in "Key Facts" before generating', 'error'); return;
  }
  showStep('draft');
  setLoading('draft', true);

  const groqOn    = getGroqConfig().enabled && !!getGroqConfig().apiKey;
  const modelName = groqOn
    ? `Groq ☁ ${getGroqConfig().model}`
    : getOllamaConfig().primaryModel;

  try {
    // ── 3a: Outline ──────────────────────────────────────────
    setLoadingText('draft', 'Stage 1/3 — Planning paragraph structure…');
    let outline = null;
    try {
      const raw = await callClaude(outlinePrompt(APP.analysis, userInputs), 1000, 'outline');
      if (raw && raw.trim()) outline = parseJsonResponse(raw);
      APP.outline = outline;
      if (outline) console.log('[Outline] paragraphs:', outline.paragraphs?.length);
    } catch (e) {
      console.warn('[Outline] failed — proceeding without plan:', e.message);
    }

    // ── 3b: RAG retrieval ────────────────────────────────────
    setLoadingText('draft', 'Stage 2/3 — Retrieving FIDIC clauses & precedents…');
    let refClausesText = '';
    let precText       = '';

    try {
      if (typeof RAG !== 'undefined') {
        const clauses = await RAG.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 5 });
        APP.retrievedClauses = clauses;
        // Cap verbatim per-clause to 400 chars to control total size
        const capped = clauses.map(c => ({
          ...c,
          verbatim: c.verbatim ? c.verbatim.slice(0, 400) + (c.verbatim.length > 400 ? '…' : '') : ''
        }));
        refClausesText = RAG.formatForPrompt(capped);
        if (clauses.length) console.log(`[RAG] ${clauses.length} clauses: ${clauses.map(c=>c.id).join(', ')}`);
      }
    } catch (e) { console.warn('[RAG] retrieval failed:', e.message); }

    try {
      if (typeof PREC !== 'undefined') {
        const precs = await PREC.retrieveForDraft({ analysis: APP.analysis, userInputs, k: 1 });
        APP.retrievedPrecedents = precs;
        // Cap precedent to 600 chars
        precText = precs.length
          ? precs.map(p => `--- PRECEDENT: "${p.title}" ---\n${(p.text||'').slice(0,600)}`).join('\n\n')
          : '';
        if (precs.length) console.log(`[PREC] ${precs.length} precedent: ${precs[0].title}`);
      }
    } catch (e) { console.warn('[PREC] retrieval failed:', e.message); }

    // ── 3c: Draft ─────────────────────────────────────────────
    setLoadingText('draft', `Stage 2/3 — Drafting letter via ${modelName}…`);
    const draftPrompt = draftFromOutlinePrompt(
      APP.analysis, userInputs, outline,
      refClausesText, precText,
      groqOn // useExemplar — only true when large context available
    );

    // Log prompt sizes for debugging
    console.log(`[Draft] system=${draftPrompt.system.length} chars, user=${draftPrompt.user.length} chars, total=${draftPrompt.system.length+draftPrompt.user.length}`);

    let firstDraft = await callClaude(draftPrompt, 3000, 'text');

    // ── Empty response guard ─────────────────────────────────
    if (!firstDraft || firstDraft.trim().length < 80) {
      const totalChars = draftPrompt.system.length + draftPrompt.user.length;
      console.error(`[Draft] Empty or too-short response (${firstDraft?.length||0} chars). Prompt was ${totalChars} chars.`);
      throw new Error(
        `Model returned empty draft (prompt was ${totalChars} chars). ` +
        (totalChars > 14000
          ? 'Prompt too large for model context. Reduce verbatim clause text in RAG index, or switch to a larger model (deepseek-r1:14b / Groq).'
          : 'Try again, or check Ollama logs for errors.')
      );
    }

    // ── 3d: Tighten ───────────────────────────────────────────
    setLoadingText('draft', `Stage 3/3 — Tightening prose via ${modelName}…`);
    let tightened = firstDraft;
    try {
      const t = await callClaude(tightenPrompt(firstDraft, userInputs), 3000, 'tighten');
      // Guard: only use tighten output if it's substantial and not a regression
      if (t && t.trim().length >= 120 && t.trim().length >= firstDraft.length * 0.55) {
        tightened = t.trim();
        console.log(`[Tighten] OK — ${firstDraft.length} → ${tightened.length} chars`);
      } else {
        console.warn(`[Tighten] Output too short (${t?.trim().length||0} chars) — keeping first draft`);
      }
    } catch (e) {
      console.warn('[Tighten] failed — using first draft:', e.message);
    }

    APP.draftText = tightened;
    APP.validatorFindings = validateDraft(APP.draftText, userInputs, APP.analysis);

    setLoading('draft', false);
    document.getElementById('draft-result').classList.remove('hidden');
    renderLetterContent('draft-letter-content', APP.draftText);
    document.getElementById('review-draft-btn').classList.remove('hidden');

    const vf = APP.validatorFindings.filter(f => !f.toLowerCase().includes('missing')); // surface real issues only
    showToast(
      APP.validatorFindings.length === 0
        ? 'Draft generated — all checks passed ✓'
        : `Draft generated — ${APP.validatorFindings.length} check(s) to review`,
      'success'
    );
    if (APP.validatorFindings.length) console.warn('[Validator] Draft issues:', APP.validatorFindings);

  } catch (err) {
    setLoading('draft', false);
    handleLLMError(err, 'Draft generation');
  }
}
