import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatParticipantLine } from './adminParticipants';

/**
 * Formats a clean filename for the event participant PDF.
 */
export function formatEventPdfFilename(eventName = '', eventId = '') {
  const raw = String(eventName || eventId || 'event')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `dexus_${raw || 'event'}_participants.pdf`;
}

/**
 * Attempts to load the DEXUS logo as a PNG data URL for embedding in the PDF header.
 * Returns null gracefully if running in a non-browser environment or if the asset fails to load.
 */
export async function loadDexusLogoDataUrl(logoPath = '/assets/dexus-logo.png') {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return null;
  }
  try {
    const response = await fetch(logoPath);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Builds a structured, multi-page A4 landscape jsPDF document for the selected event's participants.
 */
export function createEventParticipantsPdfDoc({
  eventName = 'Event',
  teams = [],
  totalTeams,
  totalParticipants,
  logoDataUrl = null,
  generatedAt = new Date(),
} = {}) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const marginX = 12;
  const usableWidth = pageWidth - marginX * 2; // 273mm

  const safeEventName = String(eventName || 'Event').trim();
  const teamCount = typeof totalTeams === 'number' ? totalTeams : teams.length;
  const participantCount =
    typeof totalParticipants === 'number'
      ? totalParticipants
      : teams.reduce((sum, t) => sum + (t.participants?.length || 0), 0);

  const formattedDate =
    generatedAt instanceof Date
      ? generatedAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : String(generatedAt);

  // Page 1 Header
  let cursorY = 12;
  const textStartX = logoDataUrl ? marginX + 18 : marginX;

  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', marginX, cursorY, 14, 14);
    } catch {
      // Ignore image errors if invalid data URL
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(`DEXUS – ${safeEventName}`, textStartX, cursorY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text('Participant Registration List', textStartX, cursorY + 11.5);

  // Right-aligned summary on Page 1 header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Teams: ${teamCount}   |   Participants: ${participantCount}`,
    pageWidth - marginX,
    cursorY + 5.5,
    { align: 'right' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${formattedDate}`, pageWidth - marginX, cursorY + 11.5, {
    align: 'right',
  });

  // Subtle divider line below header
  const dividerY = cursorY + 16;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  // Table rows
  const bodyRows = teams.map((team, index) => {
    const sNo = String(team.serialNo || index + 1);
    const teamLabel =
      team.lotName && team.lotName !== team.teamName
        ? `${team.teamName}\nLot: ${team.lotName}`
        : team.teamName || '—';

    const participantsText =
      Array.isArray(team.participants) && team.participants.length > 0
        ? team.participants.map(formatParticipantLine).join('\n')
        : '—';

    return [
      sNo,
      teamLabel,
      participantsText,
      team.department || '—',
      team.college || '—',
    ];
  });

  // Fixed column widths summing strictly to usableWidth (273mm)
  // 16 + 48 + 85 + 48 + 76 = 273mm
  autoTable(doc, {
    startY: dividerY + 4,
    margin: { top: 14, right: marginX, bottom: 16, left: marginX },
    tableWidth: usableWidth,
    head: [['S.No.', 'Team Name', 'Participant Name(s)', 'Department', 'College Name']],
    body: bodyRows,
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
      overflow: 'linebreak',
      valign: 'top',
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'left',
      valign: 'middle',
      cellPadding: { top: 3.5, right: 3, bottom: 3.5, left: 3 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 16, halign: 'center' },
      1: { cellWidth: 48, fontStyle: 'bold' },
      2: { cellWidth: 85 },
      3: { cellWidth: 48 },
      4: { cellWidth: 76 },
    },
  });

  // Draw consistent footer across every page
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);
    const footerLineY = pageHeight - 11;
    const footerTextY = pageHeight - 6.5;

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);

    doc.text(`DEXUS  ·  ${safeEventName}`, marginX, footerTextY, { align: 'left' });
    doc.text(`Generated: ${formattedDate}`, pageWidth / 2, footerTextY, { align: 'center' });
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, footerTextY, {
      align: 'right',
    });
  }

  return doc;
}

/**
 * Generates and downloads the official A4 landscape participant list PDF.
 */
export async function downloadEventParticipantsPdf({
  eventId = '',
  eventName = 'Event',
  teams = [],
  totalTeams,
  totalParticipants,
} = {}) {
  const logoDataUrl = await loadDexusLogoDataUrl();
  const doc = createEventParticipantsPdfDoc({
    eventName,
    teams,
    totalTeams,
    totalParticipants,
    logoDataUrl,
    generatedAt: new Date(),
  });
  const filename = formatEventPdfFilename(eventName, eventId);
  doc.save(filename);
  return { filename, pageCount: doc.getNumberOfPages() };
}
