# Hannah + James

Counting down to **July 4, 2027 · Bay Pointe Inn, Gun Lake**. A phone-first hub
with our anniversary story, a coupon book, games, and two 3D worlds.

| Page | What it is |
|---|---|
| `/` | Countdown, plus tiles for everything below |
| `/#/story` | **Our 3 Years**, a tap-through story (`src/data/story.js`) |
| `/#/coupons` | **The Coupon Book**, synced for both of us (`src/data/coupons.js`) |
| `/#/memory` | **Memory Match** with our photos: solo, or Hannah vs. James |
| `/arcade.html` | **The Gallery**: the 3D gallery, the hoops arcade, and the Parlor (Yahtzee, Connect Four) |
| `/baypointe/` | The Bay Pointe Inn 3D walkthrough (copied from `baypointe in 3d`) |

The anniversary story and coupon book unlock at midnight on Dec 21, 2026
(`src/data/config.js`). Add `?preview` to the URL to see them early on a
device, and `?preview=off` to lock them again.

## Editing

- **Story:** drop photos in `public/photos/`, then add a chapter in `src/data/story.js`.
- **Coupons:** edit `src/data/coupons.js`. Keep each `id` stable once it's been redeemed.
- **Dates:** `src/data/config.js` (the ceremony time is a placeholder, 5 PM ET). The 3D
  gallery's wall countdown reads the same date.

## The Gallery (3D)

- **The Gallery**: a countdown on the wall, surrounded by framed photos of us.
- **The Arcade**: through the doorway, shoot hoops and chase your best streak.
- **The Parlor**: south of the arcade, games for two, played live when you're
  both inside. Sit at the round table for Yahtzee (dice roll right on the
  table), or at the stand by the west wall for Connect Four (gold vs rose).

When you're both online you'll see each other wandering the world as a little
glowing heart.

| | Desktop | Mobile |
|---|---|---|
| Walk | `WASD` / arrows (`Shift` to run) | left side of screen |
| Look | mouse | drag right side |
| Shoot | hold click, release | hold 🏀 button |
| Sit at a game | `E` near it | tap the button near it |
| Drop a Connect Four disc | click a column (or the panel arrows) | tap a column |
| Leave a game | `Esc` or Stand Up | Stand Up |

## Coupon sync

`api/coupons.js` is a Vercel Function that keeps redemptions in one JSON file
in a **private Vercel Blob store** (`BLOB_READ_WRITE_TOKEN`, added by Vercel
when the store is connected to the project). In `npm run dev`, a stand-in in
`vite.config.js` keeps the same state in `.data/coupons.json` instead.

## Two-player setup (Parlor)

Multiplayer runs over one Supabase Realtime channel: broadcast + presence only,
**no database tables, no auth**. Without the env vars below the Gallery simply
runs in solo mode.

1. Create a free [Supabase](https://supabase.com) project.
2. Copy the **Project URL** and **anon public key** (Settings → API).
3. Local dev: create `.env.local`:

   ```sh
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

4. Vercel: add the same two variables in Project → Settings → Environment
   Variables, then redeploy.

"Who's stepping inside?" (James or Hannah) is asked once and remembered in
`localStorage` (`countdown.who`). The coupon book uses the same answer.

## Develop

```sh
npm install
npm run dev     # local dev server, coupons stored in .data/
npm run build   # production build → dist/
```

Built with [Three.js](https://threejs.org) + [Vite](https://vite.dev). Deployed on Vercel.
