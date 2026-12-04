import { describe, expect, it } from 'vitest';
import { inviteCodeExpired, inviteCodeFromLink, joinCodeStatus, normalizeJoinCode } from '../joinCode';

describe('normalizeJoinCode', () => {
  it('upper-cases and drops spaces, dashes and symbols', () => {
    expect(normalizeJoinCode(' am-48 2x ')).toBe('AM482X');
    expect(normalizeJoinCode('ñ#a')).toBe('A');
  });

  it('keeps at most 6 characters', () => {
    expect(normalizeJoinCode('ABCDEFGH')).toBe('ABCDEF');
  });
});

describe('joinCodeStatus', () => {
  it('counts what is missing', () => {
    expect(joinCodeStatus('')).toEqual({ kind: 'incomplete', missing: 6 });
    expect(joinCodeStatus('AM48')).toEqual({ kind: 'incomplete', missing: 2 });
  });

  it('is ready at 6 valid characters', () => {
    expect(joinCodeStatus('AM482X')).toEqual({ kind: 'ready' });
  });

  it('flags characters that never appear in a code', () => {
    expect(joinCodeStatus('AM4821')).toEqual({ kind: 'ambiguous' });
    expect(joinCodeStatus('O')).toEqual({ kind: 'ambiguous' });
    expect(joinCodeStatus('I0')).toEqual({ kind: 'ambiguous' });
  });
});

describe('inviteCodeFromLink', () => {
  it('takes a whole code, in any case or with a dash', () => {
    expect(inviteCodeFromLink('AM482X')).toBe('AM482X');
    expect(inviteCodeFromLink('am-482x')).toBe('AM482X');
  });

  it('ignores anything that is not exactly one valid code', () => {
    expect(inviteCodeFromLink(undefined)).toBeNull();
    expect(inviteCodeFromLink(['AM482X'])).toBeNull();
    expect(inviteCodeFromLink('')).toBeNull();
    expect(inviteCodeFromLink('AM48')).toBeNull();
    expect(inviteCodeFromLink('AM482XQ')).toBeNull();
    expect(inviteCodeFromLink('AM4821')).toBeNull();
  });
});

describe('inviteCodeExpired', () => {
  const now = new Date('2026-12-04T12:00:00Z');

  it('a code before its date still works', () => {
    expect(inviteCodeExpired('AM482X', '2027-01-03T12:00:00Z', now)).toBe(false);
  });

  it('expires after its date, at the same boundary as join_household()', () => {
    expect(inviteCodeExpired('AM482X', '2026-12-04T11:59:59Z', now)).toBe(true);
    expect(inviteCodeExpired('AM482X', '2026-12-04T12:00:00Z', now)).toBe(false);
  });

  it('no code (cleared when the partner joined) counts as expired; no date never expires', () => {
    expect(inviteCodeExpired(null, '2027-01-03T12:00:00Z', now)).toBe(true);
    expect(inviteCodeExpired('AM482X', null, now)).toBe(false);
  });
});
