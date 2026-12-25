import { sanitizeMailHtml } from '../security/safe-html';

/**
 * HTML-escape special characters for plain text content.
 */
function escapeHtml(str) {
  const text = String(str ?? '');
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Sanitize mail content: HTML-escape plain text, whitelist-sanitize HTML.
 */
function sanitizeContent(mail) {
  if (mail.message) {
    return sanitizeMailHtml(mail.message);
  }
  if (mail.text) {
    return escapeHtml(mail.text);
  }
  return '';
}

/** Whether someone wrote anything in this draft; an untouched one may be replaced. */
export const hasWriting = (draft) => Boolean(
  draft.toMail?.trim()
  || draft.subject?.trim()
  || draft.content?.replace(/<(?!img)[^>]*>|&nbsp;/gi, '').trim()
);

let lastPrefill = '';

/**
 * Put a reply or a forward on the compose page. If the user has a message of
 * their own there, `confirmDiscard` decides whether it may be replaced; an
 * untouched prefill is replaced without asking.
 * @returns {Promise<boolean>} Whether the compose page now holds `fields`
 */
export async function prefillDraft(draft, fields, confirmDiscard) {
  if (hasWriting(draft) && JSON.stringify(draft) !== lastPrefill && !await confirmDiscard()) return false;
  Object.assign(draft, { toName: '', toMail: '' }, fields);
  lastPrefill = JSON.stringify(draft);
  return true;
}

/**
 * Build the send-mail model for replying to an email.
 * @param {Object} mail - The mail object (curMail)
 * @param {string} replyLabel - Translated "Reply" label
 * @returns {Object} Fields to assign onto sendMailModel
 */
export function buildReplyModel(mail, replyLabel) {
  const emailRegex = /(.+?) <(.+?)>/;
  let toMail = mail.originalSource || '';
  let toName = "";
  const match = emailRegex.exec(mail.source);
  if (match) {
    toName = match[1];
    toMail = match[2];
  }
  const safeContent = sanitizeContent(mail);
  return {
    toName,
    toMail,
    subject: `${replyLabel}: ${mail.subject}`,
    contentType: mail.message ? 'html' : 'rich',
    content: safeContent
      ? `<p><br></p><blockquote>${safeContent}</blockquote><p><br></p>`
      : '',
  };
}

/**
 * Build the send-mail model for forwarding an email.
 * @param {Object} mail - The mail object (curMail)
 * @param {string} forwardLabel - Translated "Forward" label
 * @returns {Object} Fields to assign onto sendMailModel
 */
export function buildForwardModel(mail, forwardLabel) {
  return {
    subject: `${forwardLabel}: ${mail.subject}`,
    contentType: mail.message ? 'html' : 'text',
    content: sanitizeContent(mail),
  };
}
