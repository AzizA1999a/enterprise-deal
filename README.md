# The Enterprise Deal

Slides with a live classroom activity about marketing a start-up to a large company. Students join on their
phones and tap the number of the table they are sitting at; each table becomes a team, so nobody has to move
(the app can also split the class at random instead).

The activity is called "What would you do?". Twice in the talk (slides 7 and 20) the room gets a real company at a
turning point, with the name hidden. Each table picks one move and writes one sentence: why. The screen then
shows how the room split and every table's reason, and names two tables that chose differently so they can
explain. Only then does it show what the company really did, with its source.

Nobody votes, and there are no points and no winner. Afterwards the slides put what the tables wrote next
to the research.

Between the two cases, on slide 15, the class plays a second, separate game: **Sellers and buyers** (see
"Sellers and buyers: the second game" below; slide 14 explains it first). It has its own pages in `market/`, its own host page and its own game code.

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

## Sellers and buyers: the second game (slides 14 and 15)

Rebuilt on 8 December for Aziz's own design: "make the game have the class divided into 8 groups: groups 1 through 4
being buyers, groups 5 through 8 being sellers. Arrange for each group of buyers to have a pair of sellers that they
work with, and they have to negotiate within themselves. The win or loss can be measured by whether or not the buyers
buy." Then: "add a slide before the game to explain it" (slide 14).

| Page | Who uses it | File |
|---|---|---|
| Player | every student, on a phone (slide 15 shows the QR code) | `market/index.html` |
| Host page | the presenting computer, or a teammate's device | `market/host.html` |
| Projector | shown inside slide 15; also opens by itself | `market/screen.html` |

**How it plays (since 9 December: 2 buyers and 6 sellers, on Aziz's word).** The class sits in 8 groups (the same
table numbers as in the cases). Groups 1 and 2 are buyers, each a large company that already has a supplier. Groups 3
to 8 are sellers, six start-ups that sell the same kind of software. Sellers 3, 4 and 5 go to buyer 1; sellers 6, 7
and 8 go to buyer 2. They negotiate face to face, one seller at a time. Each phone holds its group's card. 45 seconds
to read it, then 4 minutes: one minute for each seller (the screen and the phones say whose turn it is), and the last
minute for the buyers.

- **Each seller has an advantage** on its card (an introduction, a partner, a customer to call, a certificate, thirty
  small customers, the lowest costs) and one weak spot it does not have to mention.
- **The seller does something:** every seller group saves one move on a phone (start small, money back, or cut the
  price) with its offer in one line. The last one saved counts.
- **The buyer has something to lose:** its card says what happens if it buys and the start-up fails, and what staying
  with its supplier costs. A buyer group saves one decision: buy from one of its sellers, or stay, and one line why.

A seller wins when its buyer buys from it, so at most two of the six win. The results show, for every buyer, what it
did and why, every seller's move, the weak spot of the seller it bought from ("the risk it took"), and how many
sellers won with each move.

With 6 groups two sellers go to each buyer (90 seconds each); with 4, one each. Groups 1 and 2 always buy (set the
number on the host page). A group nobody taps is left out, and the game will not start with only one side present.
The database is unchanged: a move is saved the same way as a decision, with its own tags.

Every company, product and number in the game is invented, and the screen says so. The cards in
`market/data/cards.json` are drafts for the team to rewrite.

**Before class.** On the presenting computer open `market/host.html` and press Create game. Slide 15 then shows that
game (it reads the code from this browser). Leave the host page open in another tab. The class joins with a second
scan when the talk reaches slide 15: it is not the same game as the cases.

**In class, with the clicker.** On slide 15 "next" starts the game (every phone shows its card), starts the
negotiation at once (it also starts by itself after the 45 seconds), and ends it early (two presses within four
seconds; it also ends by itself at zero). The results come up by themselves; the next press moves to slide 16. With
too few players, or with only buyers or only sellers, the first press says so and a second press skips the game. A
teammate can do the same from `market/host.html` on another device ("Return to a game", with the code and PIN); in
that case open the slides with `?m=CODE` so slide 15 shows that game. Run it from one place, not two.

**How it is built.** Its own folder and its own saved-data names (`b2bmkt.*`), so it cannot clash with the case game
in the same browser. `market/js/api.js`, `engine.js`, `driver.js` and `ui.js` are copies of the case game's files;
what makes it this game is `market/js/market.js` (who buys, who sells, who hears whom, what counts as a win). It uses
the case game's referee with no database change: one round, in which a buyer group's answer is its decision (the tag
`s6` means "bought from group 6", `stay` means it stayed) and its one line why. The site's own styles (`../css`) plus
`market/css/market.css`.

**Checks.** `node market/test/simulate.js` (40 offline games and the rules), `LOCAL=1 node market/test/online.js 14 8`
(one short game offline), `node market/test/online.js 26 8` (the same against the live database; delete the game it
prints afterwards).

## How the slides follow the assignment brief

