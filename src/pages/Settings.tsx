import { CalendarCheck, Download, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { Toggle } from '../components/ui';
import { fromJson, toCsv, toJson } from '../domain/backup';
import { inSync, wantsEvent } from '../domain/calendar';
import { capability, hosted, needsSignIn, website, type Downloads } from '../state/platform';
import { calendarAvailable, useStore } from '../state/store';

// Outside claude.ai the browser saves files itself.
const browserDownloads: Downloads = {
  async save({ filename, data }) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data]));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  },
};

export function Settings() {
  const { list, today, dispatch, notify, calendarOn, setCalendar, retryCalendar, calendarBusy, calendarError } = useStore();
  const [downloads, setDownloads] = useState<Downloads | null>(hosted() ? null : browserDownloads);
  useEffect(() => { if (hosted()) capability<Downloads>('downloads').then(setDownloads, () => {}); }, []);

  const tracked = list.filter((s) => wantsEvent(s, true)).length;
  const done = list.filter((s) => s.calendar && inSync(s, true)).length;
  const outstanding = list.filter((s) => !inSync(s, calendarOn)).length;

  const save = async (kind: 'json' | 'csv') => {
    try {
      await downloads!.save({ filename: `subscriptions-${today}.${kind}`, data: kind === 'json' ? toJson(list) : toCsv(list) });
      notify('File saved.');
    } catch (e) {
      if ((e as { code?: string })?.code !== 'declined') notify('The file could not be saved here. Try again from a browser on a computer.');
    }
  };

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const found = fromJson(await file.text());
    input.value = '';
    if (!found?.length) return notify('No subscriptions were found in that file. Choose a .json backup saved from this page.');
    if (dispatch({ type: 'import', list: found })) notify(`${found.length} subscription${found.length === 1 ? '' : 's'} restored from the backup.`);
  };

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Settings</h1>
          <p>{needsSignIn ? 'Who can see this list, and a copy of your data.' : 'Reminders that reach you, and a copy of your data.'}</p>
        </div>
      </header>

      {!needsSignIn && <section className="card">
        <div className="row between gap">
          <h2>Google Calendar reminders</h2>
          {calendarAvailable() && <Toggle checked={calendarOn} label="Google Calendar reminders" onChange={(on) => void setCalendar(on)} />}
        </div>
        <p>Adds each renewal to your Google Calendar. You get a phone notification and an email at 9 AM, the number of days ahead you chose for that plan.</p>
        {!calendarAvailable() && <p className="muted">Available when the app is opened from claude.ai.</p>}
        <div role="status" className="plain-status">
          {calendarBusy && <p>Updating your calendar…</p>}
          {!calendarBusy && calendarOn && !calendarError && outstanding === 0 && <p className="row gap-small"><CalendarCheck size={20} aria-hidden="true" /> {tracked ? `${done} of ${tracked} reminders are in your calendar.` : 'New subscriptions will be added to your calendar.'}</p>}
          {!calendarBusy && calendarError && <p className="error">{calendarError}</p>}
        </div>
        {!calendarBusy && (calendarError || outstanding > 0) && <button type="button" className="button secondary start" onClick={retryCalendar}>Retry calendar update</button>}
        <p className="muted">Turning this off removes the events it added. It never touches your other events.</p>
      </section>}

      <div className="panels">
      {needsSignIn && (
        <section className="card">
          <h2>Email reminders</h2>
          <p>A reminder is emailed between 9 and 10 AM Pacific, the number of days ahead chosen for each plan. Open a subscription to change its reminder.</p>
        </section>
      )}

      {needsSignIn && (
        <section className="card">
          <h2>Shared list</h2>
          <p>Everyone with access sees and edits the same subscriptions and budget.</p>
          <button type="button" className="button secondary start" onClick={() => void website().then((site) => site.leave())}>Sign out on this device</button>
        </section>
      )}

      <section className="card">
        <h2>Your data</h2>
        <p>{list.length ? `${list.length} subscription${list.length === 1 ? '' : 's'}, with prices, notes and cost history.` : 'Nothing saved yet.'}</p>
        <div className="row gap wrap">
          {downloads && (
            <>
              <button type="button" className="button secondary" disabled={!list.length} onClick={() => void save('json')}><Download size={20} aria-hidden="true" /> Save a backup</button>
              <button type="button" className="button secondary" disabled={!list.length} onClick={() => void save('csv')}><Download size={20} aria-hidden="true" /> Export spreadsheet (CSV)</button>
            </>
          )}
          <label className="button secondary file"><Upload size={20} aria-hidden="true" /> Restore a backup<input type="file" accept=".json,application/json" onChange={(e) => void load(e)} /></label>
        </div>
        <p className="muted">Restoring updates matching subscriptions and adds missing ones. It does not delete anything.</p>
      </section>
      </div>
    </>
  );
}
