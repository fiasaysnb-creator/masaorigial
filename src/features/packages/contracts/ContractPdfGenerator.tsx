import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ContractContent, ContractSection } from '../../../types';

const MARGIN = 15;
const BODY_FONT = 9;
const LINE_HEIGHT = 4.4;
const BOTTOM_LIMIT = 278;

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > BOTTOM_LIMIT) {
    doc.addPage();
    return MARGIN + 4;
  }
  return y;
}

function drawParagraph(doc: jsPDF, text: string, x: number, y: number, width: number): number {
  let cursorY = y;
  for (const paragraph of text.split('\n')) {
    const lines = doc.splitTextToSize(paragraph.trim(), width) as string[];
    for (const line of lines) {
      cursorY = ensureSpace(doc, cursorY, LINE_HEIGHT);
      doc.text(line, x, cursorY);
      cursorY += LINE_HEIGHT;
    }
  }
  return cursorY;
}

function drawSectionHeading(doc: jsPDF, title: string, y: number, width: number): number {
  const headingY = ensureSpace(doc, y, 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(33, 33, 33);
  const lines = doc.splitTextToSize(title.toUpperCase(), width) as string[];
  for (const line of lines) {
    doc.text(line, MARGIN, headingY + (lines.indexOf(line) * 4.5));
  }
  const afterTitle = headingY + lines.length * 4.5 + 1.5;
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, afterTitle, MARGIN + width, afterTitle);
  return afterTitle + 4;
}

function renderSection(doc: jsPDF, section: ContractSection, y: number, width: number): number {
  let cursorY = drawSectionHeading(doc, section.title, y, width);
  doc.setFontSize(BODY_FONT);
  doc.setTextColor(30, 30, 30);

  if (section.intro?.trim()) {
    doc.setFont('helvetica', 'normal');
    cursorY = drawParagraph(doc, section.intro.trim(), MARGIN, cursorY, width) + 1.5;
  }

  if (section.table) {
    const isRateTable = /biaya|rp\s?/i.test(section.table.rows[0]?.right || '');
    autoTable(doc, {
      startY: cursorY,
      head: [section.table.headers],
      body: section.table.rows.map(item => [item.left, item.right]),
      margin: { left: MARGIN, right: MARGIN, bottom: 20 },
      styles: { fontSize: 8.5, cellPadding: 2.1, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: [33, 33, 33], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: isRateTable ? 100 : 68, fontStyle: 'normal' },
        1: { cellWidth: isRateTable ? 80 : 112 },
      },
      theme: 'grid',
    });
    cursorY = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? cursorY) + 3;

    if (section.table.note?.trim()) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      cursorY = drawParagraph(doc, section.table.note.trim(), MARGIN, cursorY, width) + 2;
      doc.setFontSize(BODY_FONT);
    }
  }

  for (const item of section.clauses || []) {
    if (item.body.trim()) {
      doc.setFont('helvetica', 'bold');
      if (item.label.trim()) {
        cursorY = ensureSpace(doc, cursorY, LINE_HEIGHT * 2);
        doc.text(item.label.trim(), MARGIN, cursorY);
        cursorY += LINE_HEIGHT;
      }
      doc.setFont('helvetica', 'normal');
      cursorY = drawParagraph(doc, item.body.trim(), MARGIN, cursorY, width) + 1.5;
    } else if (item.label.trim()) {
      doc.setFont('helvetica', 'bold');
      cursorY = ensureSpace(doc, cursorY, LINE_HEIGHT + 2);
      doc.text(item.label.trim(), MARGIN, cursorY);
      cursorY += LINE_HEIGHT + 1;
    }
  }

  return cursorY + 4;
}

/**
 * Generates the A4 Surat Perjanjian Kontrak Kerja in an invoice-like layout
 * that stays legible on both desktop and mobile PDF viewers.
 */
