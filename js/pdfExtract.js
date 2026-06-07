/**
 * pdfExtract.js — PDF text extraction via pdf.js
 * Fixed: worker path for file:// protocol (local HTML file)
 */

// Use CDN worker — works whether opened from file:// or http://
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

/**
 * Extract text from a PDF File object.
 * @param {File} file
 * @returns {Promise<{text: string, pages: number, fileName: string}>}
 */
async function extractPdfText(file) {
  let arrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch (e) {
    throw new Error('Could not read file. Try dragging it directly into the zone.');
  }

  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  } catch (e) {
    throw new Error('PDF could not be parsed. Is it a valid PDF file? Error: ' + e.message);
  }

  const totalPages = pdf.numPages;
  const pageTexts = [];

  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      // Reconstruct text preserving spacing
      let pageText = '';
      let lastY = null;
      for (const item of content.items) {
        if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        }
        pageText += item.str + ' ';
        lastY = item.transform[5];
      }
      pageTexts.push(`--- Page ${i} ---\n${pageText.trim()}`);
    } catch (e) {
      pageTexts.push(`--- Page ${i} --- [extraction error: ${e.message}]`);
    }
  }

  const fullText = pageTexts.join('\n\n');
  const wordCount = fullText.replace(/\s+/g, ' ').trim().split(' ').filter(w => w.length > 1).length;

  if (wordCount < 20) {
    throw new Error(
      `PDF extracted only ${wordCount} words — this appears to be a scanned/image PDF. ` +
      `Please use a text-based PDF, or manually paste the letter text into a .txt file and upload that.`
    );
  }

  return { text: fullText, pages: totalPages, fileName: file.name };
}

/**
 * Truncate text to max characters for API call.
 */
function truncateForApi(text, maxChars = 10000) {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '\n\n[... text truncated for processing ...]';
}
