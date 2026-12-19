import { appointmentState } from './ticketService.js';

export function decide({ intent, risks, ids, ticket, exportedAt, asOf, received }) {
  const review = reason => ({ decision: 'HUMAN_REVIEW', priority: 'NORMAL', reason });
  if (risks.includes('safety') || risks.includes('misconduct')) {
    return { decision: 'URGENT_ESCALATION', priority: 'HIGH', reason: 'Potential safety incident or serious misconduct requires prompt human attention.' };
  }
  if (risks.includes('possible_hazard')) return review('Possible appliance hazard requires human assessment.');
  const blocked = {
    refund: 'No refund transaction data is available.',
    cancellation: 'Cancellation requires an authorized human action.',
    complaint: 'Repeated unresolved complaint requires escalation to human complaint review.',
    documents: 'Document handling requires human review.',
    vendor_payment: 'Vendor payment is outside the service ticket data.',
    solicitation: 'Unrelated commercial solicitation.',
    installation: 'No booking procedure is provided.'
  };
  if (blocked[intent]) return review(blocked[intent]);
  if (risks.includes('sensitive_identifier') || risks.includes('repeated_complaint')) return review('Sensitive or repeated concern requires review.');
  if (intent !== 'service_status') return review('Request cannot be interpreted confidently.');
  if (ids.length !== 1 || !ticket) return review('No single exact matching ticket.');
  const exported = Date.parse(exportedAt), now = Date.parse(asOf), receivedMs = Date.parse(received);
  if (![exported, now, receivedMs].every(Number.isFinite) || exported > receivedMs ||
      receivedMs > now || now - exported > 24 * 60 * 60 * 1000) {
    return review('Ticket snapshot is unavailable or too old for a current reply.');
  }
  if (!['scheduled', 'awaiting_part', 'awaiting_documents', 'unassigned', 'closed'].includes(ticket.status)) return review('Unrecognized ticket status.');
  const state = appointmentState(ticket, asOf);
  if (ticket.status === 'scheduled' && state !== 'upcoming') return review('Appointment is past, in progress, or lacks a reliable time.');
  if (ticket.status === 'unassigned' || ticket.status === 'awaiting_documents') return review('Further human action or clarification is needed.');
  return { decision: 'AUTO_REPLY', priority: 'NORMAL', reason: 'Exact ticket match in a recent snapshot; draft describes recorded status only.' };
}
