// "Our 3 Years": one chapter per moment, in order.
//
// To add a chapter, drop the photo(s) into public/photos/ and add an entry.
//   title    — the big line
//   date     — optional, shown above the title (e.g. 'June 2024')
//   caption  — optional, a line or two under the title
//   photos   — one or more file names; several photos cycle on their own
//   position — optional CSS object-position for photo framing (default 'center')
//
// Captions below are first drafts. Rewrite them in your own words.

export const STORY = [
  {
    title: 'The first date',
    caption: 'Where it all started.',
    photos: ['first-date.jpg'],
  },
  {
    title: 'Go Blue',
    caption: 'National champions, and a lot of Saturdays at the Big House.',
    photos: ['michigan-1.jpg', 'michigan-2.jpg', 'moments-5.jpg'],
  },
  {
    title: 'Frankenmush',
    caption: 'Chicken dinners and Christmas lights.',
    photos: ['frankenmush.jpg', 'moments-1.jpg'],
  },
  {
    title: 'Meet Caterpillar',
    caption: 'Small, gray, and in charge.',
    photos: ['caterpillar-1.jpg', 'caterpillar-2.jpg'],
  },
  {
    title: 'Chicago',
    photos: ['chicago.jpg'],
    position: 'center 30%',
  },
  {
    title: 'Washington, D.C.',
    photos: ['dc.jpg'],
  },
  {
    title: 'The happiest place',
    caption: 'Castles, Tron, and one very long day.',
    photos: ['disney2.jpg', 'moments-4.jpg'],
  },
  {
    title: 'Mush’s world tour',
    caption: 'He saw the whole World Showcase.',
    photos: ['mush-01.jpg', 'mush-03.jpg', 'mush-04.jpg', 'mush-05.jpg', 'mush-06.jpg', 'mush-07.jpg', 'mush-08.jpg', 'mush-09.jpg', 'mush-10.jpg', 'mush-02.jpg'],
    cycle: 1400,
  },
  {
    title: 'Little adventures',
    caption: 'Night skiing, giant mushrooms, and everything in between.',
    photos: ['moments-3.jpg', 'moments-6.jpg'],
  },
  {
    title: 'Santa Barbara',
    photos: ['santa-barbara.jpg'],
  },
  {
    title: 'Vegas',
    photos: ['vegas.jpg'],
  },
  {
    title: 'She said yes',
    caption: 'The best question I’ll ever ask.',
    photos: ['cover.jpg', 'moments-2.jpg', 'proposal.jpg'],
    position: 'center 35%',
  },
];
