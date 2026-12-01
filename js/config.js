/* Settings you can change without touching the rest of the code. */
window.B2B_CONFIG = {
  // Supabase connection (the key is the public "publishable" key, safe to ship in a web page).
  // Leave both empty to run fully offline on this laptop.
  supabaseUrl: "https://kqydilwmumemsrkqipiv.supabase.co",
  supabaseKey: "sb_publishable_atYXMPS_y8LujIMOUlVWOA_Q0VHJwCr",

  // Shown on every screen.
  title: "The Enterprise Deal",
  subtitle: "A B2B selling simulation",

  // The presenting team, in speaking order. Used on the slides ("Lead: ...").
  team: ["Aziz", "Speaker 2", "Speaker 3", "Speaker 4"],

  // ---------------------------------------------------------------- the game
  // The class is split into teams (the host chooses how many). Each team is one start-up running a
  // marketing campaign to get inside one large company ("giant"). A giant is four doors, one person
  // behind each: the manager with the problem, security, procurement, and the executive who signs.
  // Each round a team has a small budget and spends it on marketing moves; each move has a cost and a
  // chance of opening the door the team is standing at. A giant signs only the first team to open all four.
  // Inside a team every member has a job: the founder spends the budget, analysts see the chances,
  // networkers know one person inside a giant and trade introductions with the other teams.
  // Every number here is a game setting, not a measured fact.
  briefingSeconds: 60,       // time to read your job and choose a target before round 1
  moveSeconds: 60,           // added to the briefing when the app splits the class at random and people must change seats
  roundSeconds: 100,         // each round
  revealSeconds: 30,         // each reveal, before the next round starts by itself
  extendSeconds: 30,         // the "+30 s" button

  game: {
    rounds: 3,
    budget: 4,               // a team's marketing budget per round (it does not carry over)
    teamsPerGiant: 2,        // about this many teams per giant, so every contract is contested
    slots: 1,                // each giant signs only the first team that gets every yes
    vouches: 2,              // other teams each networker can introduce to the person they know
    awareBoost: 10,          // after "content": every later move is this much more likely to work
    fit: 10,                 // the right message for this giant: this much more likely, at the doors below
    misfit: 10,              // the wrong message: this much less likely
    fitDoors: [0, 3],        // the message matters to the manager and to the executive
    // cost: budget it uses. odds: chance (%) of opening each door, in order
    // [manager, security, procurement, executive]. once: can be done one time only.
    moves: {
      cold:     { cost: 1, odds: [12, 4, 4, 4] },       // an email to someone who has never heard of you
      content:  { cost: 1, once: true },                 // publish a case study: makes you known inside the giant
      research: { cost: 1, once: true },                 // find out which message this giant cares about
      intro:    { cost: 1, odds: 70 },                   // a warm introduction; only for the door your contact sits behind
      proof:    { cost: 1, odds: [10, 60, 25, 15] },    // a reference customer and a security certificate
      pilot:    { cost: 2, odds: [25, 15, 15, 50] },    // a small first step the executive can point to
      partner:  { cost: 2, odds: [15, 15, 65, 15] }     // go in beside a supplier the giant already approved
    }
  },

  // Points.
  points: {
    door: 1,                 // each door opened
    win: 6,                  // won the contract
    late: 2,                 // got every yes after another team had already signed
    vouch: 2                 // for each other team your networkers introduced that went on to get every yes
  },

  // An optional short clip for the slides. Leave url empty and nothing shows.
  // When set, a "Play the clip" button appears on the slide numbered below (press V there too).
  // url: a YouTube link (watch, youtu.be or embed) or a direct .mp4 file.
  // start / end: seconds into the clip; 0 = from the beginning / to the end.
  // src: the source note shown under the clip (the brief asks for one on every slide with outside material).
  video: { url: "https://www.youtube.com/watch?v=vYWwfdb2A88", start: 181, end: 256,
           title: "The Office (US): a small paper company goes after a county contract",
           src: "The Office, official YouTube channel, 2020. Season 2, episode 7, \"The Client\". A comedy, not evidence.", slide: 21 },

  // "How to play": one narrated film over the rules slide, kept as a backup: the presenter explains the game
  // and plays this only if the room looks lost. Leave file empty and the button disappears.
  // A "How to play" button appears on the slide numbered below (press V there too).
  // The film says "three rounds" and "four coins" out loud: if you change rounds or budget above, record it again.
  howto: { slide: 2, file: "art/how/howto.mp4", poster: "art/how/howto.jpg", title: "How to play", note: "Space pauses. Esc closes." },

  // How often phones and screens ask the server for news (milliseconds).
  pollMs: { market: 1500, idle: 3000 }
};
