import { matchesDeclaredType } from './file-signature.helper';

describe('matchesDeclaredType', () => {
  it('accepts genuine PNG and PDF headers', () => {
    expect(
      matchesDeclaredType(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]),
        'image/png',
      ),
    ).toBe(true);
    expect(matchesDeclaredType(Buffer.from('%PDF-1.7\n'), 'application/pdf')).toBe(true);
  });

  it('rejects content that does not match its declared type', () => {
    expect(matchesDeclaredType(Buffer.from('#!/bin/sh\necho hi'), 'image/png')).toBe(false);
    expect(matchesDeclaredType(Buffer.from('%PDF-1.7'), 'image/gif')).toBe(false);
  });
});
