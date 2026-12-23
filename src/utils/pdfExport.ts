import { jsPDF } from 'jspdf';
import { DailyEntry } from '../types/journal';
import { formatReadableDate, getDayOfYear } from './dates2027';

// RGB palette harmonized with warm cotton paper & dark espresso ink
const PAPER_RGB: [number, number, number] = [251, 248, 244]; // #FBF8F4
const SAND_RGB: [number, number, number] = [242, 236, 227]; // #F2ECE3
const INK_RGB: [number, number, number] = [58, 36, 26]; // #3A241A
const INK_SOFT_RGB: [number, number, number] = [92, 63, 49]; // #5C3F31
const INK_MUTED_RGB: [number, number, number] = [120, 91, 76]; // #785B4C
const RULE_RGB: [number, number, number] = [216, 204, 192]; // #D8CCC0
const GOLD_RGB: [number, number, number] = [166, 129, 69]; // #A68145

async function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
    img.onerror = () => resolve({ width: 800, height: 600 });
    img.src = dataUrl;
  });
}

function drawBlankLines(
  doc: jsPDF,
  x: number,
  startY: number,
  width: number,
  count: number,
  spacing: number,
): number {
  doc.setDrawColor(...RULE_RGB);
  doc.setLineWidth(0.35);
  let y = startY;
  for (let i = 0; i < count; i++) {
    doc.line(x, y, x + width, y);
    y += spacing;
  }
  return y;
}

function drawHeartPenMotif(doc: jsPDF, centerX: number, centerY: number, scale = 1) {
  doc.setDrawColor(...GOLD_RGB);
  doc.setLineWidth(0.7 * scale);
  // Subtle geometric diamond-heart hairline accent
  doc.circle(centerX - 3.2 * scale, centerY - 1.5 * scale, 3.2 * scale, 'S');
  doc.circle(centerX + 3.2 * scale, centerY - 1.5 * scale, 3.2 * scale, 'S');
  // Cover lower overlaps gently with paper color
  doc.setFillColor(...PAPER_RGB);
  doc.rect(centerX - 7 * scale, centerY - 1 * scale, 14 * scale, 6 * scale, 'F');
  doc.setDrawColor(...GOLD_RGB);
  doc.line(centerX - 6.1 * scale, centerY - 0.1 * scale, centerX, centerY + 6.5 * scale);
  doc.line(centerX + 6.1 * scale, centerY - 0.1 * scale, centerX, centerY + 6.5 * scale);
  // Delicate diagonal pen stroke
  doc.line(centerX - 6 * scale, centerY - 6 * scale, centerX + 6.5 * scale, centerY + 5.8 * scale);
}

function addPageBackground(doc: jsPDF, pageW: number, pageH: number) {
  doc.setFillColor(...PAPER_RGB);
  doc.rect(0, 0, pageW, pageH, 'F');
  // Delicate outer frame
  doc.setDrawColor(...RULE_RGB);
  doc.setLineWidth(0.5);
  doc.rect(24, 24, pageW - 48, pageH - 48);
}

