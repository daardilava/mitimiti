import { describe, expect, it } from 'vitest';
import { parseLastSignIn, providerLabel, serializeLastSignIn } from '../lastSignIn';

describe('last sign-in', () => {
  it('round-trips each method', () => {
    expect(parseLastSignIn(serializeLastSignIn({ method: 'google' }))).toEqual({ method: 'google' });
    expect(parseLastSignIn(serializeLastSignIn({ method: 'apple' }))).toEqual({ method: 'apple' });
    expect(parseLastSignIn(serializeLastSignIn({ method: 'password', email: 'ana@example.com' }))).toEqual({ method: 'password', email: 'ana@example.com' });
  });

  it('keeps an email only for password', () => {
    expect(serializeLastSignIn({ method: 'google', email: 'ana@example.com' })).toBe('{"method":"google"}');
    expect(parseLastSignIn('{"method":"apple","email":"ana@example.com"}')).toEqual({ method: 'apple' });
  });

  it('password without an email still offers Iniciar sesión', () => {
    expect(parseLastSignIn('{"method":"password"}')).toEqual({ method: 'password' });
    expect(parseLastSignIn('{"method":"password","email":""}')).toEqual({ method: 'password' });
  });

  it('ignores nothing stored, damaged or unknown values', () => {
    expect(parseLastSignIn(null)).toBeNull();
    expect(parseLastSignIn('')).toBeNull();
    expect(parseLastSignIn('not json')).toBeNull();
    expect(parseLastSignIn('null')).toBeNull();
    expect(parseLastSignIn('"google"')).toBeNull();
    expect(parseLastSignIn('{"method":"facebook"}')).toBeNull();
  });

  it('names the provider for its button', () => {
    expect(providerLabel('google')).toBe('Google');
    expect(providerLabel('apple')).toBe('Apple');
    expect(providerLabel('password')).toBeNull();
  });
});
