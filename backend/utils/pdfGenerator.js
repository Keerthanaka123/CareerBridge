const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generates an authentic, formatted PDF study guide on disk using PDFKit.
 */
function generateStudyPdf({ filePath, title, categoryName, summary, points = [], formulas = [] }) {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    doc
      .fillColor('#0B1D3A')
      .fontSize(22)
      .text('CareerBridge Learning Academy', { align: 'left' });
    doc
      .fillColor('#C59B27')
      .fontSize(10)
      .text('Learn. Practise. Assess. Connect. Grow.', { align: 'left' });

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#C59B27').lineWidth(1.5).stroke();
    doc.moveDown(1);

    doc.fillColor('#64748B').fontSize(11).text(`Category: ${categoryName}`);
    doc.fillColor('#0B1D3A').fontSize(18).text(title);
    doc.moveDown(0.75);

    doc.fillColor('#1E293B').fontSize(12).text('Module Summary', { underline: true });
    doc.moveDown(0.3);
    doc.fontSize(11).text(summary || 'Comprehensive study notes prepared by CareerBridge.');
    doc.moveDown(1);

    if (formulas.length > 0) {
      doc.fillColor('#0B1D3A').fontSize(12).text('Key Formulas & Concepts', { underline: true });
      doc.moveDown(0.3);
      formulas.forEach((f, idx) => {
        doc.fillColor('#1E293B').fontSize(10.5).text(`${idx + 1}. ${f.label}: ${f.expression}`);
      });
      doc.moveDown(1);
    }

    if (points.length > 0) {
      doc.fillColor('#0B1D3A').fontSize(12).text('Important Revision Points', { underline: true });
      doc.moveDown(0.3);
      points.forEach((pt) => {
        doc.fillColor('#1E293B').fontSize(10.5).text(`• ${pt}`);
        doc.moveDown(0.2);
      });
    }

    doc.moveDown(2);
    doc
      .fillColor('#64748B')
      .fontSize(9)
      .text('Generated for CareerBridge students. Keep learning and practising!', { align: 'center' });

    doc.end();

    stream.on('finish', () => {
      const stats = fs.statSync(filePath);
      resolve({ fileSizeBytes: stats.size });
    });
    stream.on('error', reject);
  });
}

module.exports = { generateStudyPdf };
