// Sends one subscription's reminder to Google Calendar. An event is replaced rather than
// edited, because the connector cannot change how an existing event repeats.
import { eventFor, inSync, linkFor, wantsEvent } from '../domain/calendar';
import type { CalendarLink, Subscription } from '../domain/types';
import type { Mcp } from './platform';

const SERVER = 'Google Calendar';

const codeOf = (e: unknown) => (e as { code?: string } | null)?.code;

async function remove(mcp: Mcp, eventId: string) {
  try {
    await mcp.callTool(SERVER, 'delete_event', { eventId });
  } catch (e) {
    // The tool itself refusing most often means the event was already deleted by hand.
    // Connection and permission problems have other codes and must be reported.
    if (codeOf(e) !== 'tool_error' || !/not.?found|gone|deleted|404|410/i.test(String((e as { message?: string }).message))) throw e;
  }
}

function eventId(result: Awaited<ReturnType<Mcp['callTool']>>): string {
  let value = result.payload as { id?: unknown; event?: { id?: unknown } } | string | undefined;
  if (typeof value === 'string') value = JSON.parse(value) as { id?: unknown };
  const id = typeof value === 'object' ? value?.id ?? value?.event?.id : undefined;
  if (typeof id !== 'string') throw { code: 'no_id' };
  return id;
}

/** Brings one plan's event up to date. `onLink` is called after each step that changed the calendar. */
export async function syncOne(mcp: Mcp, s: Subscription, enabled: boolean, onLink: (link: CalendarLink | undefined) => void) {
  if (inSync(s, enabled)) return;
  if (s.calendar) {
    await remove(mcp, s.calendar.eventId);
    onLink(undefined);
  }
  if (wantsEvent(s, enabled)) onLink(linkFor(s, eventId(await mcp.callTool(SERVER, 'create_event', eventFor(s)))));
}

export function explain(e: unknown): string {
  switch (codeOf(e)) {
    case 'server_not_connected':
    case 'server_not_found':
      return 'Google Calendar is not connected to your Claude account. Connect it in Claude under Settings, Connectors, then retry.';
    case 'needs_reauth':
      return 'Your Google Calendar sign-in has expired. Reconnect it in Claude under Settings, Connectors, then retry.';
    case 'consent_required':
    case 'approval_required':
    case 'cancelled':
    case 'not_in_manifest':
      return 'Google Calendar access was not allowed for this page. Retry and choose Allow when asked.';
    case 'no_id':
      return 'Google Calendar answered in a form this app does not recognize. Check your calendar for a new event before retrying.';
    case 'rate_limited':
      return 'Too many calendar requests at once. Wait a moment, then retry.';
    default:
      return 'Google Calendar could not be updated. Your subscriptions are safe; retry in a moment.';
  }
}
