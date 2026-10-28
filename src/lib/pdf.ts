import { jsPDF } from 'jspdf';

type QuoteData = {
  business: string;
  client: string;
  project: string;
  description: string;
  hours: number;
  rate: number;
  expenses: number;
  buffer: number;
  margin: number;
  tax: number;
  labor: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  logoUrl?: string | null;
  expiryDate?: string;
  scopeExclusions?: string;
  paymentTerms?: string;
};

const money = (n: number) =>
  new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
  }).format(Number.isFinite(n) ? n : 0);

export async function exportQuoteToPdf(q: QuoteData) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - margin * 2;
  let y = margin;

  const colors: Record<string, [number, number, number]> = {
    primary: [31, 58, 95],
    light: [238, 243, 249],
    mid: [89, 103, 122],
    dark: [23, 43, 73],
    border: [228, 233, 240],
    greenBg: [247, 252, 249],
    greenBorder: [220, 238, 230],
    greenText: [50, 103, 79],
    gray: [135, 146, 161],
  };

  // Logo area — if a logo URL is provided, fetch the image and place it;
  // otherwise fall back to the default "Q" brand mark.
  let logoPlaced = false;
  if (q.logoUrl) {
    try {
      const imgData = await fetchImageAsDataURL(q.logoUrl);
      if (imgData) {
        const fmt = detectFormat(imgData);
        if (fmt) {
          const logoW = 30;
          const logoH = 14;
          doc.addImage(imgData, fmt, margin, y, logoW, logoH);
          logoPlaced = true;
          y += logoH + 6;
        }
      }
    } catch {
      // If logo fails to load, fall through to the default brand mark
    }
  }

  if (!logoPlaced) {
    doc.setFillColor(...colors.primary);
    doc.roundedRect(margin, y, 10, 10, 3, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Q', margin + 5, y + 6.8, { align: 'center' });

    doc.setTextColor(...colors.gray);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.text('SIMPLE PRICING FOR SMALL BUSINESS', margin + 14, y + 3.5);

    doc.setTextColor(...colors.dark);
    doc.setFontSize(22);
    doc.text('QuoteWise', margin + 14, y + 9);

    y += 18;
  }

  doc.setDrawColor(...colors.border);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...colors.gray);

  doc.text('PREPARED BY', margin, y);
  doc.text('PREPARED FOR', margin + contentW * 0.35, y);
  doc.text('DATE', margin + contentW * 0.7, y);

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...colors.dark);

  const bizName = q.business || 'Your Business';
  const cliName = q.client || 'Client';
  const dateStr = new Date().toLocaleDateString('en-IE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  doc.text(doc.splitTextToSize(bizName, contentW * 0.3), margin, y);
  doc.text(doc.splitTextToSize(cliName, contentW * 0.3), margin + contentW * 0.35, y);
  doc.text(dateStr, margin + contentW * 0.7, y);

  y += 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...colors.gray);
  doc.text('PROJECT', margin, y);
  y += 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...colors.dark);
  doc.text(doc.splitTextToSize(q.project || 'Untitled project', contentW), margin, y);
  y += 6;

  if (q.description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...colors.mid);
    const descLines = doc.splitTextToSize(q.description, contentW);
    doc.text(descLines, margin, y);
    y += descLines.length * 4 + 2;
  }

  y += 4;

  type Row = { label: string; detail?: string; value: string; bold?: boolean; highlight?: boolean };
  const rows: Row[] = [
    { label: 'Labor', detail: `${q.hours} hrs × ${money(q.rate)}`, value: money(q.labor) },
    { label: 'Extra expenses', value: money(q.expenses) },
    { label: 'Contingency', detail: `${q.buffer}% buffer`, value: money(q.labor + q.expenses > 0 ? (q.labor + q.expenses) * (q.buffer / 100) : 0) },
    { label: 'Price before tax', value: money(q.subtotal), bold: true },
    { label: 'Estimated tax', detail: `${q.tax}%`, value: money(q.taxAmount) },
  ];

  for (const row of rows) {
    doc.setDrawColor(...colors.border);
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    const rowColor = row.bold ? colors.dark : colors.mid;
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.bold ? 10 : 9);
    doc.setTextColor(...rowColor);

    if (row.detail) {
      doc.text(row.label, margin, y);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...colors.gray);
      doc.text(row.detail, margin, y + 3.5);
    } else {
      doc.text(row.label, margin, y);
    }

    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(row.bold ? 10 : 9);
    doc.setTextColor(...(row.bold ? colors.dark : colors.dark));
    doc.text(row.value, pageW - margin, y, { align: 'right' });

    y += row.detail ? 5 : 3;
  }

  y += 3;

  doc.setFillColor(...colors.light);
  doc.roundedRect(margin, y, contentW, 14, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...colors.dark);
  doc.text('Estimated total', margin + 5, y + 9);
  doc.setFontSize(16);
  doc.text(money(q.total), pageW - margin - 5, y + 9, { align: 'right' });

  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...colors.gray);
  const disclaimer =
    'Estimate only. Confirm project scope, exclusions, payment terms, and applicable tax treatment before sending to your client.';
  doc.text(doc.splitTextToSize(disclaimer, contentW), margin, y);

  y += 8;

  if (q.expiryDate) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...colors.mid);
    const expiryStr = new Date(q.expiryDate + 'T00:00').toLocaleDateString('en-IE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    doc.text(`QUOTE VALID UNTIL: ${expiryStr}`, margin, y);
    y += 7;
  }

  const termsBlocks: { label: string; text: string }[] = [];
  if (q.scopeExclusions?.trim()) {
    termsBlocks.push({ label: 'SCOPE & EXCLUSIONS', text: q.scopeExclusions.trim() });
  }
  if (q.paymentTerms?.trim()) {
    termsBlocks.push({ label: 'PAYMENT TERMS', text: q.paymentTerms.trim() });
  }

  for (const block of termsBlocks) {
    if (y > pageW - 40) {
      doc.addPage();
      y = margin;
    }
    doc.setDrawColor(...colors.border);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...colors.gray);
    doc.text(block.label, margin, y);
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...colors.mid);
    const blockLines = doc.splitTextToSize(block.text, contentW);
    doc.text(blockLines, margin, y);
    y += blockLines.length * 4 + 4;
  }

  y += 2;

  doc.setDrawColor(...colors.border);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);
  y += 5;
  doc.setFontSize(6);
  doc.setTextColor(...colors.gray);
  doc.text('CREATED WITH QUOTEWISE', margin, y);
  doc.text('THANK YOU FOR YOUR BUSINESS', pageW - margin, y, { align: 'right' });

  const fileName = `QuoteWise_${(q.project || 'quote').replace(/[^a-z0-9]+/gi, '_')}_${dateStr.replace(/[^a-z0-9]+/gi, '-')}.pdf`;
  doc.save(fileName);
}

async function fetchImageAsDataURL(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return await blobToDataURL(blob);
  } catch {
    return null;
  }
}

function blobToDataURL(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

function detectFormat(dataUrl: string): 'PNG' | 'JPEG' | null {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  return null;
}
