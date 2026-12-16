import type { Config } from '@backstage/config';
import { get as getHttp } from 'node:http';
import { get as getHttps } from 'node:https';

export type ReadJson = (
  path: string,
  query?: Record<string, string>,
) => Promise<unknown>;

const maxBytes = 8 * 1024 * 1024;
export function reader(config: Config): ReadJson {
  const base = new URL(config.getString('baseUrl'));
  const token = config.getOptionalString('token');
  const ca = config.getOptionalString('caData');
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname);
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    (base.protocol !== 'https:' &&
      !(loopback && base.protocol === 'http:' && !token && !ca))
  ) {
    throw new Error('Expected an HTTPS provider base URL');
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'backstage-devex-kit',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return async (path, query = {}) => {
    // Append to a trusted origin. A redirect must never receive the provider token.
    const url = new URL(base);
    url.pathname = `${base.pathname.replace(/\/$/, '')}${path}`;
    url.search = new URLSearchParams(query).toString();
    const get = url.protocol === 'https:' ? getHttps : getHttp;
    const body = await new Promise<string>((resolve, reject) => {
      const req = get(
        url,
        {
          headers,
          ca: ca ? Buffer.from(ca, 'base64') : undefined,
          signal: AbortSignal.timeout(10000),
        },
        res => {
          res.on('error', reject);
          if (res.statusCode !== 200) {
            res.destroy();
            reject(new Error('Unexpected provider response'));
            return;
          }
          const chunks: Buffer[] = [];
          let size = 0;
          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > maxBytes) {
              res.destroy(new Error('Provider response too large'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        },
      );
      req.on('error', reject);
    });
    return JSON.parse(body);
  };
}
