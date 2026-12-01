import axios from 'axios';

const META_API_VERSION = 'v19.0';
const BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

/**
 * Send a plain text WhatsApp message via the Meta Cloud API
 */
export async function sendWhatsAppMessage(
  to: string,
  text: string,
  phoneNumberId: string,
  accessToken: string = process.env.META_ACCESS_TOKEN!
): Promise<void> {
  const url = `${BASE_URL}/${phoneNumberId}/messages`;

  try {
    await axios.post(
      url,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { body: text },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );
    console.log(`[Meta] Message sent to ${to}`);
  } catch (error: any) {
    console.error('[Meta] Failed to send message:', error.response?.data ?? error.message);
    throw error;
  }
}

/**
 * Parse an incoming Meta Webhook payload and extract the first message
 */
export function parseWebhookMessage(body: any): {
  from: string;
  text: string;
  phoneNumberId: string;
  waMessageId: string;
} | null {
  try {
    const entry    = body?.entry?.[0];
    const change   = entry?.changes?.[0]?.value;
    const message  = change?.messages?.[0];
    const metadata = change?.metadata;

    if (!message || message.type !== 'text') return null;

    return {
      from:          message.from,
      text:          message.text.body,
      phoneNumberId: metadata.phone_number_id,
      waMessageId:   message.id,
    };
  } catch {
    return null;
  }
}
