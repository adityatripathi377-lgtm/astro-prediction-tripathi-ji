import { toPng } from 'html-to-image';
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
