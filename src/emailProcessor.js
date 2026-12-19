import { classify } from './classifier.js';
import { extractTicketIds, lookupTicket } from './ticketService.js';
import { decide } from './decisionEngine.js';
import { generateReply } from './responseGenerator.js';
import { redact } from './privacyFilter.js';

export function processEmail(email, { index, exportedAt, asOf }) {
  const text = String(email.subject ?? '') + '\n' + String(email.body ?? '');
  const ids = extractTicketIds(text);
  const ticket = lookupTicket(ids, index);
  const { intent, risks } = classify(text);
  const result = decide({ intent, risks, ids, ticket, exportedAt, asOf, received: email.received });
  return {
    email_id: email.id, received_at: email.received, intent,
    ticket_id: ids.length === 1 ? ids[0] : null,
    ticket_status: ticket?.status ?? null,
    decision: result.decision, priority: result.priority,
    reply: redact(generateReply({ decision: result.decision, intent, ticket, risks, reason: result.reason, text })),
    reason: result.reason, requires_human: result.decision !== 'AUTO_REPLY',
    detected_risks: risks
  };
}
