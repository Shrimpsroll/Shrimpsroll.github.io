/*
  HOW TO ADD A NEW POST:
  Paste this block at the TOP of the POSTS array:

  {
    title: "Post Title",
    date: "2026-12-13",              // Format: YYYY-MM-DD
    category: "Street",              // Automatically builds sidebar collections
    details: "50mm · f/2 · Location",// Optional: lens, camera, or location tag
    description: "Write your caption here.",
    images: [
      "images/my-folder/01.jpg",
      "images/my-folder/02.jpg"
    ]
  },
*/

const POSTS = [
  {
    title: "Blue Hour on the Coast",
    date: "2026-12-10",
    category: "Landscape",
    details: "50mm · Handheld",
    description: "Caught the last band of cobalt light before the fog rolled in. Shot handheld as the tide pushed up the rocks.",
    images: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=85",
      "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1200&q=85",
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&q=85"
    ]
  },
  {
    title: "After Midnight",
    date: "2026-11-28",
    category: "Street",
    details: "ISO 3200 · Rain",
    description: "Wet pavement reflections and neon spill from an empty intersection just after the last bus went through.",
    images: [
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1200&q=85",
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1200&q=85"
    ]
  },
  {
    title: "Clear Skies",
    date: "2026-11-14",
    category: "Astro",
    details: "15s · Tripod",
    description: "Single-frame test away from city glow. Single-image posts automatically hide carousel arrows and progress bars.",
    images: [
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=85"
    ]
  },
  {
    title: "Morning Commute",
    date: "2026-10-30",
    category: "Street",
    details: "50mm · Hard Shadows",
    description: "Sharp diagonal light cutting across the station platform before 7 AM.",
    images: [
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200&q=85",
      "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1200&q=85"
    ]
  }
];