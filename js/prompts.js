/**
 * prompts.js — LetterDrafter v2.4
 *
 * CHANGES:
 *  - fastDraftPrompt(): single-pass prompt for Gemini/Groq
 *    Combines outline + draft + tighten + review into ONE call.
 *    Designed for 70B+ models with large context windows.
 *  - All prompts: tighter, cloud-model optimised
 *  - Slow-mode prompts retained for Ollama fallback
 */

// ─────────────────────────────────────────────
// SHARED CONSTANTS
// ─────────────────────────────────────────────
const FIDIC_SYSTEM_BASE = `You are a senior Contracts Manager with 25+ years in EPC megaprojects under FIDIC Yellow Book 1999. You specialise in Indian infrastructure (HSR, Railways, Metro). You know NHSRCL, RVNL, DFCCIL and L&T contractual practice in depth. You produce legally precise, commercially assertive contractual correspondence.

NON-NEGOTIABLE RULES:
- Never invent facts, dates, quantities, names or events not given in the inputs.
- Never soften positions with hedging language.
- Preserve every Sub-Clause reference exactly as given.
- Never write meta-commentary ("Here is the letter", "I have drafted", "As an AI").
- British English. "shall" for obligations. Capitalise Contractor, Engineer, Employer as defined terms.
- Numbered paragraphs only in the letter body — no bullet points, no sub-bullets.
- Output ONLY the letter text, starting with the date line.`;

const BANNED = `BANNED PHRASES — must not appear: "kindly do the needful" | "we hope you understand" | "please find attached herewith" | "we regret to inform" | "in our humble opinion" | "please be informed" | "this is to inform" | "we request you to kindly" | "at your earliest convenience" | "I think" | "we feel" | "as an AI" | "we would like to" | "it is requested" | "please note that" | "we are writing to" | "we are of the view" | "take this opportunity to"`;

const STANCE_DIRECTIVES = {
  firm_reject:              `STANCE — FIRM REJECTION: Para 2 opens with "The Contractor does not accept…" or "is rejected in its entirety". Cite Sub-Clause 3.5 and 20.1. Final para: "The Contractor's rights and entitlements under the Contract are fully and expressly reserved."`,
  partial_accept:           `STANCE — PARTIAL ACCEPTANCE: Acknowledge accepted elements precisely. Each rejected item gets its own paragraph with contractual basis. Reserve rights on non-accepted portions.`,
  accept_without_prejudice: `STANCE — ACCEPT WITHOUT PREJUDICE: Include "without prejudice to the Contractor's rights under the Contract". Clarify no waiver or estoppel. Reference Sub-Clause 1.3 and 20.1.`,
  request_extension:        `STANCE — REQUEST EOT: Assert entitlement under Sub-Clause 8.4 and identify sub-paragraph (a)–(e). Quantify days with start and end dates. Cite Sub-Clause 20.1, confirm notice within 28 days. Request Engineer's determination under Sub-Clause 3.5.`,
  escalate:                 `STANCE — ESCALATE: State amicable resolution exhausted. Formally refer to DAB under Sub-Clause 20.4. Reference Sub-Clauses 20.1, 20.4, 20.5. Set referral date. Reserve all rights.`,
  seek_clarification:       `STANCE — SEEK CLARIFICATION: Do not concede. Number each clarification point. Cite Sub-Clause 1.5 or 3.3. Set response deadline. Reserve rights pending clarification.`,
  amicable_resolution:      `STANCE — AMICABLE RESOLUTION: Reference Sub-Clause 20.5. Propose specific dates and agenda. Without prejudice to rights — state explicitly.`,
  acknowledge_proceed:      `STANCE — ACKNOWLEDGE AND PROCEED UNDER PROTEST: State compliance "under protest and without prejudice to rights". Cite Sub-Clause 3.3 and 20.1. Reserve all time and cost rights.`,
};

function stanceBlock(stance) {
  return '\n\n' + (STANCE_DIRECTIVES[stance] || 'STANCE — FIRM AND PROFESSIONAL: Be clear, factual, contractually precise. Reserve rights where appropriate.');
}

