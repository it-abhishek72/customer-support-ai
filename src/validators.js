export function validateInput(data) {
  if (!Array.isArray(data?.inbox) || !Array.isArray(data?.open_tickets_export?.tickets)) throw new Error('Invalid inbox or ticket export');
  if (!Number.isFinite(Date.parse(data.open_tickets_export.exported_at))) throw new Error('Invalid export timestamp');
  const ids = new Set();
  for (const email of data.inbox) {
    if (!/^m\d{2,6}$/.test(email.id) || ids.has(email.id) ||
        !Number.isFinite(Date.parse(email.received)) ||
        typeof email.subject !== 'string' || typeof email.body !== 'string') {
      throw new Error('Invalid or duplicate email record');
    }
    ids.add(email.id);
  }
}

export function validateOutput(records, expected) {
  if (!Array.isArray(records) || records.length !== expected ||
      new Set(records.map(r => r.email_id)).size !== expected) throw new Error('Output count or identity mismatch');
  const decisions = new Set(['AUTO_REPLY', 'HUMAN_REVIEW', 'URGENT_ESCALATION']);
  const intents = new Set(['unknown', 'safety', 'misconduct', 'refund', 'cancellation', 'complaint', 'documents', 'vendor_payment', 'solicitation', 'installation', 'service_status']);
  const priorities = new Set(['NORMAL', 'HIGH']);
  const fields = ['email_id', 'received_at', 'intent', 'ticket_id', 'ticket_status', 'decision', 'priority', 'reply', 'reason', 'requires_human', 'detected_risks'];
  for (const record of records) {
    if (!record || fields.some(field => !(field in record)) ||
        typeof record.email_id !== 'string' || !Number.isFinite(Date.parse(record.received_at)) ||
        !intents.has(record.intent) || !(record.ticket_id === null || /^SR-\d+$/.test(record.ticket_id)) ||
        !(record.ticket_status === null || typeof record.ticket_status === 'string') ||
        !decisions.has(record.decision) || !priorities.has(record.priority) ||
        typeof record.reply !== 'string' || typeof record.reason !== 'string' ||
        typeof record.requires_human !== 'boolean' || !Array.isArray(record.detected_risks) ||
        record.requires_human !== (record.decision !== 'AUTO_REPLY')) throw new Error('Invalid output record schema');
  }
}
