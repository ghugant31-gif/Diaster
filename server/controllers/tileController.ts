import type { Request, Response } from 'express';

const ALLOWED_PROVIDERS = new Set(['street', 'satellite']);

function parseTileCoord(raw: string | undefined, max: number): number | null {
  if (!raw || !/^\d{1,7}$/.test(raw)) return null;
  const val = Number.parseInt(raw, 10);
  if (!Number.isInteger(val) || val < 0 || val > max) return null;
  return val;
}

export async function getMapTile(req: Request, res: Response): Promise<void> {
  const { provider, z: rawZ, x: rawX, y: rawY } = req.params;

  if (!ALLOWED_PROVIDERS.has(provider)) {
    res.status(400).json({ error: 'INVALID_TILE_PROVIDER' });
    return;
  }

  const z = parseTileCoord(rawZ, 20);
  if (z === null) {
    res.status(400).json({ error: 'INVALID_TILE_ZOOM' });
    return;
  }

  const maxCoord = (1 << z) - 1;
  const x = parseTileCoord(rawX, maxCoord);
  const y = parseTileCoord(rawY, maxCoord);
  if (x === null || y === null) {
    res.status(400).json({ error: 'INVALID_TILE_COORDS' });
    return;
  }

  const upstreamUrls =
    provider === 'satellite'
      ? [
          `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
        ]
      : [
          `https://a.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}.png`,
          `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`,
        ];

  for (const url of upstreamUrls) {
    try {
      const upstream = await fetch(url, {
        headers: {
          'User-Agent': 'DisasterX-MapTileProxy/1.0',
          Accept: 'image/png,image/jpeg,image/*;q=0.9',
        },
        signal: globalThis.AbortSignal.timeout(6000),
      });

      if (!upstream.ok) continue;

      const contentType = upstream.headers.get('content-type') || 'image/png';
      if (!contentType.startsWith('image/')) continue;

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(buf);
      return;
    } catch (err) {
      void err;
    }
  }

  res.status(502).json({ error: 'TILE_UPSTREAM_UNAVAILABLE' });
}
