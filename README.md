# The Enterprise Deal

A classroom pitch contest about marketing a start-up to a large company. Students join on their phones and
tap the number of the table they are sitting at; each table becomes a team, so nobody has to move (the app
can also split the class at random instead). Each team is one start-up.

There are three rounds. In each one a buyer at a big company appears on the screen with one worry. Every
table writes one sentence to win that buyer over, and labels it: trust, proof, small first step, partner or
price. Then every pitch goes on the screen without a table name, and every player votes, as the buyer, for
the best pitch that is not their own table's. A vote is a point; the table with the most votes wins.

Nothing in the result is set by the game: the class writes the pitches and casts the votes. Afterwards the
slides show which kind of pitch this room rewarded, next to the research.

## The pages

| Page | Who uses it | File |
|---|---|---|
| Presentation | the projector: slides with the live game built in | `deck.html` |
| Player | every student, on a phone (the QR code points here) | `index.html` |
| Host panel | your laptop: roster, data export, reset | `host.html` |
| Projector only | the game screens without slides, for rehearsals | `screen.html` |
| Speaking script | the four speakers: what to say and press, slide by slide | `script.html` |

One window must stay open and in front for the whole game, because it runs the automatic steps (splitting
the class into teams, late joiners, opening and closing each round on the clock): either the presentation or the host panel. If both
are open in the same browser, only one of them does that work.

## How the slides follow the assignment brief