export async function exportDayToPdf(entry: DailyEntry, liveDoodleDataUrl?: string | null): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter', // 612 x 792 pt
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 52;
  const contentW = pageW - marginX * 2;
  const dateInfo = formatReadableDate(entry.dateKey);
  const dayNum = getDayOfYear(entry.dateKey);
  const doodleUrl = liveDoodleDataUrl !== undefined ? liveDoodleDataUrl : entry.doodleDataUrl;

  addPageBackground(doc, pageW, pageH);

  // Header
  let y = 58;
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...INK_MUTED_RGB);
  doc.text('ABIDE & FLOURISH · 2027 PRAYER JOURNAL', marginX, y);
  doc.text(`DAY ${dayNum} OF 365`, pageW - marginX, y, { align: 'right' });

  y += 28;
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...INK_RGB);
  doc.text(`${dateInfo.monthName} ${dateInfo.day}, ${dateInfo.year}`, marginX, y);

  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(...INK_SOFT_RGB);
  doc.text(dateInfo.weekday, pageW - marginX, y, { align: 'right' });

  y += 12;
  doc.setDrawColor(...GOLD_RGB);
  doc.setLineWidth(0.8);
  doc.line(marginX, y, pageW - marginX, y);

  // Scripture Verse Box
  y += 20;
  const verseText = entry.scriptureVerse.trim();
  const refText = entry.scriptureReference.trim();

  doc.setFont('times', 'italic');
  doc.setFontSize(11.5);
  const verseLines = verseText
    ? doc.splitTextToSize(`"${verseText}"`, contentW - 32)
    : [];

  const scriptureBoxH = verseText || refText
    ? Math.max(54, 24 + verseLines.length * 16 + (refText ? 18 : 6))
    : 56;

  doc.setFillColor(...SAND_RGB);
  doc.setDrawColor(...RULE_RGB);
  doc.setLineWidth(0.5);
  doc.rect(marginX, y, contentW, scriptureBoxH, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK_MUTED_RGB);
  doc.text('SCRIPTURE OF THE DAY', marginX + 14, y + 16);

  if (verseLines.length > 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(11.5);
    doc.setTextColor(...INK_RGB);
    doc.text(verseLines, marginX + 14, y + 34);
    if (refText) {
      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...INK_SOFT_RGB);
      doc.text(`— ${refText}`, marginX + contentW - 14, y + scriptureBoxH - 12, { align: 'right' });
    }
  } else if (refText) {
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...INK_RGB);
    doc.text(refText, marginX + 14, y + 36);
  } else {
    doc.setDrawColor(...RULE_RGB);
    doc.line(marginX + 14, y + 39, marginX + contentW - 14, y + 39);
  }

  y += scriptureBoxH + 24;

  // Decide single-page vertical budget depending on whether a doodle is present
  const hasDoodle = Boolean(doodleUrl);

  // Section helper
  const renderHeading = (title: string, subtitle?: string) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...INK_RGB);
    doc.text(title, marginX, y);
    if (subtitle) {
      doc.setFont('times', 'italic');
      doc.setFontSize(9.5);
      doc.setTextColor(...INK_MUTED_RGB);
      doc.text(subtitle, pageW - marginX, y, { align: 'right' });
    }
    y += 6;
    doc.setDrawColor(...RULE_RGB);
    doc.setLineWidth(0.5);
    doc.line(marginX, y, pageW - marginX, y);
    y += 16;
  };

  // Gratitude Section
  renderHeading('Gratitude', 'Three quiet mercies from today');
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  const nonEmptyGratitude = entry.gratitudeItems.map((g) => g.trim());
  for (let i = 0; i < 3; i++) {
    const num = `${i + 1}.`;
    doc.setTextColor(...GOLD_RGB);
    doc.text(num, marginX, y);
    if (nonEmptyGratitude[i]) {
      doc.setTextColor(...INK_RGB);
      const wrapped = doc.splitTextToSize(nonEmptyGratitude[i], contentW - 22);
      doc.text(wrapped, marginX + 18, y);
      const step = Math.max(1, wrapped.length) * 14 + 5;
      doc.setDrawColor(...RULE_RGB);
      doc.setLineWidth(0.35);
      doc.line(marginX + 18, y + step - 10, pageW - marginX, y + step - 10);
      y += step;
    } else {
      doc.setDrawColor(...RULE_RGB);
      doc.setLineWidth(0.35);
      doc.line(marginX + 18, y + 3, pageW - marginX, y + 3);
      y += 20;
    }
  }

  if (entry.gratitudeNotes.trim()) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(...INK_SOFT_RGB);
    const notesLines = doc.splitTextToSize(entry.gratitudeNotes.trim(), contentW);
    doc.text(notesLines, marginX, y + 2);
    y += notesLines.length * 13.5 + 8;
  } else {
    y += 6;
  }

  // Scripture Reflection Section
  renderHeading('Scripture Reflection', 'What spoke to my heart');
  if (entry.scriptureReflection.trim()) {
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...INK_RGB);
    const maxRefLines = hasDoodle ? 9 : 14;
    const refLines = doc.splitTextToSize(entry.scriptureReflection.trim(), contentW).slice(0, maxRefLines);
    doc.text(refLines, marginX, y);
    y += refLines.length * 14.5 + 14;
  } else {
    y = drawBlankLines(doc, marginX, y + 4, contentW, hasDoodle ? 4 : 6, 20) + 4;
  }

  // Personal Petitions Section
  renderHeading('Personal Petitions', 'Prayers held before God');
  const activePetitions = entry.petitions.filter((p) => p.text.trim().length > 0);
  if (activePetitions.length > 0) {
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    const maxPetitions = hasDoodle ? 6 : 10;
    for (const petition of activePetitions.slice(0, maxPetitions)) {
      if (y > (hasDoodle ? 545 : 700)) break;
      // Clean square checkbox
      doc.setDrawColor(...GOLD_RGB);
      doc.setLineWidth(0.7);
      doc.rect(marginX, y - 8, 9, 9);
      if (petition.answered) {
        doc.setDrawColor(...INK_RGB);
        doc.line(marginX + 1.5, y - 3.5, marginX + 3.8, y - 1.2);
        doc.line(marginX + 3.8, y - 1.2, marginX + 7.5, y - 6.2);
      }

      doc.setTextColor(...(petition.answered ? INK_MUTED_RGB : INK_RGB));
      const pLines = doc.splitTextToSize(
        petition.answered ? `${petition.text.trim()} (Answered)` : petition.text.trim(),
        contentW - 22,
      );
      doc.text(pLines, marginX + 18, y);
      y += pLines.length * 14 + 6;
    }
    y += 6;
  } else {
    y = drawBlankLines(doc, marginX, y + 4, contentW, hasDoodle ? 3 : 6, 20) + 4;
  }

  // Doodle Section (fits nicely at the bottom of the single-day page)
  if (hasDoodle && doodleUrl) {
    const remainingH = pageH - 60 - y;
    const drawBoxH = Math.max(120, Math.min(200, remainingH - 22));
    if (remainingH >= 140) {
      renderHeading('Sketch & Margin Doodle');
      const dims = await loadImageDimensions(doodleUrl);
      const boxW = contentW;
      doc.setFillColor(255, 253, 250);
      doc.setDrawColor(...RULE_RGB);
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, boxW, drawBoxH, 'FD');

      const pad = 8;
      const scale = Math.min((boxW - pad * 2) / dims.width, (drawBoxH - pad * 2) / dims.height);
      const imgW = dims.width * scale;
      const imgH = dims.height * scale;
      const imgX = marginX + (boxW - imgW) / 2;
      const imgY = y + (drawBoxH - imgH) / 2;
      doc.addImage(doodleUrl, 'PNG', imgX, imgY, imgW, imgH);
      y += drawBoxH + 12;
    } else {
      // Keep writing readable on Page 1 and give full generous frame if doodle couldn't fit
      doc.addPage();
      addPageBackground(doc, pageW, pageH);
      y = 58;
      doc.setFont('times', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...INK_MUTED_RGB);
      doc.text(`${dateInfo.monthName} ${dateInfo.day}, ${dateInfo.year}`, marginX, y);
      doc.text('SKETCH & MARGIN DOODLE', pageW - marginX, y, { align: 'right' });
      y += 22;
      doc.setDrawColor(...GOLD_RGB);
      doc.setLineWidth(0.8);
      doc.line(marginX, y, pageW - marginX, y);
      y += 22;

      const dims = await loadImageDimensions(doodleUrl);
      const boxW = contentW;
      const boxH = pageH - y - 64;
      doc.setFillColor(255, 253, 250);
      doc.setDrawColor(...RULE_RGB);
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, boxW, boxH, 'FD');

      const pad = 16;
      const scale = Math.min((boxW - pad * 2) / dims.width, (boxH - pad * 2) / dims.height);
      const imgW = dims.width * scale;
      const imgH = dims.height * scale;
      doc.addImage(
        doodleUrl,
        'PNG',
        marginX + (boxW - imgW) / 2,
        y + (boxH - imgH) / 2,
        imgW,
        imgH,
      );
    }
  } else if (pageH - 72 - y > 88) {
    renderHeading('Notes & Quiet Thoughts');
    drawBlankLines(doc, marginX, y + 8, contentW, Math.floor((pageH - 80 - y) / 22), 22);
  }

  // Footer with tiny heart-and-pen emblem on the final page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawHeartPenMotif(doc, pageW / 2, pageH - 42, 0.72);
    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_MUTED_RGB);
    doc.text('Abide & Flourish', marginX, pageH - 38);
    doc.text(dateInfo.short, pageW - marginX, pageH - 38, { align: 'right' });
  }

  const fileName = `abide-and-flourish-${entry.dateKey}.pdf`;
  doc.save(fileName);
  return fileName;
}