// ─────────────────────────────────────────────
// FAST MODE — SINGLE PASS  (Gemini / Groq 70B)
// One call does everything: analyse context,
// plan structure, draft, self-review, output.
// Target: < 20 seconds on Gemini Flash.
// ─────────────────────────────────────────────
function fastDraftPrompt(analysisJson, userInputs, ragClausesText = '', precedentText = '') {
  const a = analysisJson || {};
  const u = userInputs;

  const ragSection = ragClausesText
    ? `\nREFERENCE CLAUSES (cite these verbatim where applicable — be contractually precise):\n${ragClausesText.slice(0, 5000)}\n`
    : '';

  const precSection = precedentText
    ? `\nPRECEDENT STYLE REFERENCE (Mime this level of assertiveness and structural density):\n${precedentText.slice(0, 2000)}\n`
    : '';

  const researchSection = u.research ? "\n- EXTERNAL RESEARCH & CONTEXT: The user requested external research. Integrate relevant real-world industry context, regulations, or standards into the arguments where applicable." : "";
  const tablesSection = u.tables ? "\n- TABLES & GRAPHS: The user requested tables or graphs. If the provided facts contain data, format it as a markdown table to present it clearly." : "";

  return {
    system: FIDIC_SYSTEM_BASE + stanceBlock(u.stance) + `\n\n` + BANNED + `\n\nAdditional Quality Mandate: Use "The Contractor" as the subject. Use active, decisive verbs. Avoid "would", "could", "might". Be definitive.`,
    user: `Draft a definitive, ready-to-send contractual reply letter. 

═══ INCOMING LETTER CONTEXT ═══
From: ${a.sender?.organization || '?'}
Subject: ${a.subject || '?'}
Their Ref: ${a.letterRef || '?'}
Their Key Points: ${(a.keyPoints || []).join('; ') || 'None'}
Their Sub-Clauses: ${(a.subClausesInvoked || []).join(', ') || 'None'}

═══ OUR POSITION & INPUTS ═══
Contractor: ${u.contractor || '[Contractor]'}
Project: ${u.project || '[Project]'}
Our Ref: ${u.ref || '[Ref]'}
Stance: ${u.stance || 'firm_professional'}
Core Facts to Assert: ${u.facts}
Sub-Clauses to Invoke: ${u.subclauses || 'As applicable under FIDIC YB 1999'}
Requirements from them: ${u.requests || 'N/A'}
Additional Instructions (STRICTLY OBEY): ${u.extra || 'None'}${researchSection}${tablesSection}
${ragSection}${precSection}
═══ MANDATORY STRUCTURE ═══
1. Formal Date & Address Block.
2. Subject line: Re: [Subject] — Contractor's Reply.
3. Reference line: Our Ref: ${u.ref} | Your Ref: ${a.letterRef}.
4. Body:
   • Para 1: Direct reference to their letter.
   • Para 2: Clear, unhedged statement of position.
   • Para 3-5: Factual and contractual arguments. Every argument MUST cite a Sub-Clause.
   • Para 6: Clear action request or deadline.
   • Para 7: Explicit rights reservation (Sub-Clause 20.1 etc).
5. Formal closing for ${u.contractor}.

═══ QUALITY STANDARDS ═══
• No "soft" openings. Start with the point.
• Every Sub-Clause citation must follow: "Sub-Clause X.Y of the Conditions of Contract".
• Length: 400–600 words. Dense and professional.
• British English only.

Write the complete final letter now.`
  };
}

// ─────────────────────────────────────────────
// STAGE 1: ANALYSE  (all modes)
// ─────────────────────────────────────────────
function analyzePrompt(letterText, prevLetterTexts = []) {
  const prevCtx = prevLetterTexts.length
    ? `\nPREVIOUS LETTERS:\n${prevLetterTexts.map((t, i) => `[${i + 1}]\n${t.slice(0, 1500)}`).join('\n---\n')}\n`
    : '';
  return {
    system: FIDIC_SYSTEM_BASE + `\n\nRespond ONLY with a valid JSON object. No explanation. No preamble. Start with { end with }.`,
    user: `Analyse this contractual letter and extract all key information.
${prevCtx}
LETTER:
${letterText}

JSON output (nothing else):
{"sender":{"organization":"","name":"","designation":""},"recipient":{"organization":"","name":"","designation":""},"contract":{"package":"","projectName":"","employer":"","engineer":""},"letterRef":"","letterDate":"","subject":"","keyPoints":[""],"requests":[""],"commitments":[""],"deadlines":[{"date":"","action":""}],"subClausesInvoked":[""],"riskFlags":[{"level":"HIGH","description":""}],"tone":"FIRM","summary":"","previousLetterRefs":[""],"attachmentsListed":[""]}

tone ∈ {AGGRESSIVE,FIRM,NEUTRAL,CONCILIATORY}. level ∈ {HIGH,MEDIUM,LOW}. null for unknown fields.`
  };
}

