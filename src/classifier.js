import { hasSensitiveIdentifier } from './privacyFilter.js';

const definiteHazard = /\b(?:burning smell|smell(?:s|ing)? of burning|smoke|sparks?|sparking|electric(?:al)? (?:shock|fault|problem)|short circuit|caught fire|fire in|overheating|gas leak)\b|\bcurrent\s+(?:lag\s+raha\s+hai|aa\s+raha\s+hai)|\b(?:fridge|microwave|appliance|machine)\s+se\s+current\s+(?:lag\s+raha\s+hai|aa\s+raha\s+hai)|\bdhuaan\s+aa\s+raha\s+hai|\bjalne\s+ki\s+(?:smell|badbu)|\bbahut\s+garam\s+ho\s+raha\s+hai|\bchingari(?:\s+n इकल\s+rahi\s+hai|\s+nikal\s+rahi\s+hai)?|\bgas\s+ki\s+smell|\bgas\s+leak/i;
const uncertainHazard = /\b(?:smell|hot|heat|electric|power|shock|spark|fire|gas|fume|leak|awaaz)\b|\b(?:current|dhuaan|jalne|garam|chingari|badbu)\b/i;

export function classify(text) {
  const risks = [];
  if (definiteHazard.test(text)) risks.push('safety');
  else if (uncertainHazard.test(text) && /appliance|machine|microwave|fridge|washer|geyser|oven|kettle|ac\b|ticket|service|se\b/i.test(text)) risks.push('possible_hazard');
  if (/rude|misconduct|extra in cash|bribe|harass/i.test(text)) risks.push('misconduct');
  if (/third (?:visit|mail)|leak(?:ing)? again|repeated|consumer forum|disappointed/i.test(text)) risks.push('repeated_complaint');
  if (hasSensitiveIdentifier(text)) risks.push('sensitive_identifier');
  let intent = 'unknown';
  if (risks.includes('safety')) intent = 'safety';
  else if (risks.includes('misconduct')) intent = 'misconduct';
  else if (/refund|money back/i.test(text)) intent = 'refund';
  else if (/cancel/i.test(text)) intent = 'cancellation';
  else if (risks.includes('repeated_complaint') && /complaint|leak|disappointed|third|consumer forum/i.test(text)) intent = 'complaint';
  else if (/warranty|documents|aadhaar|aadhar/i.test(text)) intent = 'documents';
  else if (/invoice.*payment|payment reminder|overdue/i.test(text)) intent = 'vendor_payment';
  else if (/partnership|platform used|show you how/i.test(text)) intent = 'solicitation';
  else if (/installation|book installation/i.test(text)) intent = 'installation';
  else if (/status|scheduled|service|technician|kab aayega|kab hoga|kab ayega|visit|update|sr[ -]?\d/i.test(text)) intent = 'service_status';
  return { intent, risks };
}
