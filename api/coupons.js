// GET  /api/coupons            → the coupon book's redemption history
// POST /api/coupons {action…}  → redeem / done / reopen / undo, returns the new state
//
// State is one JSON file in a private Vercel Blob store (BLOB_READ_WRITE_TOKEN).
// Writes are conditional on the ETag we read, so two phones tapping at once
// can't overwrite each other; on a conflict we re-read and try again.

import { get, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';
import { STATE_PATH, emptyState, normalize, applyAction } from './_coupons-core.js';

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

async function load() {
  try {
    const res = await get(STATE_PATH, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200) return { state: emptyState(), etag: null };
    const text = await new Response(res.stream).text();
    return { state: normalize(JSON.parse(text)), etag: res.blob.etag };
  } catch (err) {
    if (err instanceof BlobNotFoundError) return { state: emptyState(), etag: null };
    throw err;
  }
}

export async function GET() {
  try {
    const { state } = await load();
    return json(state);
  } catch (err) {
    console.error('coupons GET', err);
    return json({ error: 'Couldn’t open the coupon book.' }, 500);
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request.' }, 400);
  }

  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { state, etag } = await load();
      const result = applyAction(state, body);
      if (result.error) return json({ error: result.error, state }, result.status);

      try {
        await put(STATE_PATH, JSON.stringify(result.state), {
          access: 'private',
          contentType: 'application/json',
          addRandomSuffix: false,
          // First write creates the file; later writes must match what we read.
          ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
        });
        return json(result.state);
      } catch (err) {
        const raced = err instanceof BlobPreconditionFailedError || !etag;
        if (!raced) throw err;
      }
    }
    return json({ error: 'Busy, try again in a second.' }, 503);
  } catch (err) {
    console.error('coupons POST', err);
    return json({ error: 'Couldn’t save that. Try again?' }, 500);
  }
}
