import { useState } from 'react';
import { useNavigate } from 'react-router';
import { SERVICES } from '../domain/catalog';
import { findByName } from '../domain/subscriptions';
import { useStore } from '../state/store';
import { Modal, ServiceTile } from './ui';

export function ServicePicker() {
  const { list, open } = useStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const text = query.trim();
  const matches = SERVICES.filter((s) => s.name.toLowerCase().includes(text.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Modal title="Choose a service" onClose={() => open(null)}>
      <label className="field"><span>Search or type a name</span><input type="search" value={query} maxLength={40} placeholder="Such as Netflix or your gym" onChange={(e) => setQuery(e.target.value)} /></label>
      <ul className="picker">
        {matches.map((service) => {
          const tracked = findByName(list, service.name);
          return (
            <li key={service.id}>
              <button
                type="button"
                onClick={() => {
                  // A tracked service opens its page instead, which prevents duplicates.
                  if (tracked) {
                    open(null);
                    navigate(`/subscriptions/${tracked.id}`);
                  } else open({ kind: 'form', serviceId: service.id });
                }}
              >
                <ServiceTile name={service.name} />
                <span className="grow">
                  <strong>{service.name}</strong>
                  <br />
                  <span className="muted">{tracked ? 'Already tracked · view subscription' : service.category}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button secondary wide" onClick={() => open({ kind: 'form', name: text })}>{text ? `Add “${text}” myself` : 'Add something else'}</button>
    </Modal>
  );
}
