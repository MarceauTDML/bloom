import nodemailer, { Transporter } from 'nodemailer';
import { logger } from '../config/logger.config';

export interface AlertEmailPayload {
  to: string;
  subject: string;
  text: string;
}

const transporter: Transporter = nodemailer.createTransport({
  jsonTransport: true,
});

export const emailService = {
  async sendAlertEmail(payload: AlertEmailPayload): Promise<void> {
    try {
      const info = await transporter.sendMail({
        from: 'Bloom CRM <no-reply@bloom-agency.fr>',
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
      });

      logger.info(
        {
          to: payload.to,
          subject: payload.subject,
          messageId: info.messageId,
        },
        'Email d’alerte Bloom CRM traité'
      );
    } catch (error: unknown) {
      logger.error(
        { err: error, to: payload.to, subject: payload.subject },
        'Erreur lors de l’envoi d’alerte email'
      );
    }
  },
};