A context slide (what we present and why), the hook (the first case) and a one-slide roadmap, then the six required sections in order: 1 what it is and why
now, 2 how and why it works, 3 who it is best for, 4 where it falls short, 5 audience engagement (the
room's results and a table-group task), 6 where it is heading and a sequenced playbook. References are
in APA format on the last slides. The wording is a draft for the team to rewrite in its own words.

## Running the presentation

1. Open `host.html`, press **Create game**, then **Open the presentation**. Move that window to the
   projector and press **F** for full screen.
2. Arrow keys (or a clicker) move through the slides. Some slides reveal one item per click.
3. On a case slide (7 and 19), small controls sit at the bottom left. They are faint until you point at
   them. On slide 7: **−** and **+** set the number of tables, then **Start**. For each case: **+30 s**,
   **Time is up: show the room's split**, **Show what really happened**. On the next case's slide:
   **Open case 2**. A case never opens by itself, and each case stays on its own slide: when the game is
   on another case, the controls say which slide and offer a button that goes there.
4. Students scan the QR code on slide 7, type their name and tap their table number.
5. The "Your answers" boxes on later slides fill in from the answers as the talk goes on.
6. In the host panel, **Download CSV files** saves every answer, every player and the event log.
   **Reset game** clears players and results but keeps the game code.

## How the game is played

- **The split.** Two ways, chosen in the lobby (host panel, or the − and + on slide 7): students tap their
  table number and each table becomes a team (the default, eight tables at most), or the app splits everyone
  evenly at random and people move to sit together. A late joiner is asked which table they are at.
- **A case has three steps.**
  1. *Decide.* The case and its choices are on the screen, with a clock (`writeSeconds` in `js/config.js`).
     Any member of a table can pick a move, type the reason (up to 140 characters) and press Save; the last
     save is the table's answer. At zero, or when the host presses "Time is up", the answers are collected.
  2. *How the room split.* One bar per choice with the tables that chose it, every table's reason, and two
     tables that chose differently, with a question for them (`talk` on each case in `data/cards.json`). It
     stays until the host presses "Show what really happened".
  3. *What really happened.* The company's name, what it did, what happened, the lesson and the source
     (`reveal` on each case), beside what this room chose. It stays until the host opens the next case from
     that case's slide.
- **The host can hide an answer** from the host panel while tables decide; it then stays off the screen.
- **After the last case** each phone says thank you and stays there. (Until 8 December it showed a card for the group task; that task is now one question on slide 22 and needs no phone.)

## Rehearsing alone (demo mode)

In the host panel, **Add simulated players** fills the game with bots, which are split into teams like
everyone else. A simulated table gives one of the sample answers in `data/cards.json`. You can join from your
own phone at the same time: a table with a real player in it waits for that player to answer. Any room that
includes bots is labelled "Simulated run" on the projector.

**Test speed.** To get through a rehearsal quickly, choose 2×, 4×, 8× or 16× under Demo mode in the host panel
(or press **Test speed** in the slide controls after adding simulated players). Every step gets that much
shorter, and the simulated players keep pace. The clock shows real seconds. The speed is remembered per game
code, in this browser only, and it is ignored unless the game has simulated players in it, so a real class
always runs at normal speed.

## If the Wi-Fi fails

Double-click **Start Offline.command** and press **Present without a game**. Each case slide then shows the
case and its choices, and the next click shows what the company did: run the case by show of hands. (Offline
you can also create a game with simulated players only; phones cannot join it.) To go back to the live
game, choose **Live** on the host panel's first screen.

## What you can edit

| File | What it controls |
|---|---|
| `data/cards.json` | The two cases (`cases`: the story, the question, the choices, the question for the room, what really happened and its source, and the sample answers simulated tables use), the three rules on the briefing screen and start-up names (`sellers`, stored with each table but no longer shown: in the cases a table plays the real company). Slide 8 of the deck repeats case 1's five choices in the same order, so change both together; `test/simulate.js` fails if they differ. The wording is a draft to rewrite. The facts in `reveal` come from `js/facts.js`: do not change one without its source. |
| `data/benchmarks.json` | The "Real world" line under each dashboard metric. Empty until you fill it in. |
| `css/theme.css` | The colour palette and fonts, for every page: warm off-white, charcoal, one deep green, serif headlines. |
| `css/look.css` | The slides' calmer structure (also used by the projector page): open columns under a thin rule instead of boxes, plain labels instead of pills, plain numerals instead of circles. Applies to pages with `<html class="lk">`. Remove that class and the old boxed layout comes back in the new colours. |
| `js/config.js` | Team names, the time to decide and the longest reason (`game`), the clip, Supabase connection. |
| `js/facts.js` | The research figures, cases, playbook and APA reference list shown on the slides. Never add a number without its source. |
| `deck.html` | The slides themselves. |
| `art/` | The pictures. Real ones: our own ad and a still from it (`art/ad/`), and two screenshots of the game on a phone (`art/phone-table.jpg`, `art/phone-case1.jpg`). Ten photos of real places and things from Wikimedia Commons (`art/photos/`, each credited on the last slide). One illustration is still used on the slides: the door (`hero.jpg`, made with Higgsfield), because the roadmap is a walk to that door. The other illustrations are no longer on any slide. |

After editing, reload the pages (and redeploy if the site is hosted). Each page loads its scripts and styles with a version stamp
(`?v=...`). When a `js/` or `css/` file changes, change that stamp in all eight HTML pages (five here, three in `market/`) and in `version.json`, so no
browser keeps an old copy. Every open page compares its own stamp with `version.json` once a minute: a phone
reloads itself, and the host panel, slides and projector show a red bar with a Reload button.

If a game was started from a page that was still on an older version, every page says "This game needs a
restart" instead of showing nothing. Reload the host panel and press **Reset game**.

## How the rules work

- When the host presses Start, the laptop forms the teams (from the tables the players tapped, or at random)
  and stores them. The deciding step runs on the clock; the two steps after it wait for the host.
- The referee (this browser in offline mode, the database in the live game) stores each table's answer and
  refuses one outside deciding time.
- While tables decide, no answer is sent to another table or to the projector.
- Nothing is scored. What the slides show is counted from the stored answers.
- The database was written for an earlier version (a pitch contest with votes) and is used unchanged: an
  answer is stored as a "pitch" whose label is the letter of the chosen move, and the voting step is opened
  and closed at once. `js/engine.js` (`caseStep`) says how the stored phases map onto the three steps.

## Checking it works

```bash
node test/simulate.js 28 40 6 pick
```

plays 40 offline games of 28 simulated players at 6 tables and checks every rule (`random` instead of `pick`
tests the random split).

```bash
node test/online.js 14 3
```

plays one short real-time game against the live database (`LOCAL=1` in front runs the same game offline). If
it stalls, the connection has probably hung: stop it and run it again. It leaves one finished game behind.

## Database

`supabase/schema.sql`, then `002_face_to_face.sql`, `003_rivals.sql`, `004_tokens.sql`, `005_rounds.sql` and
`006_campaign.sql`, `007_retire_old_pages.sql`, `008_teams.sql` and `009_tables.sql` in `supabase/` is the full database: private tables plus the `sim_*` functions that phones call.
Then `010_pitch.sql`, `011_retire_team_pages.sql` and `012_sign_the_company.sql`. The game uses the `sim_pitch_*` functions of 010 and 012, plus joining, table picking and team storage from the earlier files (`sim_create_game`, `sim_join`, `sim_team_pick`, `sim_team_apply`), which is why those files are kept.
Phones can never read a table directly, so nobody sees another table's answer early.

## Changes of 6 December 2026: 19 slides

The deck was cut from 31 slides to 19 (plus four reference slides, 20 to 23). The slide numbers in the
5 December list below are the old ones.

| Now | Slide | Made from |
|---|---|---|
| 1 to 5 | Title, context, case 1, "what you just did", roadmap | The separate set-up slide is gone: the case slide itself shows the code, the tables and the three rules. |
| 6 | What it is, and why now | Two slides. Three numbers instead of four. |
| 7, 8 | The chain; the buyer is buying a risk | The committee and "do nothing" slides are now links of the chain; their question for the room opens slide 7. |
| 9 | Case 2 | |
| 10, 11 | The four ways, two per slide | Five slides. One band per way (see "Later on 6 December" below). |
| 12 | And price? (the clip; `video.slide` in `js/config.js`) | |
| 13 | Four tests, each with a real company | Two slides: the tests table gained a fourth column (`co` on each test in `js/facts.js`). "Three that got in" is gone: the room meets two of the three in the cases. |
| 14 | Case 3 | |
| 15 | The giant can also hurt you | Two slides: the Powa failure beside the costs. GT Advanced is case 3 itself. |
| 16 | Group task | |
| 17 | Where it is heading, and what to do first | Two slides: three forecasts, then the five-step playbook. |
| 18, 19 | What surprised us; the answer, then "Questions?" | The Questions slide is now the last click of the answer slide, so the recommendation stays on screen. |

- Six references that no slide cites any more were removed from the list (56 remain).
- The script has 19 cards and still totals 54:00.
- Slide 4 ("what you just did") was rebuilt from case 1 as the room plays it, and the invented start-up names are no longer shown anywhere. `node test/simulate.js` fails if slide 4's five moves differ from case 1's options, or if any file in `js/` does not parse.

### Later on 6 December: the four ways redesigned, and depth put back

- **Slides 10 and 11** are now one band per way: the picture with what the buyer says, the way and why it works, the tables' answers in one orange strip (`wayline_*` in `js/views.js`), and one number on navy. The picture and the name are on the slide from the start; a click fills in the rest. In `js/facts.js` each way has one "Why it works" entry and one entry with a number (`k` is the small label on a fact).
- **Slide 6** shows the size of the market again, above the chart. **Slide 7**: links 3 and 4 name their theory (buying center; status quo bias and switching costs) with a second source each. **Slide 13**: each test carries its criterion label again. **Slide 17**: every playbook step has its own source line.
- **Script**: the opening is 0:30 shorter (slides 2 and 4) and the four ways are 0:30 longer (slides 10 and 11). Still 54:00. Handovers: 0:12:00, 0:21:45, 0:33:15, 0:51:00.
- 57 references (Heide and Weiss, 1995, is back, for switching costs).
- **Slide 7** no longer names the four ways: the chain ends on one line ("What breaks the chain: lower the buyer's risk"), so slides 10 and 11 are the first time the room sees them. Headline shortened to "Why the door is closed".
- **Script pass (evening):** every card was read against the slides and `data/cards.json`. Slide 12 now has 3:00 (the clip alone is 1:15); the time came from slides 6, 13 and 15. Still 54:00. Handovers: 0:11:45, 0:21:30, 0:33:30, 0:51:00. Slide 2 is cut to about 100 words; slide 7 says the CEB finding that is on its second link; slide 16 gives each table fifteen seconds so eight tables fit in two minutes.
- **"27th of 36" confirmed** in the article itself (Almquist, Cleghorn and Sherer, 2018: IT infrastructure buyers, loyalty measured by Net Promoter Score, 36 elements beyond table stakes); the source note on slide 12 says so.
- **Slide 15** ends on a third click: the two failures compared ("Two different mistakes"). **Slide 17** carries the Forrester prediction again, as one small line under "Our reading" (57 references).
- **Slide 17 lightened:** two forecasts instead of three (the two Gartner predictions that pull apart), shown larger. The Forrester 2027 prediction and its reference are gone (56 references).

### Night of 6 December: fewer words, on the slides and in the script
Asked for because the deck felt packed. No slide was added or removed (19 + references); no source was removed from the reference list.
- **Slide 1**: the title, the three marketing questions as three short lines, and the team. The paragraph is gone.
- **Slide 2**: a few words per card. **Slide 4**: two columns (in case 1, what marketing calls it) and the five moves with their term; "where it comes back" is gone. **Slide 5**: the six questions only.
- **Slide 6**: one-line definition, shorter card text, no market-size label. **Slide 7**: shorter lines under each link.
- **Slides 8, 10, 11, 13, 15, 18, 19**: shorter sentences; the numbers and source notes are unchanged in meaning.
- **Slide 12**: two facts, not three (the G2 line about pricing information is no longer shown or said). **Slide 15**: three facts, not four (the "stay away for now" line was our own reading and is gone).
- **Slide 17**: the playbook is five short steps with one source line under the list. The watch-outs are spoken, not shown.
- **Script**: about 2,250 spoken words, down from about 3,300. The plan is now 51:00 (was 54:00): 10 percent slow is 56:06, 10 percent fast is 45:54. Questions get 2:00. Handovers: 0:10:45, 0:19:45, 0:30:00, 0:46:30.
- Checked: layout of every changed slide with 8 tables, 6 tables and no game, opened and fully clicked; each script card re-read against its slide; both tests.

### 7 December: the explaining slide is back (20 slides + references)
- **Slide 3, "You decide it first"**: how the cases work, in four short steps, before case 1. It was cut on 6 December to get under 20 slides; asked back. Every slide after it moved up one: the cases are slides 4, 10 and 15, the clip is slide 13 (`video.slide` in `js/config.js`), references are 21 to 24.
- **Slide 2** lost its "How the hour works" bar: slide 3 now does that job.
- **Script**: 20 cards. The new card is 0:30, so the plan is 51:30 (10 percent slow 56:39, fast 46:21). Handovers: 0:11:15, 0:20:15, 0:30:30, 0:47:00. On case 1 the three rules on the screen are no longer read out: slide 3 has just said them.

### 7 December, later: slides no longer all built the same way
Asked for because the slides felt generic. Still 20 slides + references; no source added or removed; the cases and the game are untouched.
- A first version followed an invented buyer called "Anna". It was published for a short time and then removed the same day: an invented person does not belong in this deck. **Do not add invented people.**
- **Slide 5** is the bridge slide again ("What you just did is the whole talk").
- **Slide 6**: the roadmap is a walk to the giant's door, six stops, each with the brief's question under it.
- **Slide 7**: one large figure and two charts, instead of three equal cards.
- **Slide 8**: the causal chain is shown as five thoughts of the buyer (`chain` in `js/facts.js`: `q` is the thought, in our own wording; `s` is what research calls it). The slide says the lines are our wording. Same findings and sources.
- **Slides 11 and 12**: each way answers one of those thoughts, and carries its marketing term.
- **Slide 19**: the armchair picture (`art/incumbent.jpg`) and three surprises in a column.
- Kickers say "Stop 1" to "Stop 6"; the bar at the top still names the brief's six questions.
- **Script**: plan unchanged at 51:30.

### 7 December, evening: three facts corrected to match their sources

An independent grader checked numbers against their sources and found three that did not say what the source says. Each was opened again and corrected.

- **Slide 12, way 4 (McKinsey 84% / 57%)**: the source compares one focused, topic-specific partnership with institutional programmes (accelerators and the like). It does not mention business units. The slide, its source note and the script now say that, and say the partner there is the big company itself.
- **Slide 11, way 1 (Bain, about 90%)**: Bain gives this as known research and names no study; its 750-buyer survey measured something else. "750 buyers" is gone from the note.
- **Case 1 (Celonis)**: the cited article says the founders already had one project, at Bavarian Broadcasting. "No track record" and "no customers to show" became "one project" in the case, on slide 5 and in the script.
- Not yet re-checked at source: "27th of 36", the CEB 2013 figures, Slack's "68 engineers in 2014".

### 7 December, night: the rest of the grader's list

Every new fact below was opened at its source before it went in.

- **The three figures left unchecked** hold up: "27th of 36" (HBR exhibit: 27th among the 36 elements beyond table stakes), CEB's 14% and "twice as much", and Slack's 68 engineers at IBM in 2014 (CNBC, quoting a Slack spokesperson). Slack's Form 8-K carries none of those numbers and left the reference list.
- **Slide 12, way 4** now has evidence about partners: Omdia expects two in three IT dollars to go through partners in 2026, and SAP agreed to resell Celonis in 2015. The McKinsey 84% / 57% moved to the playbook (step 1, spoken), where it fits.
- **Slide 14** shows how each company did: Atlassian sold another way, Better Place failed test 2 and was liquidated, CrowdStrike and Datadog passed. Slack at IBM is spoken.
- **Slide 16**: the second failure is Quixey, a real start-up whose giant (Alibaba) was customer, investor and lender. The limits are BCG, Fastly's largest customer, and Celonis suing SAP in 2025. Powa left the deck: the BBC article behind it could not be re-opened to confirm the wording. The SOC 2 cost (a vendor's figure) is gone.
- **Slide 18**: the playbook is tied to slide 14 ("Passed the four tests? In this order").
- **Less like a quiz**: "The lesson" is "What we take from it" on the projector and the phones; the closing tally reads "you leaned to ...".
- **Script**: slides 14, 16 and 18 grew by 1:00 in all. The plan is 52:30 (10 percent slow 57:45, fast 47:15). Handovers: 0:11:15, 0:20:15, 0:30:45, 0:48:00. The cut list no longer cuts analysis; with every cut the plan is 47:40.
- References: 60.
- An independent agent then re-read every new sentence against its source and several were tightened (for example "agreed to resell in 2015", "in effect a veto", "announced its liquidation").

