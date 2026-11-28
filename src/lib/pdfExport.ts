import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Captures multi-page DOM sections inside the dedicated print/PDF container
 * and exports them as a crisp A4 Hindi PDF file.
 */
export async function exportKundliToPdf(
  pageElements: HTMLElement[],
  personName: string
): Promise<void> {
  if (!pageElements.length) {
    throw new Error('PDF निर्यात के लिए सामग्री उपलब्ध नहीं है।');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;

  for (let i = 0; i < pageElements.length; i++) {
    const el = pageElements[i];
    const dataUrl = await toPng(el, {
      quality: 0.98,
      pixelRatio: 2,
      backgroundColor: '#FFFFFF',
      cacheBust: true,
    });

    if (i > 0) {
      pdf.addPage();
    }

    const imgProps = pdf.getImageProperties(dataUrl);
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (imgProps.height * imgWidthMm) / imgProps.width;

    if (imgHeightMm <= pageHeightMm) {
      pdf.addImage(dataUrl, 'PNG', 0, 0, imgWidthMm, imgHeightMm);
    } else {
      const scaledWidth = (pageWidthMm * pageHeightMm) / imgHeightMm;
      const xOffset = (pageWidthMm - scaledWidth) / 2;
      pdf.addImage(dataUrl, 'PNG', xOffset, 0, scaledWidth, pageHeightMm);
    }
  }

  const safeFile = personName
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '') || 'Jatak';

  pdf.save(`Apni_Kundli_${safeFile}.pdf`);
}

/**
 * Progressive single-slot A4 PDF builder designed for 100–150 page Vedic Birth Chart Reports.
 * Renders one page at a time so browser memory stays low and the UI updates live progress.
 */
export async function exportFullReportToPdf(params: {
  totalPages: number;
  renderPageAt: (pageIndex: number) => Promise<HTMLElement | null>;
  personName: string;
  languageLabel?: 'hi' | 'en';
  onProgress?: (completed: number, total: number) => void;
  shouldAbort?: () => boolean;
}): Promise<{ exportedPages: number; aborted: boolean }> {
  const { totalPages, renderPageAt, personName, languageLabel = 'hi', onProgress, shouldAbort } = params;
  if (totalPages <= 0) {
    throw new Error('PDF निर्यात के लिए पृष्ठ उपलब्ध नहीं हैं।');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  let exportedPages = 0;

  for (let i = 0; i < totalPages; i++) {
    if (shouldAbort?.()) {
      return { exportedPages, aborted: true };
    }

    const el = await renderPageAt(i);
    if (!el) continue;

    const dataUrl = await toJpeg(el, {
      quality: 0.92,
      pixelRatio: 1.6,
      backgroundColor: '#FFFFFF',
      cacheBust: false,
    });

    if (exportedPages > 0) {
      pdf.addPage();
    }

    const imgProps = pdf.getImageProperties(dataUrl);
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (imgProps.height * imgWidthMm) / imgProps.width;

    if (imgHeightMm <= pageHeightMm) {
      pdf.addImage(dataUrl, 'JPEG', 0, 0, imgWidthMm, imgHeightMm, undefined, 'FAST');
    } else {
      const scaledWidth = (pageWidthMm * pageHeightMm) / imgHeightMm;
      const xOffset = (pageWidthMm - scaledWidth) / 2;
      pdf.addImage(dataUrl, 'JPEG', xOffset, 0, scaledWidth, pageHeightMm, undefined, 'FAST');
    }

    exportedPages++;
    onProgress?.(i + 1, totalPages);

    // Yield briefly to keep UI responsive and prevent browser watchdog stalls
    await new Promise<void>((resolve) => setTimeout(resolve, 4));
  }

  const safeFile = personName
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '') || 'Jatak';

  pdf.save(`Apni_Kundli_Complete_${languageLabel.toUpperCase()}_${safeFile}.pdf`);
  return { exportedPages, aborted: false };
}

/**
 * Exports dedicated white A4 printable DOM pages (used for Monthly & Yearly Panchang Calendar PDFs)
 * preserving crisp Devanagari & English typography.
 */
export async function exportDomPagesToPdf(
  pageElements: HTMLElement[],
  filenamePrefix: string
): Promise<void> {
  if (!pageElements.length) {
    throw new Error('PDF निर्यात के लिए पृष्ठ उपलब्ध नहीं हैं।');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;

  for (let i = 0; i < pageElements.length; i++) {
    const el = pageElements[i];
    const dataUrl = await toJpeg(el, {
      quality: 0.94,
      pixelRatio: 1.7,
      backgroundColor: '#FFFFFF',
      cacheBust: true,
    });

    if (i > 0) {
      pdf.addPage();
    }

    const imgProps = pdf.getImageProperties(dataUrl);
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (imgProps.height * imgWidthMm) / imgProps.width;

    if (imgHeightMm <= pageHeightMm) {
      pdf.addImage(dataUrl, 'JPEG', 0, 0, imgWidthMm, imgHeightMm, undefined, 'FAST');
    } else {
      const scaledWidth = (pageWidthMm * pageHeightMm) / imgHeightMm;
      const xOffset = (pageWidthMm - scaledWidth) / 2;
      pdf.addImage(dataUrl, 'JPEG', xOffset, 0, scaledWidth, pageHeightMm, undefined, 'FAST');
    }
  }

  const safeName =
    filenamePrefix
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, '_')
      .replace(/^_+|_+$/g, '') || 'Panchang_Calendar';

  pdf.save(`${safeName}.pdf`);
}