export const generateContractPdf = async (content: ContractContent): Promise<Blob> => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const width = pageWidth - MARGIN * 2;

  // Header band
  doc.setFillColor(33, 33, 33);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(content.title || 'KONTRAK KERJA', MARGIN, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(content.subtitle || '', MARGIN, 20);
  if (content.contractNumber) {
    doc.text(content.contractNumber, pageWidth - MARGIN, 13, { align: 'right' });
  }
  doc.text(`Tgl. Efektif: ${content.effectiveDate || '-'}`, pageWidth - MARGIN, 20, { align: 'right' });

  let y = 32;

  // Parties table
  autoTable(doc, {
    startY: y,
    head: [['Pihak', 'Nama & Alamat']],
    body: [
      ['Pihak Pertama (Vendor)', `${content.parties.vendorName}\n${content.parties.vendorAddress}`],
      ['Pihak Kedua (Client)', `${content.parties.clientName}\n${content.parties.clientAddress}`],
    ],
    margin: { left: MARGIN, right: MARGIN, bottom: 20 },
    styles: { fontSize: 8.5, cellPadding: 2.2, lineColor: [220, 220, 220], lineWidth: 0.2 },
    headStyles: { fillColor: [33, 33, 33], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: 'bold' },
      1: { cellWidth: width - 48 },
    },
    theme: 'grid',
  });
  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 6;

  // Package / event details
  y = drawSectionHeading(doc, 'DETAIL PAKET & EVENT', y, width);
  autoTable(doc, {
    startY: y,
    body: [
      ['Nama Paket', content.packageDetails.packageName],
      ['Harga Paket', formatRupiah(content.packageDetails.packagePrice)],
      ['Durasi', content.packageDetails.duration],
      ['Tanggal Event', content.packageDetails.eventDate],
      ['Lokasi', content.packageDetails.location],
    ],
    margin: { left: MARGIN, right: MARGIN, bottom: 20 },
    styles: { fontSize: 8.5, cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.2 },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: width - 42 },
    },
    theme: 'grid',
  });
  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 6;

  // Definitions
  doc.setFontSize(BODY_FONT);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(33, 33, 33);
  y = drawParagraph(doc, content.agreementLine, MARGIN, y, width) + 1;
  doc.setFont('helvetica', 'normal');
  for (const definition of content.definitions) {
    if (!definition.trim()) continue;
    y = ensureSpace(doc, y, LINE_HEIGHT * 2);
    doc.text('-', MARGIN, y);
    y = drawParagraph(doc, definition.trim(), MARGIN + 5, y, width - 5) + 1;
  }
  y += 4;

  // Contract sections in exact order
  for (const section of content.sections) {
    y = renderSection(doc, section, y, width);
  }

  // Payment block
  y = drawSectionHeading(doc, 'PAYMENT (PEMBAYARAN)', y, width);
  doc.setFontSize(BODY_FONT);
  doc.setTextColor(30, 30, 30);
  if (content.payment.intro?.trim()) {
    doc.setFont('helvetica', 'normal');
    y = drawParagraph(doc, content.payment.intro.trim(), MARGIN, y, width) + 2;
  }
  autoTable(doc, {
    startY: y,
    body: [
      ['Skema Pembayaran', `${content.payment.dp}\n${content.payment.fullPayment}`],
      ['Rekening Pembayaran', `${content.payment.bankName} ${content.payment.accountNumber}\nAtas Nama: ${content.payment.accountHolder}`],
    ],
    margin: { left: MARGIN, right: MARGIN, bottom: 20 },
    styles: { fontSize: 8.5, cellPadding: 2.2, lineColor: [220, 220, 220], lineWidth: 0.2 },
    headStyles: { fillColor: [33, 33, 33], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: 'bold' },
      1: { cellWidth: width - 48 },
    },
    theme: 'grid',
  });
  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 6;

  // Closing
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(BODY_FONT);
  y = drawParagraph(doc, content.closing, MARGIN, y, width) + 10;

  // Signature
  y = ensureSpace(doc, y, 32);
  const half = width / 2;
  doc.setFont('helvetica', 'normal');
  doc.text('Pihak Pertama,', MARGIN, y);
  doc.text('Pihak Kedua,', MARGIN + half, y);
  doc.setFont('helvetica', 'bold');
  doc.text(content.signerName || content.parties.vendorName, MARGIN, y + 20);
  doc.text(content.parties.clientName, MARGIN + half, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(content.signerRole || '', MARGIN, y + 25);
  doc.text('CLIENT', MARGIN + half, y + 25);

  // Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, pageHeight - 16, pageWidth - MARGIN, pageHeight - 16);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(110, 110, 110);
    doc.text(`Dokumen kontrak kerja digital oleh ${content.parties.vendorName}`, MARGIN, pageHeight - 11);
    doc.text(`Halaman ${page} / ${pageCount}`, pageWidth - MARGIN, pageHeight - 11, { align: 'right' });
  }

  return doc.output('blob');
};

export default generateContractPdf;
