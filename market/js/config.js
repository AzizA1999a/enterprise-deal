/* Settings for the sellers-and-buyers game (slide 15 of the deck). This game has its own pages in this folder
   and its own game code; it shares the database with the case game and nothing else.

   The class sits in groups (8 by default). The first half of the groups are buyers, the second half are sellers.
   Every buyer group works with two seller groups; they negotiate face to face. Phones hold each group's card,
   and the buyers record what they decided: buy from one of their two sellers, or stay with their supplier.
   A seller wins when a buyer buys from it. */
window.B2B_CONFIG = {
  title: "B2B marketing",
  subtitle: "Sellers and buyers",
  team: ["Aziz", "Karina", "Marc", "Taylor"],

  // The same database as the case game (a public key: the database functions check the rest).
  supabaseUrl: "https://kqydilwmumemsrkqipiv.supabase.co",
  supabaseKey: "sb_publishable_atYXMPS_y8LujIMOUlVWOA_Q0VHJwCr",

  groups: 8,                 // how many groups a new game starts with (4, 6 or 8; the host page can change it)
  briefingSeconds: 45,       // every group reads its card
  writeSeconds: 240,         // the negotiation; buyers can record and change their decision until it ends
  extendSeconds: 30,         // the "+30 s" button on the host page
  moveSeconds: 0,

  game: { rounds: 1, limit: 140 },
  pollMs: { market: 1500, idle: 3000 }
};
