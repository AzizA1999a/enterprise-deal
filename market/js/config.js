/* Settings for the sellers-and-buyers game (slide 15 of the deck). This game has its own pages in this folder
   and its own game code; it shares the database with the case game and nothing else.

   The class sits in groups (8 by default). Groups 1 and 2 are buyers; the others are sellers. Each seller group
   sells to one buyer group, so with 8 groups three start-ups compete for each buyer. They negotiate face to face,
   one seller at a time. Phones hold each group's card. Every seller group saves one move (start small, money back,
   or cut the price) with its offer in one line; every buyer group saves what it decided: buy from one of its
   sellers, or stay with its supplier. A seller wins when its buyer buys from it. */
window.B2B_CONFIG = {
  title: "B2B marketing",
  subtitle: "Sellers and buyers",
  team: ["Aziz", "Karina", "Marc", "Taylor"],

  // The same database as the case game (a public key: the database functions check the rest).
  supabaseUrl: "https://kqydilwmumemsrkqipiv.supabase.co",
  supabaseKey: "sb_publishable_atYXMPS_y8LujIMOUlVWOA_Q0VHJwCr",

  groups: 8,                 // how many groups a new game starts with (4, 6 or 8; the host page can change it)
  briefingSeconds: 45,       // every group reads its card
  writeSeconds: 240,         // the negotiation; moves and decisions can be saved and changed until it ends
  decideSeconds: 60,         // the last part of it belongs to the buyers; the rest is split evenly, one turn per seller
  extendSeconds: 30,         // the "+30 s" button on the host page
  moveSeconds: 0,

  game: { rounds: 1, limit: 140 },
  pollMs: { market: 1500, idle: 3000 }
};
