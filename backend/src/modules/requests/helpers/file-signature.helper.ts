/** Checks a file's leading bytes so a renamed executable cannot pose as an image or PDF. */
export function matchesDeclaredType(buffer: Buffer, mimeType: string): boolean {
  const startsWith = (bytes: number[], offset = 0) =>
    buffer.length >= offset + bytes.length && bytes.every((byte, i) => buffer[offset + i] === byte);
  const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

  switch (mimeType) {
    case 'image/jpeg':
      return startsWith([0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return startsWith(ascii('RIFF')) && startsWith(ascii('WEBP'), 8);
    case 'application/pdf':
      return startsWith(ascii('%PDF-'));
    default:
      return false;
  }
}
