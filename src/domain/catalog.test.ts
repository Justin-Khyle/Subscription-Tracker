import { expect, it } from 'vitest';
import { accountLink, SERVICES, serviceFor, webAddress } from './catalog';

it('recognises a service by name or by one of its plans', () => {
  expect(serviceFor(' canva ')?.id).toBe('canva');
  expect(serviceFor('Canva Pro')?.id).toBe('canva');
  expect(serviceFor('Spotify Family')?.id).toBe('spotify');
  expect(serviceFor('Disney+ Premium')?.id).toBe('disney');
  expect(serviceFor('Canvas Tote Club')).toBeUndefined();
  expect(serviceFor('Hulu Hoop Store')).toBeUndefined();
});

it('links a plan to its account page, preferring the saved link', () => {
  expect(accountLink({ name: 'Suno Pro' })).toBe('https://suno.com/account');
  expect(accountLink({ name: 'Insta360 Essential 200GB' })).toBe('https://www.insta360.com/');
  expect(accountLink({ name: 'Netflix', site: 'example.com/me' })).toBe('https://example.com/me');
  expect(accountLink({ name: 'My gym' })).toBeNull();
  for (const s of SERVICES) expect(webAddress(s.accountUrl), s.name).toBe(s.accountUrl);
});
it('never turns script or other odd text into a link', () => {
  for (const bad of ['javascript:alert(1)', 'javascript://x.com/%0aalert(1)', 'data:text/html,hi', 'hello', '', 5, 'https://user:pw@example.com']) expect(webAddress(bad)).toBeNull();
  expect(accountLink({ name: 'My gym', site: 'javascript:alert(1)' })).toBeNull();
});
