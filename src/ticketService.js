export function extractTicketIds(text) {
  return [...new Set([...text.matchAll(/\bSR[ -]?(\d+)\b/gi)].map(m => 'SR-' + m[1]))];
}

export function buildTicketIndex(exportData) {
  const index = new Map();
  for (const ticket of exportData.tickets) {
    if (!/^SR-\d+$/.test(ticket.ticket) || index.has(ticket.ticket)) {
      throw new Error('Invalid or duplicate ticket ID in export');
    }
    index.set(ticket.ticket, ticket);
  }
  return index;
}

export function lookupTicket(ids, index) {
  return ids.length === 1 ? index.get(ids[0]) ?? null : null;
}

// Export dates and slots are local to the supplied Indian service region.
export function appointmentState(ticket, asOf) {
  if (ticket?.status !== 'scheduled') return 'not_scheduled';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ticket.visit_date ?? '') ||
      !/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(ticket.slot ?? '')) return 'unknown';
  const [start, end] = ticket.slot.split('-');
  const startMs = Date.parse(ticket.visit_date + 'T' + start + ':00+05:30');
  const endMs = Date.parse(ticket.visit_date + 'T' + end + ':00+05:30');
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 'unknown';
  const now = Date.parse(asOf);
  return now >= endMs ? 'expired' : now >= startMs ? 'in_progress' : 'upcoming';
}
