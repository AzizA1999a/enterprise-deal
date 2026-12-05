/* Settings you can change without touching the rest of the code. */
window.B2B_CONFIG = {
  // Supabase connection (the key is the public "publishable" key, safe to ship in a web page).
  // Leave both empty to run fully offline on this laptop.
  supabaseUrl: "https://kqydilwmumemsrkqipiv.supabase.co",
  supabaseKey: "sb_publishable_atYXMPS_y8LujIMOUlVWOA_Q0VHJwCr",

  // Shown on every screen.
  title: "The Enterprise Deal",
  subtitle: "The pitch",

  // The presenting team, in speaking order. Used on the slides ("Lead: ...").
  team: ["Aziz", "Speaker 2", "Speaker 3", "Speaker 4"],

  // ---------------------------------------------------------------- the game
  // "The Pitch". The class is split into teams (tables); each team is one start-up. In each round a buyer at a
  // big company appears with one worry. Every team writes one sentence to win that buyer over and labels it
  // (trust, proof, small first step, partner, price). Then all the pitches go on the screen without team names
  // For the last buyer each table then defends its pitch out loud (see defendRounds). Every player votes, as the buyer, for the best pitch that is
  // not their own team's. The pitch with the most votes gets that buyer's yes. The table with the most yeses
  // signs the company. Each result stays on the screen until the host moves on, so the room can discuss it.
  // The buyers, the labels and the wording are in data/cards.json.
  briefingSeconds: 30,       // the teams appear on the screen and people read the three rules
  moveSeconds: 60,           // added to the briefing when the app splits the class at random and people must change seats
  writeSeconds: 75,          // each round: time to write the pitch
  defendSeconds: 15,         // time each table gets to defend its pitch out loud (0 = skip this step)
  defendRounds: "last",      // which rounds have that step: "last" (only the final buyer), "all", or "none"
  voteSeconds: 30,           // each round: time to vote
  revealSeconds: 30,         // not used on the clock: a result stays on the screen until the host opens the next round
  extendSeconds: 30,         // the "+30 s" button

  game: {
    rounds: 3,               // one buyer per round (data/cards.json needs at least this many buyers)
    limit: 140               // longest pitch, in characters
  },

  // An optional short clip for the slides. Leave url empty and nothing shows.
  // When set, a "Play the clip" button appears on the slide numbered below (press V there too).
  // url: a YouTube link (watch, youtu.be or embed) or a direct .mp4 file.
  // start / end: seconds into the clip; 0 = from the beginning / to the end.
  // src: the source note shown under the clip (the brief asks for one on every slide with outside material).
  video: { url: "https://www.youtube.com/watch?v=vYWwfdb2A88", start: 181, end: 256,
           title: "The Office (US): a small paper company goes after a county contract",
           src: "The Office, official YouTube channel, 2020. Season 2, episode 7, \"The Client\". A comedy, not evidence.", slide: 21 },

  // "How to play": an optional film over the rules slide. Leave file empty and no button shows.
  // (The film made for the earlier door game was removed with that game.)
  howto: { slide: 2, file: "", poster: "", title: "How to play", note: "" },

  // How often phones and screens ask the server for news (milliseconds).
  pollMs: { market: 1500, idle: 3000 }
};
