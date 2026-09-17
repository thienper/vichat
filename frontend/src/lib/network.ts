/**
 * IP masking helpers. Used on the Profile security screen so that we never
 * display a raw IP to the user (or leak it through screenshots / browser
 * extensions) — for GDPR / Vietnam PDPA compliance.
 */

/**
 * Mask the identifying portion of an IP address.
 *
 *  - IPv4: keep the first 2 octets, mask the rest (e.g. 203.0.113.42 → "203.0.x.x")
 *  - IPv6: keep the first 2 groups, mask the rest (e.g. 2001:db8::1 → "2001:db8:x:x:…")
 *  - Loopback / link-local: shown verbatim (already non-identifying)
 *  - null / empty: returns a Vietnamese fallback label.
 */
export function maskIp(ip: string | null | undefined): string {
  if (!ip) return 'IP không xác định';

  const trimmed = ip.trim();
  if (!trimmed) return 'IP không xác định';

  // Loopback / private ranges — keep verbatim, they are not identifying.
  if (
    trimmed === '::1' ||
    trimmed === '127.0.0.1' ||
    trimmed.startsWith('127.') ||
    trimmed.startsWith('::ffff:127.') ||
    trimmed.startsWith('::1/') ||
    trimmed.startsWith('fe80:')
  ) {
    return trimmed;
  }

  if (trimmed.includes(':')) {
    // IPv6 — keep 2 leading groups, mask the rest.
    const groups = trimmed.split(':').filter((g) => g.length > 0);
    if (groups.length <= 2) return trimmed;
    const tail = groups.slice(2).map(() => 'x').join(':');
    return `${groups[0]}:${groups[1]}:${tail}`;
  }

  // IPv4 — keep 2 leading octets, mask the trailing two.
  const octets = trimmed.split('.');
  if (octets.length !== 4) return trimmed;
  return `${octets[0]}.${octets[1]}.x.x`;
}
