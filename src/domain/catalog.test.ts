import { expect, it } from 'vitest';
import { serviceFor } from './catalog';

it('recognises a service by name or by one of its plans', () => {
  expect(serviceFor(' canva ')?.id).toBe('canva');
  expect(serviceFor('Canva Pro')?.id).toBe('canva');
  expect(serviceFor('Spotify Family')?.id).toBe('spotify');
  expect(serviceFor('Disney+ Premium')?.id).toBe('disney');
  expect(serviceFor('Canvas Tote Club')).toBeUndefined();
  expect(serviceFor('Hulu Hoop Store')).toBeUndefined();
});
