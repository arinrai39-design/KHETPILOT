/**
 * Indian phone number validation, formatting, tel: links & WhatsApp click-to-chat helpers.
 * Note: Never claims calls or WhatsApp messages are sent automatically.
 */

export function normalizeIndianPhone(input) {
  if (!input) return '';
  const digits = String(input).replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return `+91${digits.slice(1)}`;
  }
  return '';
}

export function isValidIndianPhone(input) {
  return Boolean(normalizeIndianPhone(input));
}

export function formatPhoneDisplay(input) {
  const normalized = normalizeIndianPhone(input);
  if (!normalized) return input || '—';
  const local = normalized.slice(3);
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

export function getTelHref(input) {
  const normalized = normalizeIndianPhone(input);
  return normalized ? `tel:${normalized}` : null;
}

export function getWhatsAppHref(input, message = '') {
  const normalized = normalizeIndianPhone(input);
  if (!normalized) return null;
  const waDigits = normalized.replace('+', '');
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${waDigits}${encoded}`;
}

export function buildBookingWhatsAppMessage({ farmerName, machineName, bookingCode, date, village, amount }) {
  const parts = [
    `नमस्ते ${farmerName || 'किसान भाई'},`,
    `आपकी मशीन बुकिंग के लिए Dharti Agri Rentals (KHETPILOT) से संपर्क करें।`,
    bookingCode ? `बुकिंग कोड: ${bookingCode}` : '',
    machineName ? `मशीन: ${machineName}` : '',
    village ? `गाँव: ${village}` : '',
    date ? `तारीख: ${date}` : '',
    amount ? `अनुमानित राशि: ₹${amount}` : '',
    `धन्यवाद!`
  ].filter(Boolean);
  return parts.join('\n');
}

export function buildPaymentReminderMessage({ farmerName, balance, village }) {
  return [
    `नमस्ते ${farmerName || 'किसान भाई'},`,
    `Dharti Agri Rentals (KHETPILOT) की ओर से विनम्र स्मरण।`,
    village ? `गाँव: ${village}` : '',
    `आपकी बकाया राशि: ₹${Number(balance || 0).toLocaleString('en-IN')}`,
    `कृपया सुविधा अनुसार नकद या UPI से भुगतान करें। किसी सहायता के लिए हमसे संपर्क करें।`
  ].filter(Boolean).join('\n');
}
