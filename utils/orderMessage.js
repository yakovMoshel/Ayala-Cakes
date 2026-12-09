import { toAbsoluteContentUrl } from '@/utils/siteUrl';

export const DELIVERY_OPTIONS = ['משלוח', 'איסוף עצמי'];

/** yyyy-mm-dd (from <input type="date">) → dd/mm/yyyy. */
function formatDate(value) {
  const [year, month, day] = String(value || '').split('-');
  return year && month && day ? `${day}/${month}/${year}` : '';
}

/** Today as yyyy-mm-dd in local time, for the date input's min. */
export function todayInputValue() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * WhatsApp text for a product order: one line per filled field, empty ones skipped.
 * @param {{ name: string, slug?: string }} product
 * @param {object} form - OrderPopup form state
 */
export function buildOrderMessage(product, form) {
  const notes = form.notes?.trim();
  const lines = [
    'היי אילה, הגעתי מהאתר ואשמח להזמין:',
    '',
    `*מוצר:* ${product.name}`,
    product.slug ? toAbsoluteContentUrl('/shop/products', product.slug) : '',
    form.flavor && `*טעם:* ${form.flavor}`,
    form.color && `*צבע:* ${form.color}`,
    form.filling?.length && `*מילוי:* ${form.filling.join(', ')}`,
    form.glutenFree && '*ללא גלוטן*',
    form.notDairy && '*ללא חלב*',
    form.eventDate && `*תאריך האירוע:* ${formatDate(form.eventDate)}`,
    form.delivery && `*${form.delivery}*`,
    notes && `*הערות:* ${notes}`,
    '',
    form.customerName?.trim() && `*שם:* ${form.customerName.trim()}`,
    form.phoneNumber?.trim() && `*טלפון:* ${form.phoneNumber.trim()}`,
  ];
  return lines
    .filter((line) => line !== false && line !== 0 && line !== undefined && line !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
