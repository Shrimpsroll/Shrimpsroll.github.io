// posts.js

/* =============================================================================
   POST TEMPLATE & OPTIONS
   Copy a block below into POSTS. Posts sort automatically by date (newest first).

   {
     title: "Post Title",                    // Required (defaults to "Untitled")
     slug: "custom-url-slug",                // Optional — custom share link (?post=...); auto-generated from title if omitted
     date: "20-12-2026",                     // Required — accepts DD-MM-YYYY, DD/MM/YYYY, DD/MM/YY, or YYYY-MM-DD
     tags: ["Street", "Night"],              // Optional — array or single string (auto-capitalized)
     description: "Overall post caption.",   // Optional — shown under title (use \n for line breaks)
     details: "50mm · f/1.8 · 1/250s",       // Optional — overrides auto-EXIF for ALL photos in this post
     images: [
       // Shorthand (just the full-res path):
       "images/20-12-2026/20-12-2026 - 001.jpg",

       // Full object (every field except src is optional):
       {
         src: "images/20-12-2026/20-12-2026 - 002.jpg", // Required — path to full-res image
         alt: "Short visual description",               // Optional — screen readers & SEO (auto-generated if omitted)
         description: "Caption just for this shot.",    // Optional — shown ONLY when maximized in lightbox (\n supported)
         details: "13mm · f/1.4 · 1/60s · ISO 800",     // Optional — overrides post details & auto-EXIF for this photo
         fullSrc: "images/20-12-2026/custom-full.jpg"   // Optional — manual download override (disables auto web/ lookup)
         featured: true
         Location: "Sydney, Australia" // Optional — overrides auto-EXIF for this photo
       }
     ]
   },

   NOTES:
   - Web previews: Site automatically loads "<folder>/web/<file>.jpg" for browsing
     and uses "src" for downloads (falls back to "src" if no web/ copy exists).
   - EXIF priority: image.details -> post.details -> auto-read from image file.
   - Share links: Supports ?tag=Tag, ?post=slug, and ?post=slug&photo=2.
   ============================================================================= */

const POSTS = [
  {
  
    title: "Trip to Wangi Power Station",
    date: "06-11-2026",
    tags: ["Urbanex"],
    description: "Thanks to Jackson Marshal for touring me",
    featured: true,
    images: [
      {
        src: "images/06-11-2026/06-11-2026 - 001.jpg",
        alt: "Science Graffiti"
      },
      {
        src: "images/06-11-2026/06-11-2026 - 002.jpg",
        alt: "Science Graffiti with two people black and white"
      },
      {
        src: "images/06-11-2026/06-11-2026 - 003.jpg",
      },
      {
        src: "images/06-11-2026/06-11-2026 - 004.jpg",
      },
    ]
  },

  {
    title: "Walk for Cindy at Hotel Wangi",
    date: "07-11-2026",
    tags: ["Portrait", "Event"],
    description: "Taken at Hotel Wangi during a charity event",
    images: [
      {
        src: "images/07-11-2026/07-11-2026 - 001.jpg",
        location: "Hotel Wangi, NSW"
      },
      {
        src: "images/07-11-2026/07-11-2026 - 002.jpg",
        location: "Hotel Wangi, NSW"
      },
      {
        src: "images/07-11-2026/07-11-2026 - 003.jpg",
        location: "Hotel Wangi, NSW"
      },
      {
        src: "images/07-11-2026/07-11-2026 - 004.jpg",
        location: "Hotel Wangi, NSW"
      },
    ]
  },

  {
    title: "Hargraves Beach 2100",
    date: "08-12-2026",
    tags: ["Landscape"],
    description: "",
    featured: true,
    images: [
      {
        src: "images/08-12-2026/08-12-2026 - 002.jpg",
        alt: "Hargraves Beach at night",
        location: "Hargraves Beach, NSW"
      },
      {
        src: "images/08-12-2026/08-12-2026 - 001.jpg",
        alt: "Hargraves Beach at night",
        location: "Hargraves Beach, NSW"
      },
    ]
  },

  {
    title: "Carnival Adventure 2026",
    date: "11-05-2026",
    tags: ["Holiday"],
    description: "This was taken during my holiday in 2026 with my mates.",
    images: [
      {
        src: "images/11-05-2026/11-05-2026 - 001.jpg",
        location: "Mystery/Inyeug Island"
      },
    ]
  },

  {
    title: "Avondale School Geography Trip 2023",
    date: "11-08-2023",
    tags: ["Holiday", "Landscape"],
    description: "",
    images: [
      {
        src: "images/11-08-2023/11-08-2023 - 001.jpg",
        location: "Nelson Bay, NSW"
      },
    ]
  },

  {
    title: "Avondale School Barangaroo 2024",
    date: "22-03-2024",
    tags: ["Holiday"],
    description: "",
    images: [
      {
        src: "images/22-03-2024/22-03-2024 - 001.jpg",
        location: "Barangaroo, NSW"
      },
      {
        src: "images/22-03-2024/22-03-2024 - 002.jpg",
        location: "Barangaroo, NSW"
      },
    ]
  },

  {
    title: "Another trip to Wangi Power Station",
    date: "26-11-2026",
    tags: ["Urbanex"],
    description: "No Jackson this time, instead I showed my friends around",
    images: [
      {
        src: "images/26-11-2026/26-11-2026 - 003.jpg",
        alt: "Power station smoke stack",
        location: "Wangi Power Station, NSW"
      },
      {
        src: "images/26-11-2026/26-11-2026 - 007.jpg",
        alt: "Inside of the power station",
        location: "Wangi Power Station, NSW"
      },
    ]
  },
  {
    title: "A walk Down College Drive",
    date: "29-09-2023",
    tags: ["Landscape"],
    description: "Taken on a walk down College Drive, Avondale University",
    images: [
      {
        src: "images/29-09-2023/29-09-2023 - 001.jpg",
        description: "This photo was reviewed by Verity Milligan on Photocrowd",
        location: "Avondale University, NSW",
      },
    ]
  },






































]