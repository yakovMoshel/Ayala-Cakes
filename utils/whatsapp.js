/** Site WhatsApp number, without a leading plus. */
export const WHATSAPP_PHONE = '972587995083';

/** Default text for the general site contact button. */
export const GENERAL_WHATSAPP_MESSAGE = 'היי אילה, הגעתי מהאתר ואשמח לקבל פרטים.';

/** WhatsApp "send message" link to the site number, with the text prefilled. */
export function whatsappMessageUrl(text) {
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(text)}`;
}

export const GENERAL_WHATSAPP_URL = whatsappMessageUrl(GENERAL_WHATSAPP_MESSAGE);
