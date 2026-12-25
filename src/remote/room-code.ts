// The code that connects a phone to a game. It is part of the link in the QR code.
// Used by both the browser and the Worker, so nothing from the DOM in this file.

// No letters and digits that look alike (0 and O, 1 and I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const CODE_PATTERN = /^[2-9A-HJ-NP-Z]{6}$/;

export type Role = 'host' | 'controller';

export function createRoomCode(): string {
  const numbers = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));

  // 256 is a multiple of the 32 characters, so every character is equally likely
  return Array.from(numbers, (number) => ALPHABET[number % 32]).join('');
}

export function isRoomCode(value: unknown): value is string {
  return typeof value === 'string' && CODE_PATTERN.test(value);
}

export function isRole(value: unknown): value is Role {
  return value === 'host' || value === 'controller';
}

export function otherRole(role: Role): Role {
  return role === 'host' ? 'controller' : 'host';
}

export function roomPath(code: string, role: Role): string {
  return `/api/room/${code}?role=${role}`;
}