Hook (the game) and a one-slide roadmap, then the six required sections in order: 1 what it is and why
now, 2 how and why it works, 3 who it is best for, 4 where it falls short, 5 audience engagement (the
room's results and a table-group task), 6 where it is heading and a sequenced playbook. References are
in APA format on the last slides. The wording is a draft for the team to rewrite in its own words.

## Running the presentation

1. Open `host.html`, press **Create game**, then **Open the presentation**. Move that window to the
   projector and press **F** for full screen.
2. Arrow keys (or a clicker) move through the slides. Some slides reveal one item per click.
3. On the game slide, small controls sit at the bottom left: **−** and **+** set the number of tables, then
   **Start**; during a round **+30 s**, **Open the vote now**, **Close the vote now**, and during a result
   **Next buyer now** and **Hold**. They are faint until you point at them. If you press nothing after Start,
   the whole game runs on the clock.
4. Students scan the QR code on that slide, type their name and tap their table number.
5. After the last vote closes, the next slides show this room’s results beside the research.
6. In the host panel, **Download CSV files** saves every pitch, every vote, every player and the event log.
   **Reset game** clears players and results but keeps the game code.

## How the game is played

- **The split.** Two ways, chosen in the lobby (host panel, or the − and + on the game slide): students tap
  their table number and each table becomes a team (the default), or the app splits everyone evenly at random
  and people move to sit together. A late joiner is asked which table they are at.
- **The goal.** The three buyers are one company's buying group (`company` in `data/cards.json`). The table
  whose pitch wins a round gets that buyer's yes. The table with the most yeses signs the company.
- **A round has four steps.** The first three run on a clock (`writeSeconds`, `defendSeconds`, `voteSeconds`
  in `js/config.js`); the fourth waits for the host:
  1. *Write.* The buyer and their worry are on the screen. Any member of a table can type the pitch (up to
     140 characters), pick a label and press Save; the last save is the table's pitch. A phone that holds a
     typed pitch with a label saves it by itself in the last seconds.
  2. *Defend.* Every pitch goes on the screen with its table. Each table gets `defendSeconds` to say out loud
     why its pitch should win; the screen shows whose turn it is. The order starts one table later each round.
     "Next table now" moves on when a table finishes early.
  3. *Vote.* Each player has one vote, cannot vote for their own table, and can change the vote until the
     clock ends.
  4. *Result.* Who got the buyer's yes, the contract with its signatures so far, and a question to discuss
     (`ask` on each buyer in `data/cards.json`). It stays until the host presses Next buyer.
- **The host can hide a pitch** from the host panel while tables write or vote; it leaves the screen and the vote.
- **The score** is the number of yeses (rounds won). Tables level on yeses are ordered by their votes over
  the three rounds.
- **After the last vote** the game is over and the next slides show the room's results: which labels drew the
  votes, the pitch that won each buyer, and the table of teams.

## Rehearsing alone (demo mode)

In the host panel, **Add simulated players** fills the game with bots, which are split into teams like
everyone else. A simulated table writes one of the sample pitches in `data/cards.json`, and simulated players
vote at random for another table. You can join from your own phone at the same time: a table with a real
player in it waits for that player to write. Any result that includes bots is labelled "Simulated run" on
the projector.

**Test speed.** To get through a rehearsal quickly, choose 2×, 4×, 8× or 16× under Demo mode in the host panel
(or press **Test speed** in the slide controls after adding simulated players). Every step gets that much
shorter, and the simulated players keep pace. The clock shows real seconds. The speed is remembered per game
code, in this browser only, and it is ignored unless the game has simulated players in it, so a real class
always runs at normal speed.

## If the Wi-Fi fails

Double-click **Start Offline.command**. The whole game then runs inside the laptop's browser with
simulated players only; phones cannot join. To go back to the live game, choose **Live** on the host
panel's first screen.

## What you can edit

| File | What it controls |
|---|---|
| `data/cards.json` | The three buyers and their worries, the five labels, the three rules on the briefing screen, the start-up names (one is drawn for each table), and the sample pitches that simulated players use. All invented, all drafts to rewrite. |
| `data/benchmarks.json` | The "Real world" line under each dashboard metric. Empty until you fill it in. |
| `css/theme.css` | The colour palette and font. |
| `js/config.js` | Team names, the length of each step, the number of rounds and the longest pitch (`game`), the clip, Supabase connection. |
| `js/facts.js` | The research figures, cases, playbook and APA reference list shown on the slides. Never add a number without its source. |
| `deck.html` | The slides themselves. |
| `art/` | The illustrations (made with Higgsfield in one print style). |

After editing, reload the pages (and redeploy if the site is hosted). Each page loads its scripts and styles with a version stamp
(`?v=...`). When a `js/` or `css/` file changes, change that stamp in all five HTML pages and in `version.json`, so no
browser keeps an old copy. Every open page compares its own stamp with `version.json` once a minute: a phone
reloads itself, and the host panel, slides and projector show a red bar with a Reload button.

If a game was started from a page that was still on an older version, every page says "This game needs a
restart" instead of showing nothing. Reload the host panel and press **Reset game**.

## How the rules work

- When the host presses Start, the laptop forms the teams (from the tables the players tapped, or at random)
  and stores them. Then it runs each step on the clock.
- The referee (this browser in offline mode, the database in the live game) stores each table's pitch and
  each player's vote, and refuses a pitch outside writing time, a vote outside voting time, a vote for one's
  own table, and a vote for a hidden pitch.
- While tables write, no pitch is sent to another table or to the projector. From the defend step on, pitches
  are sent with their table but without labels or counts. Votes are counted only when the vote closes.
- Who is speaking in the defend step is worked out from the clock (one slot per table), so nothing is stored
  per speaker.
- The score is worked out from the pitches and votes; nothing else is stored.

## Checking it works

```bash
node test/simulate.js 28 40 6 pick
```

plays 40 offline games of 28 simulated players at 6 tables and checks every rule (`random` instead of `pick`
tests the random split).

```bash
node test/online.js 26
```

plays one short real-time game against the live database (about a minute and a half). If it stalls, the connection has
probably hung: stop it and run it again.

## Database

`supabase/schema.sql`, then `002_face_to_face.sql`, `003_rivals.sql`, `004_tokens.sql`, `005_rounds.sql` and
`006_campaign.sql`, `007_retire_old_pages.sql`, `008_teams.sql` and `009_tables.sql` in `supabase/` is the full database: private tables plus the `sim_*` functions that phones call.
Then `010_pitch.sql`, `011_retire_team_pages.sql` and `012_sign_the_company.sql`. The game uses the `sim_pitch_*` functions of 010 and 012, plus joining, table picking and team storage from the earlier files (`sim_create_game`, `sim_join`, `sim_team_pick`, `sim_team_apply`), which is why those files are kept.
Phones can never read a table directly, so nobody sees another table's pitch early or who voted for what.

## Changes of 4 December 2026

- **Defend only the last buyer.** `defendRounds` in `js/config.js` is `"last"`: tables write and vote for buyers 1 and 2, and also defend out loud for the final buyer. `"all"` restores the step in every round. No database change.
- **A question before the facts.** Slides 8, 23, 28 and 30 carry a `.d-ask.first` question: the slide opens with only the question, and the content appears on the next click.
- **Group task cards.** `situations` in `data/cards.json` gives each table a different card (table 1 the first, and so on). Slide 27 lists the cards of the tables in the game, and each phone shows its own once the game is over.
- **The link without a game.** Opened with no game, slide 3 shows the three buyers and their worries, and the result panels say they are filled in class.
- **Saving a room's results into the site.** `node tools/freeze.js CODE` writes a finished game to `data/room.json` (players' names removed). Commit and push it and the slides show that room's results to anyone, with no game code and no database. `node tools/freeze.js --clear` empties it.
- 36 slides (a fourth reference slide). The script plan is still 54:00.