// ─────────────────────────────────────────────
// STAGE 2 (slow mode): CHECKLIST
// ─────────────────────────────────────────────
function checklistPrompt(analysisJson) {
  const a = analysisJson;
  return {
    system: FIDIC_SYSTEM_BASE + `\n\nRespond ONLY with a valid JSON array. Start with [ end with ].`,
    user: `Generate 5–7 targeted reply-input questions for a contracts team.

Subject: ${a.subject || '?'} | From: ${a.sender?.organization || '?'}
Requests: ${(a.requests || []).join('; ') || 'None'}
Sub-Clauses cited: ${(a.subClausesInvoked || []).join(', ') || 'None'}
Risks: ${(a.riskFlags || []).map(r => r.level + ': ' + r.description).join('; ') || 'None'}

JSON array only:
[{"id":"q1","label":"Question","type":"textarea","options":null,"placeholder":"hint","required":true,"hint":"why it matters","category":"FACTS"}]
type ∈ {text,textarea,select,date,checkbox}. category ∈ {FACTS,POSITION,EVIDENCE,PROCEDURE}.`
  };
}

// ─────────────────────────────────────────────
// STAGE 3 (slow mode): OUTLINE
// ─────────────────────────────────────────────
function outlinePrompt(analysisJson, userInputs) {
  const a = analysisJson, u = userInputs;
  return {
    system: FIDIC_SYSTEM_BASE + `\n\nOutput ONLY a valid JSON object. Start with { end with }.`,
    user: `Plan reply paragraph structure. JSON only.

INCOMING: From ${a.sender?.organization || '?'}, ref ${a.letterRef || '?'} dated ${a.letterDate || '?'}
Subject: ${a.subject || '?'} | Their requests: ${(a.requests || []).join('; ') || 'None'}
OUR POSITION: Stance=${u.stance} | Sub-Clauses=${u.subclauses || 'as applicable'} | Require=${u.requests || 'none'}

{"paragraphs":[{"n":1,"purpose":"REFERENCE","mandatoryContent":"Refer to their letter by ref and date.","mandatoryClauses":[],"forbiddenContent":"No concessions.","targetSentences":1}],"closingType":"RIGHTS_RESERVATION","totalParagraphs":6}

Rules: Para1=REFERENCE, Para2=STATE_POSITION, middle=ARGUMENT, penultimate=ACTION_REQUEST, last=RIGHTS_RESERVATION. Include all Sub-Clauses from "${u.subclauses || 'none'}" in mandatoryClauses. closingType ∈ {RIGHTS_RESERVATION,ACTION_REQUEST,BOTH}.`
  };
}

// ─────────────────────────────────────────────
// STAGE 3b (slow mode): DRAFT FROM OUTLINE
// ─────────────────────────────────────────────
function draftFromOutlinePrompt(analysisJson, userInputs, outlineJson, ragClausesText = '', precedentText = '') {
  const a = analysisJson, u = userInputs;

  let constraintBlock = '';
  if (outlineJson?.paragraphs?.length) {
    constraintBlock = outlineJson.paragraphs.map(p => {
      const cl = (p.mandatoryClauses || []).length ? `MUST CITE: ${p.mandatoryClauses.join(', ')}.` : '';
      const fn = p.forbiddenContent ? `MUST NOT: ${p.forbiddenContent}` : '';
      return `[PARA ${p.n} — ${p.purpose}] ${p.mandatoryContent} ${cl} ${fn}`.trim();
    }).join('\n');
  } else {
    constraintBlock = 'Write 5–7 numbered paragraphs: Para1=reference letter, Para2=state position, middle=arguments+Sub-Clauses, penultimate=action request, last=rights reservation.';
  }

  const MAX = 16000;
  const ragBudget = Math.min(ragClausesText.length, MAX - FIDIC_SYSTEM_BASE.length - constraintBlock.length - 2000);
  const ragSection = ragClausesText && ragBudget > 200
    ? `\nREFERENCE CLAUSES:\n${ragClausesText.slice(0, ragBudget)}\n`
    : '';
  const precSection = precedentText
    ? `\nPRECEDENT STYLE:\n${precedentText.slice(0, 600)}\n`
    : '';

  const researchSection = u.research ? "\n- EXTERNAL RESEARCH & CONTEXT: Integrate relevant real-world industry context, regulations, or standards into the arguments where applicable." : "";
  const tablesSection = u.tables ? "\n- TABLES & GRAPHS: If the provided facts contain data, format it as a markdown table to present it clearly." : "";

  return {
    system: FIDIC_SYSTEM_BASE + stanceBlock(u.stance) + `\n\nOutput ONLY the letter text from the date line. No preamble. No commentary.`,
    user: `Execute each paragraph instruction below IN ORDER.

PARAGRAPH PLAN:
${constraintBlock}

PARAMETERS: Incoming ref=${a.letterRef || '?'} dated ${a.letterDate || '?'} from ${a.sender?.organization || '?'}
Subject=${a.subject || '?'} | Our ref=${u.ref || '[Ref]'} | Date=${u.date || '[Date]'}
Contractor=${u.contractor || '[Contractor]'} | Facts=${u.facts}
Sub-Clauses to invoke=${u.subclauses || 'as applicable'} | Require=${u.requests || 'as per plan'}
Enclosures=${u.annexures || 'None'} | Additional Instructions (STRICTLY OBEY)=${u.extra || 'None'}${researchSection}${tablesSection}
${ragSection}${precSection}
FORMAT: Date / blank / To: / blank / Subject: Re: [subject] — Our Reply / Reference: Our Ref: ${u.ref || '[Ref]'} | Your Ref: ${a.letterRef || '[Their Ref]'} / blank / numbered paragraphs / Yours faithfully, / For and on behalf of ${u.contractor || '[Contractor]'} / [Signatory Name], [Designation]

${BANNED}

Write the complete letter now.`
  };
}