### 8 December: slide 5 rebuilt, and speaker 1's script as connected talk

- **Slide 5** was two lists of terms and read as vague. It now shows only the five moves the room chose from in case 1, with how many tables took each (`data-move` in `deck.html`, filled by `js/deck.js`). One click shows what marketing calls each move and which of the four ways it becomes; pricing is marked "Not one of the four". The line under the cards asks the room which one its table picked. The three ideas that were on top (liability of newness, perceived risk, the buying center) are on slide 8, where they are explained.
- **Script, speaker 1 (slides 1 to 7, 19, 20)**: rewritten as someone talking to a group, each sentence picking up from the one before. Same facts, about the same length. Slide 5 is 1:00 with one click, so the plan is 52:45 and every handover moves 15 seconds: 0:11:30, 0:20:30, 0:31:00, 0:48:15.
- **Script, speakers 2 to 4 (slides 8 to 18)**: rewritten in the same voice. An independent agent compared the old and new cards: no number, name, source or hedge was lost, and the three sentences it found that said more than before were put back. Connected sentences need more words, so slides 8, 11 and 18 each got 0:15. The plan is 53:30 (10 percent slow 58:51, fast 48:09), the margin 6:30. Handovers: 0:11:30, 0:20:45, 0:31:30, 0:49:00. Speaking time: 14:00, 9:15, 10:45, 17:30. With every cut taken: 48:40.
- **Slide 5, again**: the five tall cards were mostly empty and the way numbers ran out of order. It is now five rows that read left to right: the move, how many tables took it (one dot per table), an arrow, the marketing name (an empty dashed box until the click), and a tag "A way in" or "Not a way in". The pricing row turns dashed after the click.
- **Script, a read-through of all 20 cards**: remaining fragments joined into sentences, a few repeated openings ("So", "To be fair") varied, the roadmap on slide 6 said as a sequence, and the hand-over lines smoothed. No fact changed. About 25 seconds more speech in all; card times and the 53:30 plan are unchanged.
- **Slide 7 moved to speaker 2** (Aziz asked). Speaker 1 now hands over after the roadmap, at 0:09:15. Speaking time: 11:45, 11:30, 10:45, 17:30. The plan is still 53:30.
- **The talk opens with Aziz's own company's ad** (his idea). `art/ad/design-pattern-15s.mp4` (15 s, phone-shaped) plays over the title slide: a "Play our ad" button or the V key (`ad` in `js/config.js`; `js/deck.js` now handles more than one clip). When it ends, the question "Would a giant see this and buy from us?" appears beside it and the room votes by hands; Esc shows the title. Slide 20's script comes back to the ad. Slide 1 is 1:00, so the plan is 54:00 (10 percent slow 59:24, fast 48:36), the margin 6:00. Handovers: 0:09:45, 0:21:15, 0:32:00, 0:49:30. Speaking time: 12:15, 11:30, 10:45, 17:30.
- **Plain-wording pass** (the brief: "Natural, specific language"; avoid what makes the audience think "an AI did this"). Slogan-style lines were rewritten as plain statements: slide 2's headline, the roadmap's stop 4, the closing lines of slides 7, 9 (headline now "Buyers often choose what is safest for them"), 13 ("What about a low price?"), 16 ("A yes from a giant can still go wrong"), the playbook steps on 18, two lines on 19, two cards on 20, and case 2's takeaway in `data/cards.json`. The script's matching lines and card titles follow. No fact changed.

