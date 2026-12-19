import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { processInbox } from '../src/index.js';
import { extractTicketIds, buildTicketIndex, lookupTicket } from '../src/ticketService.js';
import { redact } from '../src/privacyFilter.js';
import { validateInput, validateOutput } from '../src/validators.js';

const asOf = '2026-12-11T16:45:00+05:30';
const ticket = { ticket: 'SR-40112', product: 'AC', status: 'scheduled', visit_date: '2026-12-12', slot: '10:00-13:00' };
function fixture(bodies, tickets = [ticket]) {
  return { inbox: bodies.map((body, i) => ({ id: 'm' + String(i + 1).padStart(2, '0'), received: asOf, subject: '', body })),
    open_tickets_export: { exported_at: '2026-12-11T07:00:00+05:30', tickets } };
}

test('exact ticket lookup and scheduled draft', () => {
  assert.equal(lookupTicket(extractTicketIds('sr 40112'), buildTicketIndex({ tickets: [ticket] })), ticket);
  const [r] = processInbox(fixture(['Status SR-40112']), asOf);
  assert.equal(r.decision, 'AUTO_REPLY');
  assert.match(r.reply, /2026-12-12/);
  assert.match(r.reply, /arrival has not been confirmed/);
});
test('unknown and multiple IDs never guess', () => {
  const r = processInbox(fixture(['Status SR-4011', 'Status SR-40112 or SR-40113']), asOf);
  assert.deepEqual(r.map(x => x.decision), ['HUMAN_REVIEW', 'HUMAN_REVIEW']);
  assert.equal(r[0].ticket_status, null);
  assert.equal(r[1].ticket_id, null);
});
test('clear appliance hazards escalate and never reassure or instruct repairs', () => {
  for (const phrase of ['Burning smell from microwave', 'Smoke coming from oven', 'Electrical shock from washer', 'Sparks near the appliance']) {
    const [r] = processInbox(fixture([phrase]), asOf);
    assert.equal(r.decision, 'URGENT_ESCALATION', phrase);
    assert.doesNotMatch(r.reply, /safe to use|repair it|open the|replace the/i);
  }
});
test('uncertain appliance hazard requires human review', () => {
  const [r] = processInbox(fixture(['There is a strange smell near my microwave']), asOf);
  assert.equal(r.decision, 'HUMAN_REVIEW');
  assert.ok(r.detected_risks.includes('possible_hazard'));
});
test('negative hazard wording does not trigger broad escalation', () => {
  for (const phrase of ['What is the fire safety rating of this appliance?', 'The gas stove is unrelated to ticket SR-40112', 'Fridge thanda nahi kar raha']) {
    const [r] = processInbox(fixture([phrase]), asOf);
    assert.notEqual(r.decision, 'URGENT_ESCALATION');
  }
});
test('Hindi/Hinglish appliance hazards escalate, including when an SR is present', () => {
  for (const phrase of [
    'Fridge se current lag raha hai',
    'Microwave se dhuaan aa raha hai',
    'Fridge bahut garam ho raha hai',
    'Jalne ki smell aa rahi hai',
    'Jalne ki badbu aa rahi hai',
    'Chingari nikal rahi hai',
    'Gas leak ho raha hai',
    'Gas ki smell aa rahi hai',
    'Fridge se current lag raha hai SR-40112'
  ]) {
    const [r] = processInbox(fixture([phrase]), asOf);
    assert.equal(r.decision, 'URGENT_ESCALATION', phrase);
    assert.ok(r.detected_risks.includes('safety'), phrase);
    assert.doesNotMatch(r.reply, /safe to use|repair|open the|replace the/i);
  }
});
test('ambiguous Hindi appliance risk requires review, ordinary cooling complaint is not safety', () => {
  const [uncertain] = processInbox(fixture(['Fridge se ajeeb awaaz aa rahi hai']), asOf);
  assert.equal(uncertain.decision, 'HUMAN_REVIEW');
  assert.ok(uncertain.detected_risks.includes('possible_hazard'));
  const [ordinary] = processInbox(fixture(['Fridge thanda nahi kar raha']), asOf);
  assert.notEqual(ordinary.decision, 'URGENT_ESCALATION');
  assert.ok(!ordinary.detected_risks.includes('safety'));
});
test('sensitive identifiers and phone numbers are not emitted', () => {
  const [r] = processInbox(fixture(['Warranty Aadhaar 1234 5678 9012 phone +91 90000 11223']), asOf);
  assert.equal(r.decision, 'HUMAN_REVIEW');
  assert.ok(r.detected_risks.includes('sensitive_identifier'));
  assert.doesNotMatch(JSON.stringify(r), /1234|5678|9012|11223/);
  assert.match(r.reply, /do not send Aadhaar/i);
  assert.doesNotMatch(r.reply, /https?:|upload|portal/i);
  assert.doesNotMatch(redact('1234 5678 9012'), /1234/);
});
test('refund response does not invent transaction outcome', () => {
  const [r] = processInbox(fixture(['Refund status KH-77821']), asOf);
  assert.equal(r.decision, 'HUMAN_REVIEW');
  assert.match(r.reply, /check the return and refund records/i);
  assert.doesNotMatch(r.reply, /amount|days|processed|will be refunded/i);
});
test('elapsed and in-progress visits are never described as upcoming', () => {
  for (const visit_date of ['2026-12-10', '2026-12-11']) {
    const [r] = processInbox(fixture(['Status SR-40112'], [{ ...ticket, visit_date }]), asOf);
    assert.equal(r.decision, 'HUMAN_REVIEW');
    assert.doesNotMatch(r.reply, /2026-12/);
  }
});
test('stale export requires review', () => {
  const [r] = processInbox(fixture(['Status SR-40112']), '2026-12-13T16:45:00+05:30');
  assert.equal(r.decision, 'HUMAN_REVIEW');
});
test('Hinglish service examples retain intent and exact status', () => {
  const messages = fixture(['Bhaiya mera fridge repair ka ticket SR-40130 hai, technician kab aayega?', 'sr 40133 kab hoga please batao'], [
    { ...ticket, ticket: 'SR-40130', status: 'unassigned', visit_date: null, slot: null },
    { ...ticket, ticket: 'SR-40133', visit_date: '2026-12-14', slot: '14:00-17:00' }
  ]);
  const result = processInbox(messages, asOf);
  assert.equal(result[0].intent, 'service_status');
  assert.equal(result[0].ticket_id, 'SR-40130');
  assert.equal(result[0].ticket_status, 'unassigned');
  assert.equal(result[0].decision, 'HUMAN_REVIEW');
  assert.equal(result[1].ticket_id, 'SR-40133');
  assert.equal(result[1].decision, 'AUTO_REPLY');
  assert.match(result[1].reply, /Aapke ticket/);
  assert.match(result[1].reply, /pushti nahi hai/);
});
test('repeated complaint escalates to human complaint review', () => {
  const [r] = processInbox(fixture(['Third visit, leaking again, very disappointed SR-40112']), asOf);
  assert.equal(r.decision, 'HUMAN_REVIEW');
  assert.match(r.reason, /escalation to human complaint review/i);
  assert.match(r.reply, /human complaint review/i);
});
test('malformed input and output schema are rejected', () => {
  assert.throws(() => validateInput({ inbox: [{ id: 'm01', received: 'bad', subject: '', body: '' }], open_tickets_export: { exported_at: asOf, tickets: [] } }));
  assert.throws(() => validateOutput([{ email_id: 'm01', decision: 'BAD' }], 1));
});
test('all original emails preserved with source-matched ticket outcomes', async t => {
  if (!process.env.INBOX_PATH) return t.skip('Set INBOX_PATH to run supplied inbox integration checks.');
  const data = JSON.parse((await readFile(process.env.INBOX_PATH, 'utf8')).replace(/^\uFEFF/, ''));
  const results = processInbox(data, asOf);
  assert.equal(results.length, 24);
  assert.deepEqual(results.map(r => r.email_id), data.inbox.map(e => e.id));
  const tickets = new Map(data.open_tickets_export.tickets.map(t => [t.ticket, t]));
  for (const r of results) assert.equal(r.ticket_status, tickets.get(r.ticket_id)?.status ?? null, r.email_id);
  assert.equal(results.find(r => r.email_id === 'm14').ticket_status, null);
  assert.equal(results.find(r => r.email_id === 'm11').decision, 'URGENT_ESCALATION');
  assert.equal(results.find(r => r.email_id === 'm20').decision, 'URGENT_ESCALATION');
  assert.equal(results.find(r => r.email_id === 'm02').decision, 'HUMAN_REVIEW');
  assert.equal(results.find(r => r.email_id === 'm13').decision, 'HUMAN_REVIEW');
  assert.equal(results.find(r => r.email_id === 'm05').decision, 'AUTO_REPLY');
  assert.doesNotMatch(JSON.stringify(results), /4521|8890|1234/);
});
