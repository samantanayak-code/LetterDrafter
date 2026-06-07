/**
 * ui.js
 * UI helper functions: rendering analysis cards, review panels,
 * checklist fields, toasts, navigation, and download utilities.
 */

// ── Step Navigation ────────────────────────────────────────
const STEPS = ['upload','analysis','inputs','draft','review','output'];

function showStep(name) {
  STEPS.forEach(s => {
    document.getElementById(`step-${s}`).classList.remove('active');
    const pill = document.getElementById(`pill-${STEPS.indexOf(s)+1}`);
    if (pill) {
      pill.classList.remove('active','done');
      if (STEPS.indexOf(s) < STEPS.indexOf(name)) pill.classList.add('done');
    }
  });
  document.getElementById(`step-${name}`).classList.add('active');
  const activePill = document.getElementById(`pill-${STEPS.indexOf(name)+1}`);
  if (activePill) activePill.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Toast ─────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3800);
}

// ── Analysis Card Renderer ─────────────────────────────────
function renderAnalysis(analysis) {
  setCard('card-parties', 'Parties', `
    <p><strong>From:</strong> ${analysis.sender?.organization || '—'}<br>
    ${analysis.sender?.name ? analysis.sender.name + ', ' : ''}${analysis.sender?.designation || ''}</p>
    <p style="margin-top:0.5rem"><strong>To:</strong> ${analysis.recipient?.organization || '—'}<br>
    ${analysis.recipient?.name ? analysis.recipient.name + ', ' : ''}${analysis.recipient?.designation || ''}</p>
  `);

  setCard('card-subject', 'Subject & Ref', `
    <p><strong>Ref:</strong> <span style="font-family:var(--font-mono);font-size:0.78rem">${analysis.letterRef || '—'}</span></p>
    <p><strong>Date:</strong> ${analysis.letterDate || '—'}</p>
    <p style="margin-top:0.4rem"><strong>Subject:</strong> ${analysis.subject || '—'}</p>
    <p style="margin-top:0.4rem"><strong>Tone:</strong> 
      <span class="badge ${toneBadge(analysis.tone)}">${analysis.tone || '—'}</span>
    </p>
  `);

  const datesHtml = (analysis.deadlines || []).length
    ? (analysis.deadlines || []).map(d =>
        `<li><strong>${d.date || 'TBD'}:</strong> ${d.action}</li>`).join('')
    : '<li>No explicit deadlines identified</li>';
  setCard('card-dates', 'Deadlines & Dates', `<ul>${datesHtml}</ul>`);

  const refsHtml = [...(analysis.subClausesInvoked||[]), ...(analysis.previousLetterRefs||[])]
    .filter(Boolean)
    .map(r => `<li>${r}</li>`).join('') || '<li>None identified</li>';
  setCard('card-references', 'References & Sub-Clauses', `<ul>${refsHtml}</ul>`);

  const reqsHtml = (analysis.requests||[]).map(r => `<li>${r}</li>`).join('') || '<li>None</li>';
  setCard('card-requests', 'Requests Made', `<ul>${reqsHtml}</ul>`);

  const risksHtml = (analysis.riskFlags||[]).map(r =>
    `<div class="risk-item ${r.level==='HIGH'?'high':''}">
      <span class="badge ${r.level==='HIGH'?'badge-risk':'badge-warn'}">${r.level}</span>
      ${r.description}
    </div>`).join('') || '<p style="color:var(--success)">No risk flags raised.</p>';
  setCard('card-risks', 'Risk Flags', risksHtml);

  setCard('card-summary', 'Summary', `<p>${analysis.summary || '—'}</p>`);
}

function setCard(id, title, innerHTML) {
  document.getElementById(id).innerHTML = `<h4>${title}</h4>${innerHTML}`;
}
function toneBadge(tone) {
  if (!tone) return 'badge-info';
  if (tone === 'AGGRESSIVE') return 'badge-risk';
  if (tone === 'FIRM') return 'badge-warn';
  if (tone === 'NEUTRAL') return 'badge-info';
  return 'badge-ok';
}

