import { vi } from 'vitest';

// ZzFX creates an AudioContext when it is imported, which does not exist in the test environment
vi.mock('zzfx', () => ({ zzfx: vi.fn() }));
