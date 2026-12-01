import { google } from 'googleapis';

const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || 'primary';
const SCOPES = ['https://www.googleapis.com/auth/calendar.readonly'];

/**
 * Get an authenticated Google Calendar client
 * Uses Application Default Credentials (ADC) in Cloud Run,
 * or a service account key file locally (GOOGLE_APPLICATION_CREDENTIALS env var)
 */
async function getCalendarClient() {
  const auth = new google.auth.GoogleAuth({ scopes: SCOPES });
  const authClient = await auth.getClient();
  return google.calendar({ version: 'v3', auth: authClient as any });
}

/**
 * Get available time slots on a given date.
 * Returns free 1-hour windows within business hours (8am–5pm).
 */
export async function getAvailableSlots(date: string): Promise<string[]> {
  try {
    const calendar = await getCalendarClient();

    const dayStart = new Date(`${date}T08:00:00`);
    const dayEnd   = new Date(`${date}T17:00:00`);

    const freeBusy = await calendar.freebusy.query({
      requestBody: {
        timeMin: dayStart.toISOString(),
        timeMax: dayEnd.toISOString(),
        items: [{ id: CALENDAR_ID }],
      },
    });

    const busySlots = freeBusy.data.calendars?.[CALENDAR_ID]?.busy ?? [];

    const slots: string[] = [];
    let cursor = dayStart.getTime();

    while (cursor + 60 * 60 * 1000 <= dayEnd.getTime()) {
      const slotStart = cursor;
      const slotEnd   = cursor + 60 * 60 * 1000;

      const overlaps = busySlots.some((b: any) => {
        const bStart = new Date(b.start).getTime();
        const bEnd   = new Date(b.end).getTime();
        return slotStart < bEnd && slotEnd > bStart;
      });

      if (!overlaps) {
        const label = new Date(slotStart).toLocaleTimeString('en-TT', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: 'America/Port_of_Spain',
        });
        slots.push(label);
      }

      cursor = slotEnd;
    }

    return slots.length > 0 ? slots : ['No available slots on this date.'];
  } catch (error: any) {
    console.error('[Calendar] Error fetching slots:', error.message);
    return ['Unable to retrieve availability at this time.'];
  }
}