// ── Dynamic Checklist Renderer ─────────────────────────────
function renderChecklist(fields) {
  const container = document.getElementById('dynamic-checklist-fields');
  container.innerHTML = '';

  const categoryOrder = ['FACTS','POSITION','EVIDENCE','PROCEDURE'];
  const grouped = {};
  fields.forEach(f => {
    const cat = f.category || 'FACTS';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(f);
  });

  categoryOrder.forEach(cat => {
    if (!grouped[cat]?.length) return;
    const catDiv = document.createElement('div');
    catDiv.innerHTML = `<div style="font-family:var(--font-mono);font-size:0.7rem;color:var(--gold);
      text-transform:uppercase;letter-spacing:0.08em;padding:0.4rem 0;
      border-bottom:1px solid var(--border);margin-bottom:0.75rem">${cat}</div>`;

    grouped[cat].forEach(field => {
      const fg = document.createElement('div');
      fg.className = 'field-group';
      fg.dataset.fieldId = field.id;
      const hint = field.hint ? `<div class="field-hint">${field.hint}</div>` : '';
      const req = field.required ? ' *' : '';

      let input = '';
      if (field.type === 'textarea') {
        input = `<textarea class="field-textarea field-dynamic" id="dyn-${field.id}" 
          rows="3" placeholder="${field.placeholder || ''}" 
          ${field.required ? 'required' : ''}></textarea>`;
      } else if (field.type === 'select' && field.options) {
        const opts = field.options.map(o => `<option value="${o}">${o}</option>`).join('');
        input = `<select class="field-input field-dynamic" id="dyn-${field.id}">
          <option value="">-- Select --</option>${opts}</select>`;
      } else if (field.type === 'date') {
        input = `<input type="date" class="field-input field-dynamic" id="dyn-${field.id}">`;
      } else if (field.type === 'checkbox') {
        input = `<label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer">
          <input type="checkbox" id="dyn-${field.id}" style="width:auto">
          <span style="font-size:0.82rem;color:var(--text-secondary)">${field.label}${req}</span>
        </label>`;
        fg.innerHTML = hint + input;
        catDiv.appendChild(fg);
        return;
      } else {
        input = `<input type="text" class="field-input field-dynamic" id="dyn-${field.id}" 
          placeholder="${field.placeholder || ''}" ${field.required ? 'required' : ''}>`;
      }

      fg.innerHTML = `<label class="field-label">${field.label}${req}</label>${input}${hint}`;
      catDiv.appendChild(fg);
    });

    container.appendChild(catDiv);
  });
}

// ── Review Renderer ─────────────────────────────────────────
function renderReview(review) {
  const ratingColors = {
    STRONG: 'badge-ok', ADEQUATE: 'badge-info',
    NEEDS_REVISION: 'badge-warn', WEAK: 'badge-risk'
  };

  document.getElementById('review-assessment').innerHTML = `
    <p><span class="badge ${ratingColors[review.overallRating] || 'badge-info'}">${review.overallRating}</span>
    ${review.overallAssessment}</p>
    <p style="margin-top:0.5rem;font-size:0.8rem;color:var(--text-secondary)">
      FIDIC Compliance: <span class="badge badge-info">${review.fidic_compliance}</span>
      ${review.fidic_notes || ''}</p>
  `;

  const findingsHtml = (review.findings||[]).map(f => {
    const badge = { POSITIVE:'badge-ok', CONCERN:'badge-warn', MISSING:'badge-risk', SUGGESTION:'badge-info' }[f.type] || 'badge-info';
    return `<div class="review-item"><span class="badge ${badge}">${f.type}</span>${f.point}</div>`;
  }).join('');
  document.getElementById('review-findings').innerHTML = findingsHtml || '<p>No findings.</p>';

  const flagsHtml = (review.redFlags||[]).map(f =>
    `<div class="review-item"><span class="badge ${f.severity==='HIGH'?'badge-risk':'badge-warn'}">${f.severity}</span>
    <strong>${f.issue}</strong><br><span style="font-size:0.78rem;color:var(--text-secondary)">${f.recommendation}</span>
    </div>`).join('');
  document.getElementById('review-redflags').innerHTML = flagsHtml || '<p style="color:var(--success)">No red flags.</p>';

  const sugHtml = (review.suggestions||[]).map(s =>
    `<div class="review-item">
      <strong>${s.paragraph || ''}</strong><br>
      <span style="font-size:0.78rem;color:var(--text-secondary)">${s.issue}</span>
      ${s.suggestedText ? `<br><em style="font-size:0.78rem;color:var(--gold)">${s.suggestedText}</em>` : ''}
    </div>`).join('');
  document.getElementById('review-suggestions').innerHTML = sugHtml || '<p>No specific suggestions.</p>';
}

// ── Letter Content Renderer ──────────────────────────────────
function renderLetterContent(elementId, text) {
  const el = document.getElementById(elementId);
  el.textContent = text; // safe, contenteditable will handle editing
}

// ── Download Helpers ──────────────────────────────────────────
function downloadAsHtml(letterText, filename) {
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<title>${filename}</title>
<style>
  body{font-family:'Times New Roman',serif;font-size:12pt;margin:2.5cm;line-height:1.8;color:#000}
  p{margin-bottom:0.6em}
  .letter-ref{font-family:monospace;font-size:10pt;color:#333}
</style></head><body>
<pre style="font-family:inherit;white-space:pre-wrap">${escapeHtml(letterText)}</pre>
</body></html>`;
  triggerDownload(html, filename + '.html', 'text/html');
}

function downloadAsTxt(letterText, filename) {
  triggerDownload(letterText, filename + '.txt', 'text/plain');
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Copy to Clipboard ─────────────────────────────────────────
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard', 'success');
  } catch {
    showToast('Copy failed — please select and copy manually', 'error');
  }
}
