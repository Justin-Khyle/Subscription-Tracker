import { useState } from 'react';
import { formatCents, parsePrice } from '../domain/money';
import { totals } from '../domain/subscriptions';
import { useStore } from '../state/store';
import { Modal } from './ui';

/** How average monthly spending compares with the budget. */
export function Budget() {
  const { list, budgetCents, open } = useStore();
  const edit = () => open({ kind: 'budget' });
  if (budgetCents === undefined) return <button type="button" className="link start" onClick={edit}>Set a monthly budget</button>;
  const spent = totals(list).monthlyCents;
  const left = budgetCents - spent;
  return (
    <div className={`budget${left < 0 ? ' over' : ''}`}>
      <span className="track" aria-hidden="true"><span style={{ width: `${Math.min(100, (spent / budgetCents) * 100)}%` }} /></span>
      <div className="row between gap">
        <span><strong>{formatCents(Math.abs(left))} {left < 0 ? 'over' : 'left'}</strong> {left < 0 ? 'your' : 'of your'} {formatCents(budgetCents)} budget</span>
        <button type="button" className="link" onClick={edit}>Edit budget</button>
      </div>
    </div>
  );
}

export function BudgetDialog() {
  const { budgetCents, setBudget, open } = useStore();
  const [text, setText] = useState(budgetCents === undefined ? '' : (budgetCents / 100).toFixed(2));
  const [error, setError] = useState('');
  const close = () => open(null);
  return (
    <Modal title="Monthly budget" onClose={close}>
      <p>The most you want your subscriptions to cost in an average month.</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const cents = parsePrice(text);
          if (cents === null) return setError('Enter an amount above $0, such as 60.');
          close();
          void setBudget(cents);
        }}
      >
        <label className="field">
          <span>Budget (USD)</span>
          <input inputMode="decimal" value={text} placeholder="60.00" autoFocus aria-invalid={Boolean(error)} aria-describedby={error ? 'budget-error' : undefined} onChange={(e) => { setText(e.target.value); setError(''); }} />
          {error && <span className="error" id="budget-error">{error}</span>}
        </label>
        <div className="actions">
          {budgetCents !== undefined && <button type="button" className="button secondary" onClick={() => { close(); void setBudget(undefined); }}>Remove budget</button>}
          <button type="button" className="button secondary" onClick={close}>Cancel</button>
          <button type="submit" className="button">Save budget</button>
        </div>
      </form>
    </Modal>
  );
}
