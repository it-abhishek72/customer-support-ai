# Kelvin customer support drafts

A local Node.js batch processor for the Kelvin Home Appliances inbox. Three staff handle roughly 1,800 emails per week. This prototype produces structured draft replies and review recommendations. It never sends email.

## Setup

Install Node.js 20 or newer. No credentials or dependencies are required. Run from this directory.

~~~powershell
npm install
npm test
npm start -- --input "C:\path\to\client-inbox.json"
~~~

Alternatively put the supplied file at data/client-inbox.json and run npm start. The raw inbox is intentionally excluded from this project because it contains personal data. Keep it in an approved location.

The checked-in result is a historical demonstration for December 11, 2026 at 16:45 India time. It is not current service information. Reproduce it with:

~~~powershell
npm start -- --input "C:\path\to\client-inbox.json" --as-of "2026-12-11T16:45:00+05:30"
~~~

The default clock is the current time, so the December 11 export is now stale and will route service-status requests to review. Override the destination with --output path. Set INBOX_PATH to the supplied inbox path when running npm test to run the real-inbox integration checks. This input contains personal data and is intentionally not committed.

## Architecture

The CLI reads JSON and validates identities. The processor extracts exact ticket IDs, classifies the message, checks the ticket snapshot and clock, then applies decision rules. A template generator creates drafts and a privacy filter removes identifier patterns. Output validation checks record counts and decisions before writing JSON.

- src/index.js handles files and batch processing.
- classifier.js recognizes common English and Hinglish cues.
- ticketService.js handles exact lookup and appointment times.
- decisionEngine.js chooses a disposition.
- responseGenerator.js creates conservative drafts.
- privacyFilter.js and validators.js handle data minimization and validation.

## Example record

~~~json
{
  "email_id": "m05",
  "received_at": "2026-12-11T09:05:00+05:30",
  "intent": "service_status",
  "ticket_id": "SR-40087",
  "ticket_status": "scheduled",
  "decision": "AUTO_REPLY",
  "priority": "NORMAL",
  "reply": "The service record for SR-40087 lists a visit on 2026-12-12 between 14:00-17:00 (India time). This is the recorded schedule; technician arrival has not been confirmed.",
  "reason": "Exact ticket match in a recent snapshot; draft describes recorded status only.",
  "requires_human": false,
  "detected_risks": []
}
~~~

AUTO_REPLY means a draft is eligible for automation after integration approval. HUMAN_REVIEW and URGENT_ESCALATION require staff attention. All three produce drafts only. An unmatched ID is retained when unambiguous, with null ticket_status. Multiple IDs yield null ticket_id.

## Decisions and limitations

The export is authoritative for its snapshot. A 24-hour maximum age is a conservative prototype assumption, measured at processing time. Scheduled visits must still be in the future. The local slot timezone is India time. The export must precede the email, and the processing clock must not precede receipt. An in-progress slot requires review. A scheduled record cannot establish technician arrival. The historical sample has 8 auto drafts, 14 reviews and 2 urgent escalations.

Rules cover the supplied English and Hinglish service examples and a small set of explicit hazards. Uncertain appliance-risk wording requires human review. Coverage remains limited and cannot authenticate customers, verify ticket ownership, check live scheduling, inspect attachments or verify refunds. Replies for supported Hinglish appointment requests are localized, while review drafts remain English. No secure upload channel is supplied, so the document reply advises against ordinary email without naming a channel. The pattern filter is a secondary precaution, not comprehensive personal-data detection. Avoid storing raw emails or exposing output to unauthorized readers.

## Future improvements

Connect an approved live ticket system and identity checks, add a review interface and test with representative multilingual cases. Introduce ingestion, durable queues, idempotency and monitoring before production. See CLIENT_NOTE.md for the proposed deployment and cost approach. PLAN.md records the initial case review.
