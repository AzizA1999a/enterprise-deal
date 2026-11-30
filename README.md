# The Enterprise Deal

A classroom team game about marketing a start-up to a large company, played in four short rounds. Students
join on their phones and tap the number of the table they are sitting at; each table becomes a team, so
nobody has to move (the app can also split the class at random instead). Each team is one
start-up going after one large company, and has to get four people there to say yes: a manager, security,
procurement and an executive. Each round a team spends a small marketing budget on moves (a cold email, a
case study, proof, a pilot, a partner), and each move has a chance of opening the door the team stands at.
A company signs only the first team that gets every yes, so it is a race.

Inside a team every member has a job and holds a different piece, so the team has to talk: the founder
spends the budget but cannot see the chances, an analyst sees the chances and chooses the message, and a
networker knows one person inside a company and trades introductions with the other teams.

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
3. On the game slide, small controls sit at the bottom left: **−** and **+** set the number of teams, then
   **Start**, then per round **+30 s** and
   **Close the round**, and during a reveal **Start round 2 now** and **Hold**. They are faint until you
   point at them. If you press nothing after Start, the whole game runs on the clock.
4. Students scan the QR code on that slide and type their name.
5. After round 4 closes, the next slides show this room's results beside the research.
6. In the host panel, **Download CSV files** saves every marketing move, every player and the event log.
   **Reset game** clears players and results but keeps the game code.

## How the game is played

- **The split.** Two ways, chosen in the lobby (host panel, or the − and + on the game slide):
  - *Students pick their table (the default).* The host sets the number of tables (1 to 8) and numbers them
    out loud. After typing a name, each phone asks "Which table are you sitting at?" and the projector
    counts how many have tapped each one. At Start every table becomes a team; nobody moves. Anyone who
    has not tapped is put at the smallest table, an empty table is skipped, and a late joiner taps the team
    they are sitting with. A team can be any size.
  - *App splits at random.* The host sets the number of teams, the app spreads the players evenly, and
    people move to sit together. The briefing is then one minute longer.
- **The jobs.** Each team has one founder; the others are networkers and analysts in turn.
  - *Founder:* chooses the company and makes every move. Cannot see the chances.
  - *Analyst:* sees the chance of each move at the current door, and chooses the message the team leads with.
  - *Networker:* knows one person inside one company. Can introduce two other teams to that person, by
    typing their team number. Finds the introductions the team needs at the other tables.
  - In a team of two the founder also sees the chances; a founder alone does everything. In a big team with
    several analysts, each analyst sees the chances at different doors, so all of them are needed. If a
    founder's phone fails, the host presses **Make founder** next to a team-mate.
- **Four doors.** Manager, security, procurement, executive, in that order.
- **Each round** a team has a budget of 3. The moves:
  - Cold outreach: cheap, and rarely works.
  - Publish a case study: opens no door, but makes every later move more likely to work.
  - Research the account: reveals which message this company cares about most.
  - Show proof: strong with security. Offer a pilot: strong with the executive. Go in with a partner:
    strong with procurement.
  - Use an introduction: a high chance, but only at the door of the person the introducer knows. It can
    come from another team's networker, or from the team's own networker if the team goes after that company.
- **The message.** Each company cares most about one of three messages, drawn at random per game. The right
  one helps with the manager and the executive; the wrong one hurts.
- **Scarcity.** There is about one company for every two teams, and each signs only the first team. A team
  that gets every yes after that is too late.
- **Points (per team).** 1 for each door, 6 for a contract (2 if too late), 2 for each other team its
  networkers introduced that went on to get every yes.

All the numbers are in `game` and `points` in `js/config.js`. They are design choices, not measured facts:
the game is set up so that an introduction beats a cold email. The result screens say so, and the script
tells the speakers to say so. What the game does not decide is what the teams do with those chances.

## Rehearsing alone (demo mode)

In the host panel, **Add simulated players** fills the game with bots, which are split into teams like
everyone else and do their own jobs. About a third of the simulated founders only ever send cold emails; the
rest market first, and simulated networkers introduce other teams. You can join from your own phone at the
same time: you get a real job in a team of bots. Any result that includes bots is labelled "Simulated run"
on the projector.

**Test speed.** To get through a rehearsal quickly, choose 2×, 4×, 8× or 16× under Demo mode in the host panel
(or press **Test speed** in the slide controls after adding simulated players). The briefing, the rounds
and the reveals get that much shorter (at 4× a round lasts 25 seconds), and the simulated players keep pace.
The clock shows real seconds. The speed is remembered per game
code, in this browser only, and it is ignored unless the game has simulated players in it, so a real class
always runs at normal speed.

## If the Wi-Fi fails

Double-click **Start Offline.command**. The whole game then runs inside the laptop's browser with
simulated players only; phones cannot join. To go back to the live game, choose **Live** on the host
panel's first screen.

## What you can edit

| File | What it controls |
|---|---|
| `data/cards.json` | The large companies and the people inside them, the start-ups (one is drawn for each team), the three jobs, the three rules on the briefing screen, and the wording of each move and message. All invented, all drafts: rewrite freely. |
| `data/benchmarks.json` | The "Real world" line under each dashboard metric. Empty until you fill it in. |
| `css/theme.css` | The colour palette and font. |
| `js/config.js` | Team names, timings, the rounds, budget and chances of each move (`game`), points (`points`), Supabase connection. |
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

- When the host presses Start, the laptop forms the teams (from the tables the players tapped, or at
  random), draws which message each company cares about, deals the jobs and the networkers' contacts (spread evenly over every
  door of every company in play), and stores it all.
- A move is rolled by the referee the moment the founder makes it: this browser in offline mode, the
  database in the live game. The referee also checks the job: only a founder can spend, only an analyst can
  set the message, only a networker can introduce.
- A team's company is fixed once it has made its first move; the message can change at any time.
- Which message a company cares about is never sent to a team that has not earned it, nor to the projector.
- Points are worked out from the moves and introductions; nothing else is stored.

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
The game uses the functions in `008_teams.sql` and `009_tables.sql` (`sim_team_*`); the earlier files are kept because that file
builds on their tables and helpers.
Phones can never read a table directly, so hidden card information stays hidden.
