import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { FullCertificateInfo } from './certificate-crypto';

/**
 * Generates an official, verifiable certificate in PDF format with an embedded
 * HMAC cryptographic verification QR code labeled "Scan to verify authenticity".
 */
export async function generateVerifiableCertificatePdf(
  info: FullCertificateInfo,
  qrCodeDataUrl: string
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // Landscape A4 dimensions: 841.89 x 595.28 points
  const width = 841.89;
  const height = 595.28;
  const page = pdfDoc.addPage([width, height]);

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontTimesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontTimesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // Outer primary border (Deep Navy)
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: rgb(0.08, 0.16, 0.36),
    borderWidth: 2.5,
    color: rgb(0.995, 0.995, 1.0),
  });

  // Inner decorative border (Classic Gold)
  page.drawRectangle({
    x: 30,
    y: 30,
    width: width - 60,
    height: height - 60,
    borderColor: rgb(0.82, 0.65, 0.22),
    borderWidth: 1.2,
  });

  // Subtle corner ornaments
  const cornerSize = 18;
  // Top-left
  page.drawRectangle({ x: 30, y: height - 30 - cornerSize, width: cornerSize, height: cornerSize, color: rgb(0.82, 0.65, 0.22) });
  // Top-right
  page.drawRectangle({ x: width - 30 - cornerSize, y: height - 30 - cornerSize, width: cornerSize, height: cornerSize, color: rgb(0.82, 0.65, 0.22) });
  // Bottom-left
  page.drawRectangle({ x: 30, y: 30, width: cornerSize, height: cornerSize, color: rgb(0.82, 0.65, 0.22) });
  // Bottom-right
  page.drawRectangle({ x: width - 30 - cornerSize, y: 30, width: cornerSize, height: cornerSize, color: rgb(0.82, 0.65, 0.22) });

  // Header Sub-banner
  const headerSubtitle = 'OFFICIAL VERIFIABLE RECORD • STATELESS CRYPTOGRAPHIC CERTIFICATION';
  const subWidth = fontBold.widthOfTextAtSize(headerSubtitle, 9);
  page.drawText(headerSubtitle, {
    x: (width - subWidth) / 2,
    y: height - 65,
    size: 9,
    font: fontBold,
    color: rgb(0.82, 0.65, 0.22),
  });

  // Main Certificate Title
  const titleText = `${info.type.toUpperCase()} CERTIFICATE`;
  const titleWidth = fontTimesBold.widthOfTextAtSize(titleText, 26);
  page.drawText(titleText, {
    x: (width - titleWidth) / 2,
    y: height - 102,
    size: 26,
    font: fontTimesBold,
    color: rgb(0.08, 0.16, 0.36),
  });

  // Certificate Registry / Serial Number
  const certNumberText = `Certificate Identifier: ${info.certNo}`;
  const certNumWidth = fontBold.widthOfTextAtSize(certNumberText, 10.5);
  page.drawText(certNumberText, {
    x: (width - certNumWidth) / 2,
    y: height - 124,
    size: 10.5,
    font: fontBold,
    color: rgb(0.4, 0.45, 0.55),
  });

  // Gold separator flourish line
  page.drawLine({
    start: { x: width / 2 - 140, y: height - 138 },
    end: { x: width / 2 + 140, y: height - 138 },
    thickness: 1.5,
    color: rgb(0.82, 0.65, 0.22),
  });

  // Lead-in statement
  const introLead = 'This is to certify and attest that the individual named below';
  const introWidth = fontTimesItalic.widthOfTextAtSize(introLead, 14);
  page.drawText(introLead, {
    x: (width - introWidth) / 2,
    y: height - 176,
    size: 14,
    font: fontTimesItalic,
    color: rgb(0.2, 0.2, 0.25),
  });

  // Applicant Name (prominent display)
  const nameDisplay = info.name.toUpperCase();
  const nameWidth = fontTimesBold.widthOfTextAtSize(nameDisplay, 28);
  page.drawText(nameDisplay, {
    x: (width - nameWidth) / 2,
    y: height - 222,
    size: 28,
    font: fontTimesBold,
    color: rgb(0.08, 0.16, 0.36),
  });

  // Elegant rule beneath name
  page.drawLine({
    start: { x: (width - nameWidth) / 2 - 25, y: height - 232 },
    end: { x: (width + nameWidth) / 2 + 25, y: height - 232 },
    thickness: 1,
    color: rgb(0.82, 0.65, 0.22),
  });

  // Certification prose body
  const bodyParagraph1 = `has been duly registered and certified under the official provisions governing ${info.type}.`;
  const p1Width = fontRegular.widthOfTextAtSize(bodyParagraph1, 13);
  page.drawText(bodyParagraph1, {
    x: (width - p1Width) / 2,
    y: height - 268,
    size: 13,
    font: fontRegular,
    color: rgb(0.18, 0.18, 0.22),
  });

  const bodyParagraph2 = 'All required credentials, identity verifications, and statutory criteria have been fulfilled according to established official standards.';
  const p2Width = fontRegular.widthOfTextAtSize(bodyParagraph2, 10.5);
  page.drawText(bodyParagraph2, {
    x: (width - p2Width) / 2,
    y: height - 292,
    size: 10.5,
    font: fontRegular,
    color: rgb(0.38, 0.4, 0.45),
  });

  // Left Details Column (Date, Authority, Security)
  const leftMargin = 68;
  page.drawText(`Date of Issue: ${info.issueDate}`, {
    x: leftMargin,
    y: height - 355,
    size: 11,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.15),
  });

  page.drawText(`Issuing Authority: ${info.authority || 'Competent Verification Authority'}`, {
    x: leftMargin,
    y: height - 375,
    size: 10,
    font: fontRegular,
    color: rgb(0.3, 0.3, 0.35),
  });

  page.drawText('Status: Cryptographically Verified & Active', {
    x: leftMargin,
    y: height - 395,
    size: 10,
    font: fontBold,
    color: rgb(0.08, 0.55, 0.25),
  });

  // Security & Tamper-Proof Notice
  page.drawText('CRYPTOGRAPHIC GUARANTEE:', {
    x: leftMargin,
    y: height - 435,
    size: 8.5,
    font: fontBold,
    color: rgb(0.3, 0.35, 0.45),
  });

  page.drawText('This certificate uses HMAC-SHA256 digital signing. Any modification of text, dates, or names', {
    x: leftMargin,
    y: height - 448,
    size: 8,
    font: fontRegular,
    color: rgb(0.45, 0.45, 0.5),
  });

  page.drawText('immediately breaks the cryptographic signature when scanned.', {
    x: leftMargin,
    y: height - 460,
    size: 8,
    font: fontRegular,
    color: rgb(0.45, 0.45, 0.5),
  });

  // Signature line on bottom left
  page.drawLine({
    start: { x: leftMargin, y: 88 },
    end: { x: leftMargin + 180, y: 88 },
    thickness: 1,
    color: rgb(0.25, 0.25, 0.25),
  });

  page.drawText('Authorized Signature & Seal', {
    x: leftMargin,
    y: 74,
    size: 9,
    font: fontBold,
    color: rgb(0.25, 0.25, 0.3),
  });

  // Embed QR Code in Bottom Right
  const qrImageBase64 = qrCodeDataUrl.split(',')[1];
  const qrImageBytes = Buffer.from(qrImageBase64, 'base64');
  const qrImage = await pdfDoc.embedPng(qrImageBytes);

  const qrSize = 108;
  const qrX = width - qrSize - 68;
  const qrY = 64;

  // White box container for QR code
  page.drawRectangle({
    x: qrX - 8,
    y: qrY - 22,
    width: qrSize + 16,
    height: qrSize + 30,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.82, 0.65, 0.22),
    borderWidth: 1.2,
  });

  page.drawImage(qrImage, {
    x: qrX,
    y: qrY,
    width: qrSize,
    height: qrSize,
  });

  // Exact required label: "Scan to verify authenticity"
  const qrLabel = 'Scan to verify authenticity';
  const labelWidth = fontBold.widthOfTextAtSize(qrLabel, 8);
  page.drawText(qrLabel, {
    x: qrX + (qrSize - labelWidth) / 2,
    y: qrY - 14,
    size: 8,
    font: fontBold,
    color: rgb(0.08, 0.16, 0.36),
  });

  return await pdfDoc.save();
}
