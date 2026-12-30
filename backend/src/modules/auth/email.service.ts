import { env } from '../../config/env';

interface SendPasswordResetEmailInput {
  to: string;
  userName: string;
  resetUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendPasswordResetEmail({
  to,
  userName,
  resetUrl,
}: SendPasswordResetEmailInput): Promise<void> {
  if (!env.resendApiKey) {
    // En desarrollo local sin RESEND_API_KEY, mostrar el enlace para facilitar pruebas
    console.log(
      `\n[DEV Password Reset] Enlace de recuperación para ${to} (expira en 30 min):\n${resetUrl}\n`
    );
    return;
  }

  const safeName = escapeHtml(userName.trim() || 'hola');
  const safeUrl = escapeHtml(resetUrl);

  const html = `
    <div style="background-color:#FFF6EB;padding:32px 16px;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#1F1612;">
      <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #EEDCC9;border-radius:24px;padding:32px;">
        <h1 style="margin:0 0 8px;font-size:22px;color:#FF5A26;">Planifica</h1>
        <h2 style="margin:0 0 16px;font-size:18px;color:#1F1612;">Restablece tu contraseña</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#6B5B53;">
          Hola <strong>${safeName}</strong>, recibimos una solicitud para restablecer la contraseña de tu cuenta en Planifica.
        </p>
        <p style="margin:0 0 24px;">
          <a href="${safeUrl}" style="display:inline-block;background-color:#FF5A26;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:9999px;">
            Restablecer contraseña
          </a>
        </p>
        <p style="margin:0 0 12px;font-size:12px;line-height:1.6;color:#6B5B53;">
          Este enlace es de un solo uso y expirará en <strong>30 minutos</strong>. Si no solicitaste este cambio, puedes ignorar este correo de forma segura.
        </p>
        <p style="margin:0;font-size:11px;line-height:1.5;color:#9A8478;word-break:break-all;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br />${safeUrl}
        </p>
      </div>
    </div>
  `;

  const text = [
    `Hola ${userName.trim() || ''},`,
    '',
    'Recibimos una solicitud para restablecer tu contraseña en Planifica.',
    `Abre este enlace (válido por 30 minutos y de un solo uso):`,
    resetUrl,
    '',
    'Si no solicitaste este cambio, puedes ignorar este correo.',
  ].join('\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.emailFrom,
      to: [to],
      subject: 'Restablece tu contraseña — Planifica',
      html,
      text,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    console.error(
      `[Resend] Error al enviar correo de recuperación (HTTP ${response.status}): ${errorBody}`
    );
  }
}
