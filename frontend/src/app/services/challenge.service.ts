import { Injectable } from '@angular/core';

export type ChallengeV1 = {
  v: 1;
  songId: string;
  scoreToBeat: number;
  roundSeconds: number;
  createdAt: number;
};

function base64UrlEncode(str: string): string {
  const b64 = btoa(unescape(encodeURIComponent(str)));
  return b64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function base64UrlDecode(b64url: string): string {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const padded = (b64url + '='.repeat(padLen)).replaceAll('-', '+').replaceAll('_', '/');
  const str = decodeURIComponent(escape(atob(padded)));
  return str;
}

@Injectable({ providedIn: 'root' })
export class ChallengeService {
  /**
   * Requirement: share via URL hash state. We store a compact payload in #c=...
   * Example: https://…/#c=eyJ2IjoxLCJzb25nSWQiOiJzb3ctMDEiLCJzY29yZVRvQmVhdCI6ODgsInJvdW5kU2Vjb25kcyI6MTUsImNyZWF0ZWRBdCI6MTcwMDAwMDAwMDAwMH0
   */
  encode(ch: ChallengeV1): string {
    return base64UrlEncode(JSON.stringify(ch));
  }

  decode(token: string): ChallengeV1 | null {
    try {
      const raw = base64UrlDecode(token);
      const obj = JSON.parse(raw);
      if (!obj || obj.v !== 1) return null;
      if (typeof obj.songId !== 'string') return null;
      if (typeof obj.scoreToBeat !== 'number') return null;
      if (typeof obj.roundSeconds !== 'number') return null;
      if (typeof obj.createdAt !== 'number') return null;
      return obj as ChallengeV1;
    } catch {
      return null;
    }
  }

  readFromHash(hash: string = window.location.hash): ChallengeV1 | null {
    const h = hash.startsWith('#') ? hash.slice(1) : hash;
    const params = new URLSearchParams(h);
    const token = params.get('c');
    if (!token) return null;
    return this.decode(token);
  }

  writeToHash(ch: ChallengeV1): void {
    const params = new URLSearchParams();
    params.set('c', this.encode(ch));
    window.location.hash = params.toString();
  }

  clearHash(): void {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