// ─────────────────────────────────────────────
// STAGE 3c (slow mode): TIGHTEN
// ─────────────────────────────────────────────
function tightenPrompt(draftText, userInputs) {
  const capped = draftText.length > 4000 ? draftText.slice(0, 4000) + '\n[truncated]' : draftText;
  return {
    system: FIDIC_SYSTEM_BASE + stanceBlock(userInputs.stance) + `\n\nOutput ONLY the revised letter from the date line. No commentary.`,
    user: `Tighten this draft letter:
1. Cut redundant words — target 15% shorter.
2. Active voice: "has been submitted" → "the Contractor submitted".
3. Strip hedging: "may be entitled" → "is entitled".
4. First sentence of each paragraph = thesis, not preamble.
5. Fix Sub-Clause format: must read "Sub-Clause X.Y of the Conditions of Contract".
6. Verify sequential paragraph numbering.
7. Confirm rights reservation in final para (add if missing for stance "${userInputs.stance}").
8. Preserve all dates, quantities, names, refs, Sub-Clause numbers.

${BANNED}

DRAFT:
${capped}

Output the revised letter only.`
  };
}

// ─────────────────────────────────────────────
// STAGE 4: REVIEW  (both modes)
// ─────────────────────────────────────────────
function reviewPrompt(analysisJson, userInputs, draftText) {
  const a = analysisJson;
  const capped = draftText.length > 4000 ? draftText.slice(0, 4000) + '\n[truncated]' : draftText;
  return {
    system: FIDIC_SYSTEM_BASE + `\n\nYou are a QA reviewer. Respond ONLY with a valid JSON object. Start with { end with }.`,
    user: `Review this contractual reply letter.

Context: Subject="${a.subject}" | Stance="${userInputs.stance}" | Their Sub-Clauses="${(a.subClausesInvoked || []).join(', ')}"

DRAFT:
${capped}

JSON only:
{"overallRating":"STRONG","overallAssessment":"assessment","findings":[{"type":"POSITIVE","point":""}],"redFlags":[{"severity":"HIGH","issue":"","recommendation":""}],"suggestions":[{"paragraph":"Para 2","issue":"","suggestedText":""}],"fidic_compliance":"COMPLIANT","fidic_notes":"","tone_assessment":"","missingElements":[""]}

overallRating ∈ {STRONG,ADEQUATE,NEEDS_REVISION,WEAK}. fidic_compliance ∈ {COMPLIANT,PARTIAL,NON_COMPLIANT}.`
  };
}

