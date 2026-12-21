// The coupon book. The server reads this list too, so a coupon can only be
// redeemed as many times as `uses` allows.
//
// To add one: give it a new unique `id` (lowercase, dashes) and it shows up.
// Don't rename an `id` after it has been redeemed, or that history is lost.

export const COUPONS = [
  { id: 'breakfast-in-bed', emoji: '🥞', title: 'Breakfast in bed', fine: 'Coffee included. You don’t lift a finger.', uses: 1 },
  { id: 'date-night', emoji: '🍝', title: 'Date night, my treat', fine: 'You pick the place. I book it and drive.', uses: 1 },
  { id: 'movie-night', emoji: '🎬', title: 'Movie night, your pick', fine: 'Snacks, blankets, and zero complaints from me.', uses: 2 },
  { id: 'massage', emoji: '💆‍♀️', title: '30-minute massage', fine: 'The timer starts when you say so.', uses: 2 },
  { id: 'yes-day', emoji: '✅', title: 'A yes day', fine: 'I say yes to everything for a day (within reason).', uses: 1 },
  { id: 'chore-pass', emoji: '🧺', title: 'Skip a chore', fine: 'Hand me any chore and it’s mine.', uses: 3 },
  { id: 'win-argument', emoji: '🏆', title: 'Win one argument', fine: 'Instantly. No rebuttal allowed.', uses: 1 },
  { id: 'day-trip', emoji: '🚗', title: 'Surprise day trip', fine: 'I plan everything. You just get in the car.', uses: 1 },
  { id: 'sleep-in', emoji: '😴', title: 'Sleep in', fine: 'I take the whole morning.', uses: 2 },
  { id: 'dessert-run', emoji: '🍦', title: 'Dessert run', fine: 'Any time, any craving. I’m going.', uses: 2 },
  { id: 'planning-pass', emoji: '📋', title: 'Wedding-planning pass', fine: 'I take your next task on the planning board.', uses: 2 },
  { id: 'wild-card', emoji: '🃏', title: 'Wild card', fine: 'Write your own in the note. I’ll make it happen.', uses: 1 },
];
