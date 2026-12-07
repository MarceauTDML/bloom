import { Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';

export interface QuotePdfData {
  reference: string;
  version: number;
  amountHT: Prisma.Decimal;
  vatRate: Prisma.Decimal;
  validUntil: Date | null;
  notes: string | null;
  opportunityTitle: string;
  opportunityReference: string;
  pole: string;
  companyName: string;
  companyAddress: string | null;
  companyCity: string | null;
  companyPostalCode: string | null;
  companyCountry: string;
  ownerName: string;
  ownerEmail: string;
}

export interface ContractRecapPdfData {
  reference: string;
  title: string;
  pole: string;
  annualValueHT: Prisma.Decimal;
  startDate: Date;
  endDate: Date;
  renewalStatus: string;
  npsScore: number | null;
  csatScore: number | null;
  performanceRecap: string | null;
  companyName: string;
  ownerName: string;
  projects: readonly {
    reference: string;
    name: string;
    status: string;
    performanceSummary: string | null;
    performanceMetrics: unknown;
  }[];
}

function formatEur(value: Prisma.Decimal): string {
  return `${Number(value.toFixed(2)).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

function formatDateFr(date: Date | null): string {
  if (!date) return 'Non définie';
  return date.toLocaleDateString('fr-FR');
}

function renderPdfToBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });
    doc.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on('error', (err: Error) => {
      reject(err);
    });

    build(doc);
    doc.end();
  });
}

export const pdfGeneratorService = {
  async generateQuotePdfBuffer(data: QuotePdfData): Promise<Buffer> {
    const vatAmount = data.amountHT.mul(data.vatRate).div(100);
    const totalTTC = data.amountHT.add(vatAmount);

    return renderPdfToBuffer((doc) => {
      doc.fontSize(22).fillColor('#111827').text('BLOOM AGENCY', { align: 'left' });
      doc.fontSize(10).fillColor('#6B7280').text('Agence Digitale B2B — Paris Saint-Cloud');
      doc.moveDown(1.5);

      doc.fontSize(16).fillColor('#111827').text(`DEVIS ${data.reference} (v${data.version})`);
      doc.fontSize(10).fillColor('#4B5563').text(`Date d’émission : ${formatDateFr(new Date())}`);
      doc.text(`Valable jusqu’au : ${formatDateFr(data.validUntil)}`);
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#111827').text('Client', { underline: true });
      doc.fontSize(10).fillColor('#374151').text(data.companyName);
      if (data.companyAddress) doc.text(data.companyAddress);
      if (data.companyPostalCode || data.companyCity) {
        doc.text(`${data.companyPostalCode ?? ''} ${data.companyCity ?? ''}`.trim());
      }
      doc.text(data.companyCountry);
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#111827').text('Objet de la proposition', { underline: true });
      doc.fontSize(10).fillColor('#374151').text(`Opportunité : ${data.opportunityReference} — ${data.opportunityTitle}`);
      doc.text(`Pôle d’expertise : ${data.pole}`);
      doc.text(`Interlocuteur Bloom : ${data.ownerName} (${data.ownerEmail})`);
      doc.moveDown(1.5);

      doc.fontSize(12).fillColor('#111827').text('Détail financier', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11).fillColor('#111827').text(`Montant HT : ${formatEur(data.amountHT)}`);
      doc.text(`TVA (${data.vatRate.toFixed(2)}%) : ${formatEur(vatAmount)}`);
      doc.fontSize(13).text(`Total TTC : ${formatEur(totalTTC)}`);
      doc.moveDown(1.2);

      if (data.notes) {
        doc.fontSize(11).fillColor('#111827').text('Conditions & Notes', { underline: true });
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#374151').text(data.notes);
      }
    });
  },

  async generateContractRecapPdfBuffer(data: ContractRecapPdfData): Promise<Buffer> {
    return renderPdfToBuffer((doc) => {
      doc.fontSize(20).fillColor('#111827').text('BLOOM AGENCY — BILAN CONTRACTUEL');
      doc.fontSize(10).fillColor('#6B7280').text('Rapport de performance & préparation renouvellement');
      doc.moveDown(1.5);

      doc.fontSize(14).fillColor('#111827').text(`${data.reference} — ${data.title}`);
      doc.fontSize(10).fillColor('#374151');
      doc.text(`Client : ${data.companyName}`);
      doc.text(`Pôle : ${data.pole}`);
      doc.text(`Valeur annuelle HT : ${formatEur(data.annualValueHT)}`);
      doc.text(`Période : ${formatDateFr(data.startDate)} au ${formatDateFr(data.endDate)}`);
      doc.text(`Statut renouvellement : ${data.renewalStatus}`);
      doc.text(`Account Manager : ${data.ownerName}`);
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#111827').text('Satisfaction Client', { underline: true });
      doc.fontSize(10).fillColor('#374151');
      doc.text(`NPS : ${data.npsScore !== null ? `${data.npsScore}/10` : 'Non renseigné'}`);
      doc.text(`CSAT : ${data.csatScore !== null ? `${data.csatScore}/5` : 'Non renseigné'}`);
      if (data.performanceRecap) {
        doc.moveDown(0.4);
        doc.text(`Synthèse : ${data.performanceRecap}`);
      }
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#111827').text('Projets & KPIs associés', { underline: true });
      doc.moveDown(0.4);
      if (data.projects.length === 0) {
        doc.fontSize(10).fillColor('#6B7280').text('Aucun projet rattaché à ce client.');
      } else {
        for (const project of data.projects) {
          doc.fontSize(10).fillColor('#111827').text(`• ${project.reference} — ${project.name} (${project.status})`);
          if (project.performanceSummary) {
            doc.fillColor('#374151').text(`  Bilan : ${project.performanceSummary}`);
          }
          if (project.performanceMetrics) {
            doc.fillColor('#4B5563').text(`  Métriques : ${JSON.stringify(project.performanceMetrics)}`);
          }
          doc.moveDown(0.4);
        }
      }
    });
  },
};
