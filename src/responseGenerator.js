export function generateReply({ decision, intent, ticket, risks = [], reason = '', text = '' }) {
  if (decision === 'URGENT_ESCALATION') {
    return intent === 'safety'
      ? 'Thank you for reporting this. Please stop using the appliance and keep clear of it. If there is smoke or immediate danger, contact local emergency services. Your report needs urgent human attention.'
      : 'Thank you for raising this concern. It requires urgent review by our team.';
  }
  if (decision === 'HUMAN_REVIEW') {
    if (risks.includes('sensitive_identifier')) {
      return 'Thank you for contacting us. Please do not send Aadhaar or other sensitive identifiers in ordinary email. Our team will review your request and follow up.';
    }
    if (/refund/i.test(reason)) return 'Thank you for contacting us. Our team needs to check the return and refund records before confirming any status.';
    if (/No single exact matching ticket/i.test(reason)) return 'Thank you for contacting us. We could not match one ticket confidently. Please check the ticket ID so our team can review your request.';
    if (/complaint review/i.test(reason)) return 'Thank you for raising this again. We have flagged it for human complaint review.';
    if (/Possible appliance hazard/i.test(reason)) return 'Thank you for reporting this. Your message needs prompt human review. Please do not attempt repairs based on this automated draft.';
    return 'Thank you for contacting Kelvin Home Appliances. Your request needs a team review before we can provide a confirmed update.';
  }
  if (ticket.status === 'scheduled') {
    if (/kab aayega|kab hoga|kab ayega/i.test(text)) {
      return 'Aapke ticket ' + ticket.ticket + ' mein visit ' + ticket.visit_date + ' ko ' + ticket.slot +
        ' (India time) ke liye scheduled hai. Yeh record mein darj samay hai; technician ke aane ki pushti nahi hai.';
    }
    return 'The service record for ' + ticket.ticket + ' lists a visit on ' + ticket.visit_date +
      ' between ' + ticket.slot + ' (India time). This is the recorded schedule; technician arrival has not been confirmed.';
  }
  return 'The service record for ' + ticket.ticket + ' is ' + ticket.status.replaceAll('_', ' ') + '. No visit time is confirmed in the record.';
}
