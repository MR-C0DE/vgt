const { church } = require('../config/emailConfig');

const escapeHtml = value => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const safeSubjectPart = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
const linkStyle = 'color:#303030;text-decoration:underline;';
const paragraphStyle = 'margin:0 0 16px;font:16px/25px Georgia,"Times New Roman",serif;';
const sectionStyle = 'margin:24px 0 8px;font:bold 14px/20px Arial,Helvetica,sans-serif;';
const messageHtml = message => escapeHtml(message).replace(/\r\n|\r|\n/g, '<br>');

function letter({ title, language, body, footer = '' }) {
  return `<!doctype html>
<html lang="${language === 'en' ? 'en' : 'fr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} — ${church.name}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;color:#252525;">
  <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:24px 16px;">
      <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" align="center"><tr><td><![endif]-->
      <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width:560px;table-layout:fixed;border-collapse:collapse;">
        <tr><td align="left" style="padding:10px 0 18px;border-bottom:1px solid #bcbcbc;">
          <p style="margin:0;font:22px/28px Georgia,'Times New Roman',serif;color:#252525;">${church.name}</p>
        </td></tr>
        <tr><td align="left" style="padding:24px 0 12px;overflow-wrap:anywhere;word-wrap:break-word;">
          <h1 style="margin:0 0 22px;font:normal 28px/34px Georgia,'Times New Roman',serif;">${title}</h1>
          ${body}
        </td></tr>
        <tr><td align="left" style="padding:14px 0 0;border-top:1px solid #d4d4d4;font:13px/20px Arial,Helvetica,sans-serif;color:#555555;">
          ${footer}© ${new Date().getFullYear()} ${church.name}
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

function getAdminNotificationTemplate(formData, language = 'fr') {
  const fr = language !== 'en';
  const date = new Date().toLocaleString(fr ? 'fr-CA' : 'en-CA', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Toronto',
  });
  const name = [formData.firstname, formData.lastname].map(safeSubjectPart).join(' ');
  const email = escapeHtml(formData.email);
  const fields = [
    [fr ? 'De' : 'From', escapeHtml(name)],
    [fr ? 'Courriel' : 'Email', `<a href="mailto:${encodeURIComponent(formData.email).replace('%40', '@')}" style="${linkStyle}">${email}</a>`],
    [fr ? 'Téléphone' : 'Phone', escapeHtml(formData.telephone) || (fr ? 'Non fourni' : 'Not provided')],
    ['Date', date],
    [fr ? 'Objet' : 'Subject', escapeHtml(formData.object)],
  ];
  const rows = fields.map(([label, value]) => `<tr>
    <th scope="row" width="80" align="left" valign="top" style="padding:4px 8px 4px 0;font-weight:normal;color:#555555;">${label}</th>
    <td valign="top" style="padding:4px 0;">${value}</td>
  </tr>`).join('');

  return {
    subject: fr ? `Nouveau message de ${name}` : `New message from ${name}`,
    html: letter({
      title: fr ? 'Nouveau message reçu' : 'New message received', language,
      body: `<table aria-label="${fr ? 'Détails du message' : 'Message details'}" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;font:15px/22px Arial,Helvetica,sans-serif;">${rows}</table>
        <h2 style="${sectionStyle}">Message</h2>
        <p style='${paragraphStyle}'>${messageHtml(formData.message)}</p>
        <p style="margin:22px 0 12px;font:14px/22px Arial,Helvetica,sans-serif;"><a href="https://voiceofgodtabernacle.org/admin/messages" style="${linkStyle}">${fr ? 'Voir tous les messages' : 'View all messages'}</a></p>`,
      footer: `${escapeHtml(church.address)}<br>${escapeHtml(church.phone)} &nbsp;·&nbsp; ${escapeHtml(church.email)}<br>`,
    }),
  };
}

function getUserAutoReplyTemplate(formData, language = 'fr') {
  const fr = language !== 'en';
  const title = fr ? 'Confirmation de réception' : 'Receipt confirmation';
  const paragraphs = fr ? [
    'Salutations dans le nom précieux de notre Seigneur Jésus Christ,',
    'Nous avons bien reçu votre message. Nous le traitons et vous répondrons dans les plus brefs délais.',
    'D’ici là, que la grâce et la paix du Seigneur Jésus Christ soient avec vous. Que Dieu vous bénisse.',
  ] : [
    'Greetings in the precious name of our Lord Jesus Christ,',
    'We have received your message. We are reviewing it and will reply as soon as possible.',
    'Until then, may the grace and peace of the Lord Jesus Christ be with you. God bless you.',
  ];

  return {
    subject: `${title} - ${church.name}`,
    html: letter({
      title, language,
      body: `${paragraphs.map(line => `<p style='${paragraphStyle}'>${line}</p>`).join('')}
        <p style='${paragraphStyle}'>${fr ? 'Dans l’amour du Christ,' : 'In the love of Christ,'}<br>${church.name}</p>
        <h2 style="${sectionStyle}border-top:1px solid #d4d4d4;padding-top:16px;">${fr ? 'Copie de votre message' : 'A copy of your message'}</h2>
        <p style="margin:0 0 8px;font:14px/22px Arial,Helvetica,sans-serif;"><strong>${fr ? 'Objet' : 'Subject'}</strong> &nbsp;${escapeHtml(formData.object)}</p>
        <p style='${paragraphStyle}'>${messageHtml(formData.message)}</p>`,
    }),
  };
}

module.exports = { getAdminNotificationTemplate, getUserAutoReplyTemplate };
