// Small shared controls, so every screen looks and behaves the same way.
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { serviceFor } from '../domain/catalog';
import type { Status } from '../domain/types';
import { LOGOS } from './logos';

// Known services show their logo; anything typed in by hand falls back to its initials.
// Both are decorative because the service name is always written next to the tile.
export function ServiceTile({ name, large }: { name: string; large?: boolean }) {
  const logo = LOGOS[serviceFor(name)?.id ?? ''];
  return (
    <span className={`tile${large ? ' tile-large' : ''}`} style={{ background: logo?.background ?? 'var(--line)' }} aria-hidden="true">
      {logo ? <img src={logo.src} alt="" /> : name.trim().slice(0, 2)}
    </span>
  );
}

const BLOCKS = ['#ffb3a1', '#a5c8ff', '#b8ecc4', '#ffd9a0', '#e3c1ff'];
/** Background for the nth colored block. Always paired with dark text. */
export const blockColor = (i: number) => BLOCKS[i % BLOCKS.length];

export const STATUS_LABEL: Record<Status, string> = { active: 'Active', paused: 'Paused', cancelled: 'Cancelled', trial: 'Trial' };

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="toggle" onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

// The native <dialog> gives focus trapping, Escape to close and a backdrop for free.
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header className="row between">
        <h2 id={heading} className="modal-title">{title}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
