import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildTicketIndex } from './ticketService.js';
import { processEmail } from './emailProcessor.js';
import { validateInput, validateOutput } from './validators.js';

export function processInbox(data, asOf) {
  validateInput(data);
  if (!Number.isFinite(Date.parse(asOf))) throw new Error('Invalid processing timestamp');
  const index = buildTicketIndex(data.open_tickets_export);
  const records = data.inbox.map(email => processEmail(email, {
    index, exportedAt: data.open_tickets_export.exported_at, asOf
  }));
  validateOutput(records, data.inbox.length);
  return records;
}

async function main() {
  const args = process.argv.slice(2);
  const option = (name, fallback) => {
    const pos = args.indexOf(name);
    if (pos < 0) return fallback;
    if (!args[pos + 1] || args[pos + 1].startsWith('--')) throw new Error('Missing option value');
    return args[pos + 1];
  };
  const input = resolve(option('--input', 'data/client-inbox.json'));
  const output = resolve(option('--output', 'output/results.json'));
  if (input.toLowerCase() === output.toLowerCase()) throw new Error('Input and output must differ');
  const asOf = option('--as-of', new Date().toISOString());
  const data = JSON.parse((await readFile(input, 'utf8')).replace(/^\uFEFF/, ''));
  const records = processInbox(data, asOf);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(records, null, 2) + '\n', 'utf8');
  console.log('Processed ' + records.length + ' emails. Drafts saved to ' + output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
