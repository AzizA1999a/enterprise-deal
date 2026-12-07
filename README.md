# The Enterprise Deal

Slides with a live classroom activity about marketing a start-up to a large company. Students join on their
phones and tap the number of the table they are sitting at; each table becomes a team, so nobody has to move
(the app can also split the class at random instead).

The activity is called "What would you do?". Three times in the talk the room gets a real company at a
turning point, with the name hidden. Each table picks one move and writes one sentence: why. The screen then
shows how the room split and every table's reason, and names two tables that chose differently so they can
explain. Only then does it show what the company really did, with its source.

Nobody votes, and there are no points and no winner. Afterwards the slides put what the tables wrote next
to the research.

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

A context slide (what we present and why), the hook (the first case) and a one-slide roadmap, then the six required sections in order: 1 what it is and why
now, 2 how and why it works, 3 who it is best for, 4 where it falls short, 5 audience engagement (the
room's results and a table-group task), 6 where it is heading and a sequenced playbook. References are
in APA format on the last slides. The wording is a draft for the team to rewrite in its own words.

## Running the presentation

1. Open `host.html`, press **Create game**, then **Open the presentation**. Move that window to the
   projector and press **F** for full screen.
2. Arrow keys (or a clicker) move through the slides. Some slides reveal one item per click.
3. On a case slide (5, 11 and 16), small controls sit at the bottom left. They are faint until you point at
   them. On slide 5: **−** and **+** set the number of tables, then **Start**. For each case: **+30 s**,
   **Time is up: show the room's split**, **Show what really happened**. On the next case's slide:
   **Open case 2** (or 3). A case never opens by itself, and each case stays on its own slide: when the game is
   on another case, the controls say which slide and offer a button that goes there.
4. Students scan the QR code on slide 5, type their name and tap their table number.
5. The orange "Your answers" boxes on later slides fill in from the answers as the talk goes on.
6. In the host panel, **Download CSV files** saves every answer, every player and the event log.
   **Reset game** clears players and results but keeps the game code.

## How the game is played

- **The split.** Two ways, chosen in the lobby (host panel, or the − and + on slide 5): students tap their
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
- **After the last case** each phone shows its table's card for the group task (`situations`).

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
| `data/cards.json` | The three cases (`cases`: the story, the question, the choices, the question for the room, what really happened and its source, and the sample answers simulated tables use), the three rules on the briefing screen, the group-task cards (`situations`) and start-up names (`sellers`, stored with each table but no longer shown: in the cases a table plays the real company). Slide 6 of the deck repeats case 1's five choices in the same order, so change both together; `test/simulate.js` fails if they differ. The wording is a draft to rewrite. The facts in `reveal` come from `js/facts.js`: do not change one without its source. |
| `data/benchmarks.json` | The "Real world" line under each dashboard metric. Empty until you fill it in. |
| `css/theme.css` | The colour palette and font. |
| `js/config.js` | Team names, the time to decide and the longest reason (`game`), the clip, Supabase connection. |
| `js/facts.js` | The research figures, cases, playbook and APA reference list shown on the slides. Never add a number without its source. |
| `deck.html` | The slides themselves. |
| `art/` | The pictures. Real ones: our own ad and a still from it (`art/ad/`), and two screenshots of the game on a phone (`art/phone-table.jpg`, `art/phone-case1.jpg`). One illustration is still used on the slides: the door (`hero.jpg`, made with Higgsfield), because the roadmap is a walk to that door. The other illustrations are no longer on any slide. |

After editing, reload the pages (and redeploy if the site is hosted). Each page loads its scripts and styles with a version stamp
(`?v=...`). When a `js/` or `css/` file changes, change that stamp in all five HTML pages and in `version.json`, so no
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
- **Script.** Card 1 is the ad and the vote (0:45). Card 3 is new (0:15): the question, said once. The 15 seconds came out of card 1, so slides 1 to 7 are still 9:45 and the plan is still 54:00 with the same handover times. No fact changed in this pass.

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
