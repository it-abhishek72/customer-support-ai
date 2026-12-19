export function redact(text) {
  return String(text ?? '').replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[REDACTED]')
    .replace(/\+?\d[\d ()-]{8,}\d/g, value => value.replace(/\D/g, '').length >= 10 ? '[REDACTED]' : value)
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[REDACTED]');
}
export function hasSensitiveIdentifier(text) {
  return /aadhaar|aadhar|\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/i.test(text);
}
