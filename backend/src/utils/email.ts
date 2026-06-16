import nodemailer from 'nodemailer';
import { config } from '../config';
import { logger } from '../config/logger';

const transporter = nodemailer.createTransport({
  host: 'smtp.sendgrid.net',
  port: 587,
  auth: {
    user: 'apikey',
    pass: config.sendgrid.apiKey || 'placeholder',
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (opts: EmailOptions): Promise<boolean> => {
  if (!config.sendgrid.apiKey) {
    logger.warn(`[Email] No API key — skipping email to ${opts.to}: "${opts.subject}"`);
    return false;
  }
  try {
    await transporter.sendMail({
      from: `"${config.sendgrid.fromName}" <${config.sendgrid.fromEmail}>`,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    logger.info(`[Email] Sent to ${opts.to}: "${opts.subject}"`);
    return true;
  } catch (err) {
    logger.error(`[Email] Failed to send to ${opts.to}:`, err);
    return false;
  }
};

// ─── Template helpers ─────────────────────────────────────────────────────────

export const invitationEmail = (opts: {
  toName: string;
  athleteName: string;
  role: string;
  inviteLink: string;
}): EmailOptions => ({
  to: '',
  subject: `You've been invited to ARIP by ${opts.athleteName}`,
  html: `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f1f5f9;padding:32px;border-radius:12px">
      <div style="text-align:center;margin-bottom:32px">
        <h1 style="color:#38bdf8;font-size:28px;margin:0">🏥 ARIP</h1>
        <p style="color:#94a3b8;margin:4px 0 0">Athlete Recovery Intelligence Platform</p>
      </div>
      <h2 style="color:#f1f5f9">You've been invited!</h2>
      <p style="color:#cbd5e1;line-height:1.6">
        <strong style="color:#38bdf8">${opts.athleteName}</strong> has invited you to join their
        recovery team on ARIP as their <strong style="color:#a78bfa">${opts.role}</strong>.
      </p>
      <p style="color:#cbd5e1;line-height:1.6">
        As a ${opts.role}, you'll be able to monitor their recovery progress, view assessments,
        and collaborate on their rehabilitation journey.
      </p>
      <div style="text-align:center;margin:32px 0">
        <a href="${opts.inviteLink}" 
           style="background:linear-gradient(135deg,#38bdf8,#818cf8);color:#0f172a;
                  padding:14px 32px;border-radius:8px;text-decoration:none;
                  font-weight:700;font-size:16px;display:inline-block">
          Accept Invitation
        </a>
      </div>
      <p style="color:#64748b;font-size:12px;text-align:center">
        This invitation expires in 7 days. If you did not expect this, please ignore this email.
      </p>
    </div>
  `,
});

export const medicationReminderEmail = (opts: {
  athleteName: string;
  medicationName: string;
  dosage: string;
  time: string;
}): Omit<EmailOptions, 'to'> => ({
  subject: `Medication Reminder: ${opts.medicationName}`,
  html: `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f1f5f9;padding:32px;border-radius:12px">
      <h1 style="color:#38bdf8">💊 Medication Reminder</h1>
      <p style="color:#cbd5e1">Hi ${opts.athleteName}, it's time for your medication.</p>
      <div style="background:#1e293b;border-radius:8px;padding:20px;margin:16px 0;border-left:4px solid #38bdf8">
        <p style="margin:4px 0;color:#94a3b8">Medication</p>
        <p style="margin:4px 0;color:#f1f5f9;font-size:20px;font-weight:700">${opts.medicationName}</p>
        <p style="margin:8px 0 4px;color:#94a3b8">Dosage</p>
        <p style="margin:4px 0;color:#a78bfa;font-size:16px">${opts.dosage}</p>
        <p style="margin:8px 0 4px;color:#94a3b8">Scheduled Time</p>
        <p style="margin:4px 0;color:#34d399;font-size:16px">${opts.time}</p>
      </div>
      <p style="color:#64748b;font-size:12px">Log your adherence in the ARIP app after taking your medication.</p>
    </div>
  `,
});

export const weeklyReportEmail = (opts: {
  athleteName: string;
  recoveryPct: number;
  mobilityScore: number;
  exerciseCompliance: number;
  reportLink: string;
}): Omit<EmailOptions, 'to'> => ({
  subject: `Your Weekly Recovery Report — ${new Date().toLocaleDateString()}`,
  html: `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f1f5f9;padding:32px;border-radius:12px">
      <h1 style="color:#38bdf8">📊 Weekly Recovery Summary</h1>
      <p style="color:#cbd5e1">Great work this week, ${opts.athleteName}!</p>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin:24px 0">
        <div style="background:#1e293b;border-radius:8px;padding:16px;text-align:center">
          <p style="margin:0;color:#94a3b8;font-size:12px">RECOVERY</p>
          <p style="margin:8px 0 0;font-size:32px;font-weight:700;color:#34d399">${opts.recoveryPct}%</p>
        </div>
        <div style="background:#1e293b;border-radius:8px;padding:16px;text-align:center">
          <p style="margin:0;color:#94a3b8;font-size:12px">MOBILITY</p>
          <p style="margin:8px 0 0;font-size:32px;font-weight:700;color:#38bdf8">${opts.mobilityScore}</p>
        </div>
        <div style="background:#1e293b;border-radius:8px;padding:16px;text-align:center">
          <p style="margin:0;color:#94a3b8;font-size:12px">COMPLIANCE</p>
          <p style="margin:8px 0 0;font-size:32px;font-weight:700;color:#a78bfa">${opts.exerciseCompliance}%</p>
        </div>
      </div>
      <div style="text-align:center;margin-top:24px">
        <a href="${opts.reportLink}" style="background:linear-gradient(135deg,#38bdf8,#818cf8);color:#0f172a;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700">View Full Report</a>
      </div>
    </div>
  `,
});
