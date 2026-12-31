// Publishing a new version reloads any open copy of the page. Whatever dialog and
// half-typed form were open are handed over, so nothing typed is lost.
import type { Draft } from '../domain/types';
import type { Dialog } from './store';

interface Saved { path?: string; dialog?: Dialog; draft?: Draft }

export const open: Saved = {};
export let resumed: Saved = {};

/** Takes the resumed draft once; later forms start fresh. */
export function takeDraft() {
  const draft = resumed.draft;
  resumed = {};
  return draft;
}

export function start(render: () => void) {
  const hot = window.claude?.hot;
  hot?.snapshot(() => open);
  const begin = (data: unknown) => {
    resumed = (data ?? {}) as Saved;
    if (resumed.path) location.hash = resumed.path;
    render();
  };
  if (hot?.ready) hot.ready(begin);
  else begin(hot?.data);
}