// ─────────────────────────────────────────────
// STAGE 5: FINALIZE  (both modes)
// ─────────────────────────────────────────────
function finalizePrompt(draftText, reviewJson, userInputs, validatorFindings = [], precedentText = '') {
  const r = reviewJson || {};
  const capped = draftText.length > 4000 ? draftText.slice(0, 4000) + '\n[truncated]' : draftText;
  const suggestions = (r.suggestions || []).slice(0, 5).map((s, i) =>
    `${i + 1}. [${s.paragraph}] ${s.issue}${s.suggestedText ? ' → "' + s.suggestedText + '"' : ''}`).join('\n');
  const redFlags = (r.redFlags || []).filter(f => f.severity !== 'LOW').slice(0, 5).map(f =>
    `• [${f.severity}] ${f.issue} → ${f.recommendation}`).join('\n');
  const validator = validatorFindings.slice(0, 8).map(f => '• MUST FIX: ' + f).join('\n');
  const reviewInst = userInputs.reviewInstructions ? `\n\nUSER INSTRUCTIONS FOR FINALIZATION (STRICTLY OBEY):\n${userInputs.reviewInstructions}\n(If the user says to delete, retain, or alter something, do it exactly as instructed.)` : "";

  return {
    system: FIDIC_SYSTEM_BASE + stanceBlock(userInputs.stance) + `\n\nOutput ONLY the complete final letter from the date line.`,
    user: `Produce the final polished letter incorporating all findings.

REVIEW: ${r.overallRating} — ${r.overallAssessment || ''}
SUGGESTIONS:\n${suggestions || 'None'}
RED FLAGS:\n${redFlags || 'None'}
VALIDATOR:\n${validator || 'None'}${reviewInst}

Contractor: ${userInputs.contractor || '[Contractor]'} | Ref: ${userInputs.ref || '[Ref]'} | Date: ${userInputs.date || '[Date]'} | Stance: ${userInputs.stance}

DRAFT:
${capped}

Rules: Fix every validator issue. Address every HIGH/MEDIUM red flag. Numbered paragraphs only. Sub-Clause X.Y format. Do not soften stance. Do not invent facts (unless simulating requested external research).
${BANNED}`
  };
}

// ─────────────────────────────────────────────
// LEGACY alias
// ─────────────────────────────────────────────
function draftReplyPrompt(analysisJson, userInputs, ragText = '') {
  return draftFromOutlinePrompt(analysisJson, userInputs, null, ragText, '');
}

// ─────────────────────────────────────────────
// DETERMINISTIC VALIDATOR (no LLM)
// ─────────────────────────────────────────────
function validateDraft(draftText, userInputs, analysisJson) {
  const findings = [];
  const text = draftText || '';
  const lower = text.toLowerCase();

  if (!text.trim()) {
    findings.push('Draft is empty — model returned no output.');
    return findings;
  }

  const userClauses = (userInputs.subclauses || '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
  for (const clause of userClauses) {
    const num = clause.match(/(\d{1,2}\.\d{1,2}(?:\.\d{1,2})?)/);
    if (num && !text.includes(num[1]))
      findings.push(`Sub-Clause "${clause}" specified but not found in draft.`);
  }

  if (userInputs.ref && !text.includes(userInputs.ref))
    findings.push(`Our reference "${userInputs.ref}" is missing.`);
  if (analysisJson?.letterRef && !text.includes(analysisJson.letterRef))
    findings.push(`Their reference "${analysisJson.letterRef}" is missing.`);

  const paraNums = [...text.matchAll(/^\s*(\d+)\.\s+\S/gm)].map(m => parseInt(m[1], 10));
  if (paraNums.length < 3)
    findings.push(`Only ${paraNums.length} numbered paragraph(s) found — expected at least 4.`);

  const banned = ['kindly do the needful', 'we hope you understand', 'please find attached herewith',
    'we regret to inform', 'in our humble opinion', 'please be informed', 'this is to inform', 'we request you to kindly'];
  for (const p of banned)
    if (lower.includes(p)) findings.push(`Banned phrase: "${p}"`);

  if (['firm_reject', 'assertive_robust', 'acknowledge_proceed'].includes(userInputs.stance))
    if (!/rights?\s+(?:are|is|fully|expressly)?\s*reserved/i.test(text) && !/reserves\s+(?:all\s+)?rights/i.test(text))
      findings.push(`Stance "${userInputs.stance}" requires explicit rights reservation at close.`);

  if (!/yours\s+faithfully/i.test(text)) findings.push('"Yours faithfully," closing is missing.');
  if (/^\s*[-•*]\s+/m.test(text)) findings.push('Bullet points found — use numbered paragraphs only.');

  const words = text.trim().split(/\s+/).length;
  if (words < 150) findings.push(`Letter too short (${words} words) — model may have been cut off.`);
  if (words > 1100) findings.push(`Letter too long (${words} words) — tighten to under 900.`);

  return findings;
}
