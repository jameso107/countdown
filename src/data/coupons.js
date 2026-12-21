// The coupon book. The server reads this list too, so a coupon can only be
// redeemed as many times as `uses` allows.
//
// To add one: give it a new unique `id` (lowercase, dashes) and it shows up.
// Don't rename an `id` after it has been redeemed, or that history is lost.
//
// Three years, so (almost) everything comes in threes.

export const COUPONS = [
  { id: 'starbucks', emoji: '☕', title: 'A Starbucks run', fine: 'Your order, my treat.', uses: 3 },
  { id: 'free-argument', emoji: '🏆', title: 'A free argument', fine: 'You win. No rebuttal allowed.', uses: 3 },
  { id: 'free-nap', emoji: '😴', title: 'A free nap', fine: 'Uninterrupted. I’ll keep it quiet.', uses: 3 },
  { id: 'culvers', emoji: '🍦', title: 'A Culver’s run', fine: 'No questions asked.', uses: 3 },
  { id: 'baby-gaito', emoji: '😉', title: 'A threesome with me and Baby Gaito', fine: '*wink*', uses: 1 },
  { id: 'back-scratch', emoji: '🤚', title: 'A back scratch', fine: '10 minutes. All you can scratch.', uses: 3 },
];
