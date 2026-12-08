/* Settings you can change without touching the rest of the code. */
window.B2B_CONFIG = {
  // Supabase connection (the key is the public "publishable" key, safe to ship in a web page).
  // Leave both empty to run fully offline on this laptop.
  supabaseUrl: "https://kqydilwmumemsrkqipiv.supabase.co",
  supabaseKey: "sb_publishable_atYXMPS_y8LujIMOUlVWOA_Q0VHJwCr",

  // Shown on every screen.
  title: "B2B marketing",
  subtitle: "What would you do?",

  // The presenting team, in speaking order. Used on the slides ("Lead: ...").
  team: ["Aziz", "Karina", "Marc", "Taylor"],

  // ---------------------------------------------------------------- the game
  // "What would you do?" The class is split into teams (tables). There are two cases (a separate sellers-and-buyers game, in market/, sits between them on slide 15, explained on slide 14): real companies at a
  // turning point, with the name hidden. For each case every table picks one move and writes one sentence
  // saying why. Then the screen shows how the room split, and two tables that chose differently explain.
  // Last, the presenter shows what the company really did, with its source. No points and no winner.
  // The cases are spread over the talk: each has its own slide, and waits there until the presenter opens it.
  // The cases, their options and all the wording are in data/cards.json.
  briefingSeconds: 30,       // the tables appear on the screen and people read the three rules
  moveSeconds: 60,           // added to the briefing when the app splits the class at random and people must change seats
  writeSeconds: 90,          // each case: time to pick a move and write why
  extendSeconds: 30,         // the "+30 s" button

  game: {
    rounds: 2,               // one case per round (data/cards.json needs at least this many cases)
    limit: 140               // longest reason, in characters
  },

  // An optional short clip for the slides. Leave url empty and nothing shows.
  // When set, a "Play the clip" button appears on the slide numbered below (press V there too).
  // url: a YouTube link (watch, youtu.be or embed) or a direct .mp4 file.
  // start / end: seconds into the clip; 0 = from the beginning / to the end.
  // src: the source note shown under the clip (the brief asks for one on every slide with outside material).
  video: { url: "https://www.youtube.com/watch?v=vYWwfdb2A88", start: 181, end: 256,
           title: "The Office (US): a small paper company goes after a county contract",
           src: "The Office, official YouTube channel, 2020. Season 2, episode 7, \"The Client\". A comedy, not evidence.", slide: 18 },

  // Aziz's own company's 15-second ad, played over its own slide (slide 5): press next there, click the still, or press V.
  // It is a phone-shaped video (tall: true). When it ends, the question in "ask" appears beside it; Esc closes it.
  // Leave url empty and nothing shows.
  ad: { url: "art/ad/design-pattern-15s.mp4", slide: 5, tall: true, label: "Play our ad",
        title: "Design Pattern, Riyadh: a 15-second ad",
        src: "A team member's own company, 2026.",
        ask: "Would a large company see this and buy from us?", askSub: "" },

  // "How to play": an optional film over the rules slide. Leave file empty and no button shows.
  // (The film made for the earlier door game was removed with that game.)
  howto: { slide: 6, file: "", poster: "", title: "How to play", note: "" },

  // How often phones and screens ask the server for news (milliseconds).
  pollMs: { market: 1500, idle: 3000 }
};