### 8 December, later: the opening leads to the question, and real pictures (21 slides + references)

Aziz asked for two things: pictures that are real, kept only where needed, and an opening that leads to the question instead of giving it on the first slide.

- **Slide 1 is now only the title and our own ad.** "The Enterprise Deal", the team, and a still from the ad (`art/ad/poster.jpg`, its opening shot). The still is the play button (`data-clipbtn` in `deck.html`; `js/deck.js` uses a slide's own button when it has one); V still works. The ad plays, the room votes on "Would a giant see this and buy from us?", and nothing on the slide names the question.
- **Slide 2** (topic, and why) is unchanged and now reads as the reason the vote is hard.
- **Slide 3 is new: the question.** "How does a start-up sell to a giant?" with the three marketing parts and the door. It is what the title slide used to be. Every slide after it moved up by one: cases are on 5, 11 and 16, the clip on 14, the answer on 21, references on 22 to 25. The numbers in `js/config.js`, `js/facts.js`, `test/simulate.js` and all through the script were moved with it.
- **Pictures.** Replaced with real ones: the title (a still from the ad) and slide 4 (two screenshots of the game on a phone: tapping a table, and case 1 before any answer). Removed: the seller and buyer illustrations (slide 4), the four door pictures on the four-ways slides (12 and 13; the buyer's thought now stands there as a quote), and the armchair on slide 20 (the three rows take the full width). The buyer on slide 9 and beside the four ways is a plain drawn figure (`.d-buyer` in `css/app.css`), not an illustration. Kept: the door, on slides 3 and 7, because the whole roadmap is a walk to it.
- **Taking the phone screenshots again** (needed if case 1's wording changes): open `index.html?offline=1` in a phone-sized browser window during a simulated game, take the table screen and the case 1 screen before choosing, and save them over the two files in `art/`.
- **Alignment fix on the title (Aziz sent a picture: "Enterprise" ran under the ad).** The ad still sized itself from `aspect-ratio`, and in his browser the column reserved the picture's full pixel width, so the ad sat too far left. The ad still, the two phones and the buyer figure now have fixed sizes in rem and their images are positioned inside the frame, so no browser can size the layout from a picture. The ad is straight, its top lines up with the top line of text and its bottom with the name chips; the phones are straight too. The title is 8.6rem.
- **"The hour" is gone (Aziz: "dont talk about the hour and foucos more the deep dive presentation").** The brief calls this a Marketing Deep Dive Presentation, so slide 3 says "Our deep-dive question", the roadmap "Our deep dive, in six stops", and slide 20 asks "What surprised you most in this deep dive?". The script says "deep dive" or "presentation" wherever it said "hour". The time plan in the script still uses minutes: that is for the speakers, not the room.
- **Slide 6 rebuilt as cards (Aziz: "i dont like the design" of the five rows; he chose this from two mock-ups).** Top row: the five moves, each with how many tables took it (`data-move`, filled by `js/deck.js`). Under each is a dark card with a question mark. One click turns the five over: the marketing name and "A way in" or "Not a way in"; pricing becomes a dashed outline. Styles are `.d-mvb` in `css/app.css`; the old `.d-moves` and `.d-mv5` styles are gone. `test/simulate.js` still checks that the five titles match case 1. The layout checker reports the number badges as "spills out": they sit on the cards' corners on purpose.
- **Real photos on five more slides (Aziz: "why there are no pictures in the slides use more real photos and pics").** Nine photos from Wikimedia Commons, downloaded with his permission into `art/photos/` at 1280 px. Each case shows its photo only at the reveal, because the photo gives the name away: Siemens head office (slide 5), Bishops Square in London, Allen & Overy's address in 2023 (slide 11), a sapphire crystal and an iPhone 6 (slide 16). The four tests (slide 15) have a small photo beside each company; the Quixey card (slide 17) has Alibaba's head office across its top. The data is `reveal.pics` in `data/cards.json` and `fit[].co.img`, `failures[0].img` in `js/facts.js`; `casePics()` in `js/views.js` and `js/facts-render.js` draw them. All frames have fixed sizes. When no game is running the case slide puts the photo under the name and the two facts side by side.
- **Captions say only what was checked.** The sapphire crystal is not GT Advanced's and the caption says so. The CrowdStrike building is its former head office (alt text and credits). Allen & Overy's address comes from Companies House (registered office at One Bishops Square until October 2026). No free photo of Celonis or Harvey exists, so those two have none.
- **Slide 26 is new: picture credits.** `pictures` in `js/facts.js`: every photo with its maker, year, licence and link, plus our own ad, the game screenshots and the door (an illustration made with an AI tool). The deck is 21 slides, references on 22 to 25, picture credits on 26.
- **Bigger pictures, fewer words (Aziz: "less words on the slides and the pictures should be bigger").** The case reveals (5, 11, 16) are rebuilt: the photo runs down the whole right side to the slide's edges, and the two text boxes became two or three big figures (`reveal.beats` in `data/cards.json`, the same facts as `did` and `then`), then the takeaway and a row of small cards for what the tables chose. `reveal()` in `js/views.js` draws it for both the game and the no-game slide; with no game the slide opens on the question alone and one click swaps it for the reveal. The four tests (15) are four cards: question, "Go when", a photo, the company; the "Think twice when" column is spoken only. The failures slide (17) has Alibaba's head office down the right side with the Quixey steps on a card over it; the first two steps lost their second lines and "What they share" is one sentence (the script says the rest). Photos and figures fade in (off when the computer asks for reduced motion). The layout checker reports the photo captions and the page number as outside the slide's floor: they sit on the photo on purpose.
- **The clicker does everything (Aziz: "I dont wanna click anything on the slide because I am using a remote clicker").** `next()` in `js/deck.js` now does the next thing the slide is waiting for, in this order: close a film that is open, play this slide's film (the ad on slide 1, the clip on slide 14), start this slide's timer (slide 18), show the next hidden item, run the game's next step on a case slide in the presenter's browser (`gameStep()`: start, open the case, show the split, show what really happened, and on the next case's slide open that case), and only then move to the next slide. Ending a round while tables are still writing takes two presses: the first only warns. Game steps are locked for 2.5 seconds after each press so a double press cannot skip one. Back closes a film or goes one slide back. F5 (the "start show" button of many clickers) switches full screen. The buttons on the slides still work with a mouse; "+30 s", the number of tables and "Create game" are the only things with no clicker equivalent. The script's notes say "press next" instead of naming buttons.
- **Script.** Card 1 is the ad and the vote (0:45). Card 3 is new (0:15): the question, said once. The 15 seconds came out of card 1, so slides 1 to 7 are still 9:45 and the plan is still 54:00 with the same handover times. No fact changed in this pass.

### 8 December, last: two new slides, so the talk is not about one thing only (23 slides + references)

Aziz asked for international trade and for "how it was and how is it now"; he saw both as mock-ups and said "Yes, build both".

- **Slide 8 is new: then and now** (speaker 2, 1:15). It opens with a question for the room ("It is 1900. How does one company find another to sell to?"), then one card per click: 1870 travelling salesmen, 1887 the NCR sales script, 1895 the Leipzig sample fair, 1999 Alibaba.com, and now (ten channels, thirteen people, both averages). The closing line ("the buyer still has to trust a stranger") is ours and the slide says so. Styles: `.d-era` in `css/app.css`.
- **Slide 15 is new: abroad, the same four ways** (speaker 3, 1:15). International trade as the same risk problem with distance added: 52% of world goods trade is intermediate goods (WTO, end of 2023, fuels left out), then one row per way: a bank's promise (trade finance), the trade fair (Canton Fair), small steps abroad (Johanson and Vahlne, 1977), an intermediary (22% of China's exports in 2005: Ahn, Khandelwal and Wei, 2011). Matching them to the four ways is ours and the slide says so. Photo: a container ship at Burchardkai, Hamburg (`art/photos/container-ship-hamburg.jpg`, downloaded with his permission). Styles: `.d-xn`, `.d-xb`.
- **Every slide after 7 moved.** Old to new: 8 to 9, 9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 14, 14 to 16, 15 to 17, 16 to 18, 17 to 19, 18 to 20, 19 to 21, 20 to 22, 21 to 23. The cases are on 5, 12 and 18; the clip is on 16 (`video.slide` in `js/config.js`). Older notes in this file use the numbers of their day.
- **References: 71 on five slides (24 to 28); picture credits on 29.** Eleven new entries; `js/facts-render.js` now fills `sources1` to `sources5`.
- **Script: 23 cards, plan 54:30 (Aziz chose "Small trims" over dropping the clip).** The two new slides cost 2:30; 2:00 came back out: slides 2, 4 and 7 are one or two sentences each (0:45), slides 8, 10 and 16 take one answer from the room, not two (0:55), and slide 22 has two surprises, not three (0:20; the price one went, because slide 16 already says it). 10 percent slow is 59:57, fast 49:03. Handovers: 0:09:00, 0:21:05, 0:32:50, 0:50:20. The cut list no longer offers the trims already taken; with every remaining cut the plan is 50:40.
- **Slide 22 with two surprises:** `surprised` in `js/facts.js` has two entries; `.d-rows` uses `grid-auto-rows` and the two cards have larger type so they are full.

### 7 December, after the two new slides: a calmer look, and a short film on slide 8

Aziz: "it is Marketing class ... change the colors and the funky look of the slides ... less squares and circles on the words and make things flow within the slide itself." He was shown two looks and chose "Look B, green serif".

- **Colours and fonts** (`css/theme.css`, all pages): warm off-white paper, charcoal text, one deep green; Source Serif 4 for headlines and numbers, Instrument Sans for text. The cream, navy and orange are gone, and so are the hard drop shadows and the paper grain.
- **Structure** (`css/look.css`, the slides and the projector page): boxes became open columns under a thin rule; pills became plain small-caps labels; numbered circles became plain numerals; the top bar is plain words; the names on slides 1 and 23 are plain words. One dark band per slide is kept for the line the slide ends on ("What we take from it", "What changes it", "Our reading").
- **The door** on slides 3 and 7 is the same illustration, shown in the deck's two colours (a CSS filter, no new file). The credits slide says so.
- **Slide 4**: the two phone screenshots were taken again in the new colours (`art/phone-table.jpg`, `art/phone-case1.jpg`), the case screen before any table has chosen.
- **Fewer words**: slide 11 shows one table's reason for each move (four at most, large) instead of all eight in small type; the case slide still shows every table's reason. Slide 9's last line is shorter. Slide 16 lost two repeated lines. Slide 14's longest source note is shorter (same sources). Slides 2, 6, 16 and 21 use larger type where they had empty space.
- **A short film on slide 8** (Aziz sent the link): a 30-second B2B explainer film, posted on YouTube in 2019 by an explainer-video agency (Video Guru) as an example. It is `pitch` in `js/config.js` and plays on the sixth press of "next" on slide 8, after the "Now" column (`after: 5`; `js/deck.js` lets a clip wait until that many of the slide's items are showing). It is cited on the slide and is reference number 72. **Nobody on the team has watched it with the script in hand yet: the sentence before it in the script is a draft.**
- **Time**: the film costs 0:40 (see also slide 2 below). The team has not chosen where the added time comes from; the script says so and lists "do not play the film" as the first cut.
- **"Giant" is gone** (Aziz: "I don't like the word, write something like large companies"). Slides, script, the ad's question and the two game lines that used it now say "large company" / "large companies"; the roadmap is "A walk to a large company's door". Older sections of this file still quote the old wording.
- **The question is the group's own, word for word** (Aziz: "this is our question leave it as it is"): "How a start-up can reach big players to sell their products and services. (B2B marketing)", with "Group 4" on slides 1 and 3. It is on slides 3 and 23 and in the script. Do not rephrase it.
- **Slide 1 is now "What is B2B?", and Taylor opens the talk with it** (Aziz: "lets have a slide of definition ... what is B2B", "we should start by asking the class if one ever worked on B2B business", then "a quick intro slide at the beginning for speaker 4 with the question that I mentioned"). It opens with only a question to the class ("Has anyone here worked in a business that sells to other businesses?"); one click shows a one-line description from an American Marketing Association page, B2C beside B2B (a café example, ours), and what changes: the buyer is a group (Webster and Wind, 1972). The title with our own ad is now slide 2 (Aziz), and the group's question is still slide 3. The old "Our topic, and why" cards are gone. The deck opens slide 1 with its question only (`show(start - 1, start > 1)` in `js/deck.js`); every other slide still opens with everything on it. The opening is 1:15 where the old slide was 0:15, so with the film **the plan is 56:10 and a run 10 percent slow ends at 61:47**: 100 seconds the team still has to find. Speaking time: Aziz 10:55, Karina 12:45, Marc 11:45, Taylor 18:45; handovers at 0:01:15, 0:10:00, 0:22:45, 0:34:30 and 0:52:00.
- An independent check of the opening (7 December) confirmed the AMA sentence word for word, the Webster and Wind reference, and every sum in the time plan. It found four slips, all fixed: the group-task cut saves 2:15, not 2:00; two notes disagreed about when to cut; the last slide said "three marketing questions" where the script says one; and a script line said the ad was "made for other companies", which nothing in the project shows.
- **8 December: sellers and buyers replaces case 2 on slide 14.** See "Sellers and buyers: the second game" above. The case game now has two cases (`game.rounds: 2`; Celonis on slide 7, GT Advanced on slide 20, now called case 2). The Harvey case, its photo and its reference are gone (47 references). Slide 6 says "Two real companies" and its phone picture was taken again ("Case 1 of 2"). The roadmap names "Sellers and buyers" beside part 2. Script: card 14 rewritten (8:30 instead of 4:30), so the plan is 59:20 with 0:40 of margin; 10% slow is 65:16.
- **8 December: slide 19 has no "Go when" lines** (Aziz: "delet go when"). The photos are taller and the four questions start level (`css/look.css`).
- **8 December: slide 2 asks "Has anyone here done B2B sales?"** (Aziz's wording), and the third column now says only "The buyer is a group." (he asked to delete "Each one has something to lose."). The source line under the columns and script card 2 say the same.
- **8 December: the name is now "B2B marketing"**, the topic, with "Group 4 · Marketing deep dive" above it. Aziz disliked "Small company, big door", and then said of "How start-ups sell to large companies": "I dont wanna replicat the question many times". The question now appears only on slides 4 and 25. Changed on the cover (9rem, two lines), in the top bar of every slide (`title` in `js/config.js`), and in the page titles of the deck, script, phone, projector and host pages. The door wording inside the deck (slide 11 and slide 23 headlines, "knock" on slides 11 and 19) is unchanged. The older note below is history.
- **The name on the first slide is now "Small company, big door."** (Aziz: "the enterprise deal at the first slide is not good, make it less generic and more human made"). The door is the picture the whole deck already walks toward (slides 3, 7 and 9), and the group's own ad beside the title opens on a doorway. The same name is in `js/config.js` (`title`), so the top bar of every slide, the phone page and the host page show it too. The web address and the repository keep the old name (`enterprise-deal`) so the links and QR codes do not change. This is one of three titles shown to him as pictures; if he picks another, change the slide 1 line in `deck.html`, `title` in `js/config.js` and the five `<title>` tags.
- **The team's names are in**: Aziz, Karina, Marc, Taylor (`team` in `js/config.js`, in speaking order). Wherever these notes say "speaker 2", "speaker 3" or "speaker 4" they mean Karina, Marc and Taylor.
- **A cover page, and the ad after the question** (Aziz, after the first publish that day: "we need a cover page slide and slide 2 should be after the main question"). The deck is now **24 slides + references 25 to 29 + picture credits 30**: 1 the cover (the name, Group 4, the four names, the course line, and a doorway that is the first frame of our own ad, cropped below the ad's caption); 2 "What is B2B?" (Taylor); 3 the group's question (Aziz); 4 our own ad with the vote "Would a large company see this and buy from us?" (Aziz); 5 onwards is the old slide 4 onwards, every number one higher. `js/config.js`: the ad is `slide: 4`, the film `slide: 9`, the Office clip `slide: 17`. **Every slide number written before this entry in these notes is the old numbering.** The time plan did not change (56:10): the cover is ten seconds taken from Taylor's 1:15.
- **"Trust" instead of "Borrow trust"** on slides 14 and 16 (Marc's edit, he called them 13 and 15 in the old numbering), in his two script lines, and as the label in `data/cards.json`.
- **The film is gone again** (Aziz, the same evening: "I dont see how the video in slide 9 relate to the slide", then "Remove it"). It was a tablet-stand maker's ad aimed at shops and cafés; it had nothing to do with "then and now". Removed: `pitch` in `js/config.js`, the source line on slide 9, the reference (72 references now), and every mention in the script. Slide 9 is 1:05 and six clicks. **The plan is 55:30; a run 10 percent slow ends at 61:03**, so the team still has 60 seconds to find. Handovers: 0:01:15, 0:10:00, 0:22:05, 0:33:50, 0:51:20. Speaking: Aziz 10:55, Karina 12:05, Marc 11:45, Taylor 18:45. Anything above in these notes that says the film plays is out of date.
- **Back inside the time rule** (Aziz: "yes trim"). Four quarter-minutes came out of the script: in case 1 the two tables get about fifteen seconds each (the room-split step is 1:30, as in cases 2 and 3); slide 10 keeps its show of hands but not the follow-up answer (the slide's small line now says "Hands up."); the comparison after the group task is 0:45; slide 22 ends without a last question to a table. **The plan is 54:30; a run 10 percent slow ends at 59:57.** Handovers: 0:01:15, 0:09:45, 0:21:35, 0:33:20, 0:50:20. Speaking: Aziz 10:40, Karina 11:50, Marc 11:45, Taylor 18:15.
- **Taylor now asks the group's question too** (Aziz, with a screenshot of script card 3: "the question at the beginig for taylor ... this one I mean"). Slide 3 is Taylor's: Taylor speaks slides 1 to 3 (1:30) and hands over after the question; Aziz starts on slide 4, the ad, at 0:01:30. Speaking times are now Aziz 10:25, Karina 11:50, Marc 11:45, Taylor 18:30. The plan total (54:30) and every later handover are unchanged. The handover and speaking times in the entry above are the ones before this change.
- **Slide 8 (the roadmap) rebuilt** (Aziz, with a screenshot of the winding path: "I dont like this and the wording is not sufficient and not clear"). The path with six pins and door metaphors ("Who is knocking?", "Why it stays shut") is gone. It is now a plain list of the six parts beside the door picture: the bold line is the brief's question in plain words, the grey line says what we show, and the cases and the group task are marked on the right. Headline "What we cover, in order". The small labels above later slides say "Part 1" to "Part 6" instead of "Stop"; the script says "part one". The old `.d-walk` styles are still in `css/app.css`, unused.
- **References on two slides** (Aziz: "shrink references to max of two slides"). All 72 entries are still there, complete, in three columns of small print (about 12 px on the 1600 px stage) on slides 25 and 26; `js/facts-render.js` now fills `sources1` and `sources2` and splits by length of text so both slides are equally full. Picture credits moved from slide 30 to 27; the deck is 24 slides + 2 of references + 1 of picture credits = 27.
- **References cut from 72 to 61** (Aziz: "reduce references and check if more things can be from one source"). First checked: all 72 were cited in visible slide text, so nothing was simply unused. Cut by merging:
  - Lines that named two or three sources for one point keep one: Samuelson and Zeckhauser (Heide and Weiss out), Spence (Kirmani and Rao, Wiik et al. out), Janz (Leslie and Holloway out), Robinson, Faris and Wind (Anderson, Chu and Weitz out).
  - "Venture clienting" cites only Baumgärtner et al., 2025. Checked at the source: it is the one paper of the three that uses the term and says the company buys rather than invests; Kurpjuweit and Wagner call it "startup supplier programs" and Weiblen and Chesbrough do not use the term.
  - Slide 11's buying-group size uses the Forrester figure already on slide 9 (13 people, on average), so the Gartner May 2025 release is out (its "5 to 16" was an analyst's remark, not a survey result).
  - The Menlo chart shows 2025 and 2026 only, both from the 2026 report; the 2024 bar (36%) needed the 2025 report, which also labelled it differently ("start-ups"). The note now says frontier AI labs (the report says "frontier labs" and names Anthropic, OpenAI and Google) and no longer suggests the 2025 bar leaves them out. "Switching costs" left slide 11 with Heide and Weiss: the line is "Status quo bias" only.
  - Two side remarks left the source notes on slide 15 with their sources (E-3 Magazin 2017 quote; Microsoft 95%, Schuster 2019); the script lost the spoken clause about the quote.
  - Checked and NOT merged, because the kept source does not carry the claim: Gartner March 2026 does not repeat the 61%; Kotler 16th ed. and Cialdini 2021 could not be confirmed for perceived risk, buying situations, trialability or foot-in-the-door, so Bauer, Robinson, Rogers and Freedman and Fraser stay.
  - Gartner entries relabelled 2025a (June), 2025b (August), 2025c (November).
- Slide 23 asks "What surprised you most about B2B marketing?" (Aziz did not want "in this deep dive").
- Checked: every slide photographed in every game state and looked at; no overlap; columns measured for alignment (slide 21's two columns now end on the same line); `test/simulate.js` and `test/online.js` pass. An independent agent compared the text changes with the published version.
- **Sources only for the main things; picture credits slide deleted** (Aziz: "delete the picture credit and make the references less because this makes it very AI made. Dont put references for every word just for the main things"). The rule now: a source sits beside every figure and every company case, and nowhere else (the three bare history years on slide 9 are the exception). The reference list is 41 entries on slides 25 and 26; the deck is 26 slides.
  - Research terms keep their names on the slides but lost the author-year tag. If the professor asks, these are the sources (also in the script under "Questions you may get"): liability of newness, Stinchcombe (1965); perceived risk, Bauer (1960); buying center, Webster and Wind (1972); status quo bias, Samuelson and Zeckhauser (1988); loss aversion, Kahneman and Tversky (1979); judging a young firm by the company it keeps, Stuart, Hoang and Hybels (1999); costly signal, Spence (1973); trialability, Rogers (2003); a small yes first, Freedman and Fraser (1966); "new task" purchase, Robinson, Faris and Wind (1967); one kind of buyer with one problem, Moore (1991); small steps abroad, Johanson and Vahlne (1977); one large customer hurts profit early, Irvine, Park and Yıldızhan (2016); deal size, Janz (2014); growth after the first sale, Jain, ChartMogul (2023); social proof, Cialdini (2021); offer, channel and price, Kotler, Keller and Chernev (2022).
  - History on slide 9 without a source line now: the NCR sales script of 1887 (Friedman, 1999), the Leipzig sample fair of 1895 (Leipziger Messe, n.d.), Alibaba.com founded in 1999 (Alibaba Group, Form F-1, 2014). The census figures keep Hollander.
  - The full APA entries for all of these are in git history (`js/facts.js` before this change).
  - Picture credits: the slide is gone; `pictures` in `js/facts.js` stays as our record. Photos whose licence asks for a credit carry it on the slide: the case photos and slides 16 and 20 already did; slide 18 got one line (`fitPhotos`). The door picture is an AI-made illustration; that was stated only on the credits slide and is now stated nowhere in the deck.
- **New cover photo** (Aziz, with a screenshot of the cover: "change the picture here bring something else"). The dark frame from our ad and its label "A doorway from our own ad" are gone. The cover now shows one person walking into a large glass lobby: *A person walks through a modern building lobby*, Matthew Jackson, Unsplash (Unsplash licence: free to use, no credit required), saved as `art/photos/cover-lobby.jpg` (1300 x 1950, cropped by the slide to the lower part). He approved the download and saved the file himself, because Unsplash blocks automated downloads. `art/ad/cover.jpg` deleted (nothing else used it). Photographed at three screen sizes and looked at; no overlap. Stamp `2026-12-08z`.
- **Slide 23 gets the price point back** (Aziz, 8 December, with a screenshot: "for the surprise part add that the price is not important part"). Three rows now, in this order: 40-60% no decision; **27th of 36** ("is where cost reduction ranked for buyer loyalty. We had assumed cost comes first.", Almquist et al., HBR, 2018, IT infrastructure buyers, loyalty and not the first purchase: the same finding as slide 17); 84%. The rows are a little smaller so three fit (`css/look.css`, end of file). Card 23 is 1:05 with three clicks. An independent check against the article confirmed the figure (40 elements less 4 table stakes = 36; cost reduction 27th on loyalty; buyers had put it first) and found two overclaims, now fixed: the script said price "is not what decides" / "not what wins the deal", but the study is about loyalty, so card 23 says "not what keeps a buyer" and card 17 says "it does not lower the buyer's risk". The cut list says dropping the two later surprises saves 0:30 (floor 50:15).
- **Slide 7 says what it is** (Aziz, same message: "for slide 7 I still dont know what is it and why we have it"). Same layout, plainer words: kicker "Back to case 1", headline "Your five moves, in marketing terms" (was "Your five moves are the whole talk"), first row labelled "What you chose from in case 1". The "A way in" tags are gone; only Pricing keeps a tag, "Does not lower the risk". Bottom line: "Four of them lower the buyer's risk. A low price does not. Part 2 shows why." Why the slide exists: it links the case the room just played to the rest (the five moves are the four ways of slides 14 and 15, plus price on slide 17) and gives each move its marketing name. Card 7 is 0:50, ten seconds shorter, which pays for slide 23: the plan stays 54:30. Handovers move ten seconds: 0:09:35, 0:21:25, 0:33:10, 0:50:10. Stamp `2026-12-08z`.
- **New slide 3: "Selling to businesses: three companies you know"** (Aziz, 8 December: "add to the introduction a part that talks about how B2B grow these companies and what they were doing before and what now and how much is generated out of the B2B, if you can make it a graph ... Amazon, Nvidia, Shopify"). Taylor presents it, before the question (his choice). The slide opens with each company's start (Amazon 1995, an online shop for books; Nvidia 1993, 3D graphics for games; Shopify's founders 2004, an online snowboard shop); one click shows what each sells to businesses now, a two-bar chart and one share: AWS sales $7.9B (2015) to $129B (2025), 57% of Amazon's operating profit; Nvidia data center sales $0.3B (fiscal 2016) to $194B (fiscal 2026), 90% of revenue; Shopify revenue $0.2B (2015) to $11.6B (2025), 56 times. Every figure was read in the company's own filing (exact values are in the comment above `grew` in `js/facts.js`); seven reference entries added (48 now, print 0.7rem so two slides still hold them). An independent check confirmed every figure at the filings and led to these fixes: the headline no longer says the three "grew by" it (for Amazon AWS is 18% of sales, 57% of operating profit); the three charts share one scale (max 194) so Shopify's bar is not drawn as tall as Nvidia's; the script says "In 2015", not "ten years ago"; Nvidia's start reads as its own history page puts it; four slide numbers the renumbering had missed in the script were corrected. `js/facts-render.js`: the chart takes a prefix (`pre`), and `#grew` is drawn from `F.grew`.
- **Everything after slide 2 moved up by one** (27 slides: 25 + references 26 and 27). Slide numbers shifted in `script.html`, `deck.html`, `js/facts.js`, `js/config.js` (film on 18, ad on 5), comments and `test/simulate.js`.
- **No trims for it, by his choice** (asked twice: he chose "Keep both slides" over replacing the five-moves slide, then "No trims"). Plan **55:20**, margin 4:40; 10 percent fast 49:48, 10 percent slow **60:52**, which is over the 60 minutes: the old rule (plan plus 10 percent must fit) no longer holds and the script says so. Handovers: 0:02:20, 0:10:25, 0:22:15, 0:34:00, 0:51:00. Speaking: Aziz 10:25, Karina 11:50, Marc 11:45, Taylor 19:20.
- **No instruction lines under the questions** (Aziz, 8 December, with two screenshots, "Hands up: yes, then no." and "Hands up. One of you: what did you sell, and to whom?": "delete them from the whole presentation it make the presentation looks so stupid"). The grey line under the opening question is gone from slides 2, 10, 11, 12, 19, 23 and 24, the "Hands up" line is gone from the ad slide (5), and the ad film no longer shows one beside its question (`askSub` in `js/config.js` is empty). The speaker still says them: every one is in the script card for its slide. Rule from now on: a slide shows the question only, never how the room should answer it.
- **The four ways on the group task slide (22)** (Aziz, 8 December, with a screenshot: "maybe here you put the four ways somewhere in the slide, so they remember"). Under the three steps, a small block "The four ways": 1 Trust, 2 Show proof, 3 Shrink the first step, 4 Walk in with a partner, the same numbers and names as slides 15 and 16. It replaces the grey line "Trust · proof · a small step · a partner" under step 2. Stamp `2026-12-08z`.
- **Group task: the tables now get feedback** (Aziz, 8 December: "my problem with this slide is how we tell them what is right and wrong, I feel the activity is not well planned"). Before, the tables reported and one general sentence followed. Now each card in `data/cards.json` (`situations`) has `ours` (our own two moves, as two of the four ways) and `why` (one line, used in the script). After the reports, the slide's click shows "Ours: 1 then 3" on every card and the box "Our two moves are on each card. No single right answer. A strong plan uses what you have, and covers what you lack." The script card has all eight with reasons, and how to judge an answer that differs (one move uses what the card has, the other covers what it lacks; "lower the price" and "do all four" are always weak). The eight readings are ours, for invented cards: 1: trust, step. 2: proof, partner. 3: partner, proof. 4: partner, step. 5: trust, step. 6: trust, proof. 7: partner, proof. 8: proof, step. Phones still show only the card, not our moves. Time unchanged (7:15). The report sentence changed too (he could not fill in the old one: "First we trust because the buyer fears we shrink the first step"): it is now "Move 1 is ___, because ___. Move 2 is ___, because ___.", which matches the two moves and the two questions used to judge them; the script gives a spoken example.

- **Slide 22: the group task is now one question** (Aziz, 8 December: "change this activity with: How would you approach a prospective client from a B2B sales perspective?", then "slide 22 make an activity upon the question"). The invented bank, the eight table cards and the "two moves" are gone from the slide, the phone, `data/cards.json` (`company`, `situations`) and `js/deck.js`. The slide shows his question, word for word, with one line of context (a start-up, and a large company that has never heard of it) and a three-minute timer; on the right, three short questions each table answers in one line: who do you contact first, what do you bring, what do you ask for. After the tables report, three clicks show our own answer under each (someone they already trust; proof that it works; one small first step), which is the four ways of slides 15 and 16 in the order you would use them. Our answers are our reading, not data: the script card says how to judge a different answer. The card is 6:15 where the old one was 7:15, so the plan is 58:20 with 1:40 of margin.

- **After an independent check of the game swap (8 December).** On slide 14 no press can trap the presenter any more: with fewer than two players, or with no answer from the server yet, the first press says so and a second press skips the game. A press that would leave the slide while the game runs from another device, and the press that closes the market early, both take two presses a moment apart, so a clicker that sends one press twice or a held key cannot do it. If the game's screen is still loading, the first press waits. When the main game is offline ("Start Offline"), this game is offline too. The phones get a "Back to the cases" link after the market, because slide 20 needs them in the first game again. One invented incumbent was renamed (its name contained "Giant"). In the script: card 25 reads two lines (two cases), the "three minutes behind" rule is now a minute and a half (the margin is 1:40), and the set-up list says what to do with a game left from rehearsal.

- **The slide on selling abroad is deleted** (Aziz, 8 December, with a screenshot of slide 17, "Abroad: the same four ways": "delete this slide completely"). Gone with it: its script card (1:15), its four references (WTO twice, Canton Fair, Ahn et al.), the Hamburg photo and its credit, and the hand-over line on card 16, which now leads straight to price. **Everything after slide 16 moved up by one** (26 slides: 24 + references 25 and 26): price is 17, the four tests 18, case 2 is 19, the second failure 20, the group task 21, 2028 and the playbook 22, what surprised us 23, the answer 24. The entries above this one use the numbers of the day they were written. Plan: 57:05, margin 2:55; 43 references, 12 picture credits.

- **8 December, last: the game rebuilt for eight groups, and a slide that explains it** (Aziz's words are quoted in "Sellers and buyers: the second game" above). The 23 November market (single roles, tokens, a computer-played supplier) is gone from `market/`. New slide 14, "Sellers and buyers: who gets a yes?": the two sides, who hears whom, how a seller wins. The game is slide 15. **Everything after slide 13 moved by one** (27 slides: 25 + references 26 and 27): `script.html`, `deck.html`, `js/facts.js` credit tags, `js/config.js`, comments. Script: card 14 (1:00) and card 15 (7:15: join 1:00, read 0:45, negotiate 4:00, results 1:30).
- **Three tests, not four** (Aziz, with a screenshot of test 4, Datadog: "remove this and just keep 3"). Gone: the fourth card, its photo and credit, its reference, and its paragraph in the script (card 19 is 2:45, 3 clicks). Slide 23 says "Passed the three tests?".
- **The clip is on the low-price slide again** (Aziz: "the clip in slide 18 should be in slide 17"). When the slide on selling abroad was deleted, `video.slide` in `js/config.js` was not moved with it. It is tied to a slide number: whenever slides shift, check `video.slide`, `ad.slide` and `howto.slide`. The clip is on slide 18 now.
- **The group task asks the question word for word**: "How would you approach a prospective client from a B2B perspective?" (he changed "B2B sales perspective").
- **The closing slide lists only cases that exist** (Aziz, with a screenshot showing "case 3: no answers": "now we only have two cases and a game"). `js/stats.js` caps the rounds at the number of cases in `data/cards.json`, so a game started before the change no longer shows a third line.
- **Time plan: 56:35, margin 3:25.** 10 percent fast 50:56; 10 percent slow 62:15. Speaking: Aziz 10:25, Karina 15:35, Marc 10:15, Taylor 18:20. The paragraph of trim history left the script; it is in these notes.
- **All 27 slides looked at for flow and alignment** (Aziz: "check all the slides flow and alignment"): every slide photographed at 1600 by 900 and checked for overlap; the "next" line of each slide matches the slide that follows; leads run Taylor 1 to 4, Aziz 5 to 9, Karina 10 to 15, Marc 16 to 19, Taylor 20 to 23, Aziz 24 to 25. Fixed on the way: straight quote marks on slide 24.
- **Slide 20 shows the case game's QR code again (9 December), published as `2026-12-08zj` on Aziz's word.** Aziz: "can
  we have the QR code again because they open the other one now they need to go back" (slide 20). After the
  sellers-and-buyers game on slide 15 the phones are on that game's page. Before case 2 opens, slide 20 now shows the
  same code as the first one (same address, same game code: `V.caseReady` in `js/views.js`, which was called but no
  longer existed, so the slide stayed on "Connecting…"). One press of next opens case 2 as before. A phone that scans
  in the same browser comes back to its own table. The script card for slide 20 says so.
- **The sellers-and-buyers game with 2 buyers and 6 sellers, and slide 6's line 4 (9 December), published as `2026-12-08zi` on Aziz's word.** Aziz:
  "lets change the game to be 6 sellers and 2 buyrs within the same concept and make the seller do thing and buyer has
  something to lose and each seller has an advantage". He approved the design ("Yes, build it"). Changed: `market/js`
  (market, play, views, screen, host, config), `market/data/cards.json`, `market/css/market.css`, both market tests,
  slide 14, the script cards for slides 14 and 15, and "How it plays" above. The results board was made tighter because
  the first version overflowed inside slide 15. Slide 6: Aziz found lines 3 and 4 repetitive ("why" twice), so line 4 is
  now "Then see what the company really did."
- **Slide 25, the 84% row re-checked at source (9 December), published as `2026-12-08zh` on Aziz's word.** The quote now
  reads "of B2B sales start with a referral", the words of the Harvard Business Review headline of 8 November 2016
  (Minsky and Quesenberry; the headline was changed on 10 November to "How B2B Sales Can Benefit from Social Selling").
  The article names no study: its link for the figure goes to influitive.com/use-cases, a software vendor's page. The
  script card has this as a ready answer. The Influitive page itself was not opened.
- **Slide 19 simplified (9 December), published as `2026-12-08zg` on Aziz's word.** The opening question lost its first
  sentence and now reads "Do you still go after large companies?". In the three columns the company names (Atlassian,
  Better Place, CrowdStrike) stand where the test questions were; the questions are spoken from the script, and the
  name is no longer repeated under the photo. `js/facts.js` still holds each test's question (`test`).
- **Our own interview, a new slide 24 (9 December), in Aziz's closing part, published as `2026-12-08zf` on his word.** Aziz interviewed Nheed Sultan Alnahdi, Director,
  corporate fleet, Mize, Jeddah, who agreed to be named. His answers were in Arabic; the English on the slide is ours. The
  slide opens with his sentence on price, then three things he puts before it (stock that is always there, one
  supplier across the customer's area, promises you keep: Aziz chose this over his third point, the range of brands), then
  price, then his advice to a start-up. He raised price only when
  asked. The deck is now **28 slides**: interview 24, what surprised us 25, the answer 26, references 27 and 28. Slides 1 to
  23 keep their numbers. Plan 57:20, margin 2:40 (Aziz speaks 11:10). Styles under `.d-iv` in `css/look.css`.
  His photo (`art/interview.png`, sent by Aziz; background removed on this Mac with Apple's Vision framework) sits beside the four points on a green panel.
- **Roadmap (slide 9) reworded, published as `2026-12-08zd` on Aziz's word.** He found it ambiguous: four titles said
  "it" without saying what. Now: "Why do large buyers say no?", "Should your start-up go after large companies?",
  "When does a yes go wrong?", "What changes by 2028?", each with one concrete line, and the three class activities
  labelled "You play", "You decide", "You answer". Same design. The bar at the top of the slides keeps the brief's wording.
  `2026-12-08ze`: part 2's line names the deck's main idea again: "The buyer's risk, and four ways to lower it."
- **Two wording corrections after a fact re-check (published as `2026-12-08zc` on Aziz's word; nothing else changed,
  because the team had agreed the deck).** Slide 7: the source says 1,500 letters (not "about"), and does not call Siemens
  the first yes; the takeaway now says "At Siemens it began with one department". Slide 19: Atlassian's Form F-1 says
  no *direct* sales force, and that 79 of the Fortune 100 were customers. The script follows both.
- **Fixes after an independent check of the game, before publishing.** (1) Slide 15 can never trap the clicker: when a
  step fails (no connection) the slide says so and the next press leaves it; a game this slide cannot run is skipped.
  (2) A phone's unsaved draft no longer replaces a decision its group already saved in the last seconds.
  (3) If a group has nobody yet, the first press asks before starting without it. (4) A hidden host tab hands the
  automatic steps to the visible slide. (5) A Start that half failed can be pressed again. (6) The game's host page
  refuses to reset the case game when given its code. (7) The host page offers 4, 6 or 8 groups (not 2).

## Changes of 5 December 2026

- **The game is now three real cases, not a contest.** Celonis and Siemens (slide 4), Harvey and Allen & Overy (slide 13), GT Advanced and Apple (slide 23). No buyers, no votes, no points, no winner. No database change.
- **"Your answers" boxes** (first called "In this room") show what the tables wrote: every reason from case 1 (slide 10), the answers that reached for each way in (slides 15 to 19), and one line per case at the end (slide 30). A box shrinks by itself when a room writes a lot.
- **35 slides.** Removed: the result dashboard, "Which pitch did you not believe?", "Who won the room" and "Your call". "Three that got in" is slide 20. The script plan is still 54:00.
- **A context slide (slide 2):** what the topic is, why it matters, what the room leaves with, and how the hour works. Its 45 seconds came from the title, set-up and roadmap slides, so the opening is no longer than before.
- **One connected story.** The top bar of every slide is a strip: Start, the six questions, Close, with the current part written out and the finished parts filled in. The orange line above a headline picks up where the slide before stopped, and "Next" at the bottom right names what the following slide answers (`data-next` on the slide in `deck.html`; leave it out and nothing shows).
- **Questions, then references.** The "Questions?" slide is slide 31; the references (32 to 35) are the last thing in the deck.
- **Less text on the three densest slides** (four tests, two failures, the playbook): shorter lines, larger type. The detail that left the slides is in the speaking script.
- **"Tell us why you chose it"** replaces "No points. No winner." on the slides, the projector and the phones.
- **The link without a game.** Opened with no game, each case slide shows the case and its choices, then what the company did on the next click.
- **Saving a room's answers into the site.** `node tools/freeze.js CODE` writes a finished game to `data/room.json` (players' names removed). Commit and push it and the slides show that room's answers to anyone, with no game code and no database. `node tools/freeze.js --clear` empties it.
