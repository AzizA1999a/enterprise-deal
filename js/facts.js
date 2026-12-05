/* The research shown on the slides. Edit the text here; the slides pick it up.
   (js/facts-render.js turns this into slide content.)
   Every figure must come from the source named beside it. Do not add a number without one.

   Each fact:  n = the big figure (optional)   t = one plain sentence   src = short source note
   "sources" is the APA reference list at the end; put *asterisks* around titles that should be italic. */
window.B2B_FACTS = {

  // ================= 1. What is it, and why now? =================
  defNote: "Researchers call it using start-ups as suppliers, or venture clienting: the large firm gets new technology by buying it, not by investing in the start-up. (Kurpjuweit and Wagner, 2020; Weiblen and Chesbrough, 2015; Baumg\u00e4rtner et al., 2025)",
  size: [
    { n: "~40%", t: "of the world's 500 largest companies buy from start-ups as a \"venture client\".",
      src: "Dushnitsky, Garcia, Netessine and Yakubovich, Mack Institute (Wharton), 2025. Read from annual reports and websites as of January 2024, coded with AI and spot-checked; not confirmed with the companies." },
    { n: "$77.3 bn", t: "is the enterprise AI application market in 2026, up from $19 bn a year earlier.",
      src: "Menlo Ventures, The State of Enterprise AI, Nov 2026. An investor's own estimate, at annualized run rate." }
  ],
  whynow: [
    { chart: { unit: "%", max: 100, bars: [{ label: "2024", value: 36, base: true }, { label: "2025", value: 63, base: true }, { label: "2026", value: 77 }] },
      t: "Share of enterprise AI application spending that goes to AI-native companies.",
      src: "Menlo Ventures, Dec 2025 and Nov 2026. Investor source. 2026 includes OpenAI and Anthropic; without them, start-ups take 61%." },
    { chart: { unit: "%", max: 100, bars: [{ label: "2025", value: 61, base: true }, { label: "2026", value: 67 }] },
      t: "B2B buyers who prefer to buy without a sales rep.",
      src: "Gartner sales surveys, June 2025 and March 2026." }
  ],
  examples: [
    { name: "Harvey and Allen & Overy", year: "2023", how: "A beta from November 2022: about 3,500 lawyers asked about 40,000 questions before the firm announced the partnership.",
      way: "Got in with: a small first step", src: "Allen & Overy press release, 15 Feb 2023. The buyer's own account." },
    { name: "Celonis and Siemens", year: "2011", how: "About 1,500 handwritten letters to large companies. Siemens' audit department tried the software the year Celonis launched.",
      way: "Got in with: a personal approach, then one department", src: "Celonis; Munich Startup (Ring), 2025. Company-told story." },
    { name: "Snowflake and Capital One", year: "2020 filing", how: "One early enterprise customer was about 17% of revenue in fiscal 2019. Existing customers then spent 158% of the year before.",
      way: "Got in, then: land and expand", src: "Snowflake Inc., Form S-1, 2020." }
  ],

  // The marketing terms on the bridge slide after the game.
  termsSrc: "Buying center: Webster and Wind, 1972. Perceived risk: Bauer, 1960. Targeting and positioning: Kotler, Keller and Chernev, Marketing Management, 16th ed., 2022. Social proof: Cialdini, Influence, 2021.",

  // ================= 2. How and why does it work? =================
  chain: [
    { t: "A new, unknown supplier", s: "The liability of newness", src: "Stinchcombe, 1965", game: "Your buyer 1" },
    { t: "The buyer feels personal risk", s: "Personal value counts twice as much as business value", src: "CEB, 2013", game: "Your buyer 2" },
    { t: "A committee has to agree", s: "5 to 16 people, any of whom can say no", src: "Gartner, 2025", game: "All 3 buyers" },
    { t: "Doing nothing feels safest", s: "Status quo bias", src: "Samuelson and Zeckhauser, 1988", game: "Your buyer 3" },
    { t: "The deal stalls", s: "40-60% of deals are lost to no decision", src: "Dixon and McKenna, 2022" }
  ],
  risk: [
    { n: "43%", t: "of B2B buyers admit they buy defensively more than 70% of the time: the safest choice, not the best one.",
      src: "Forrester (Bruce and Stone), Jan 2024, from its Business Trust Survey 2023. Sample size not published." },
    { t: "Why: a loss weighs more than an equal gain. If the purchase fails, the loss is the buyer's own.",
      src: "Kahneman and Tversky, Econometrica, 1979 (prospect theory). The second sentence is our reading." }
  ],
  incumbent: [
    { n: "40-60%", t: "of deals are lost to nobody. The customer says they want to buy, then does nothing.",
      src: "Dixon and McKenna, Harvard Business Review, June 2022. From 2.5 million recorded sales conversations; the authors sell related training." },
    { t: "People disproportionately stick with the option they already have.",
      src: "Samuelson and Zeckhauser, Journal of Risk and Uncertainty, 1988. Experiments, and real health-plan and retirement choices." },
    { t: "Buyers of new technology face high uncertainty, and switching costs that tie them to the vendor they already use.",
      src: "Heide and Weiss, Journal of Marketing, 1995. Survey of buyers of computer workstations." }
  ],
  committee: [
    { n: "5 to 16", t: "people sit in a B2B buying group, across as many as four functions.",
      src: "Gartner press release, 7 May 2025." },
    { n: "13", t: "people inside the company, and nine outside it, influence a typical buying decision.",
      src: "Forrester (Winters), The State of Business Buying 2026, Jan 2026. Survey of nearly 18,000 business buyers." },
    { t: "Marketing has called this the buying center since 1972: buying is a group decision.",
      src: "Webster and Wind, Journal of Marketing, 1972." }
  ],
  trust: [
    { n: "~90%", t: "of B2B buyers end up buying from a vendor that was already on their list on day one.",
      src: "Dave et al., Bain and Company, June 2026. Survey of 750 buyers. Measures familiarity, not introductions." },
    { t: "Why it works: outsiders who cannot judge a young firm judge the company it keeps. Start-ups with prominent partners went public faster and at higher valuations.",
      src: "Stuart, Hoang and Hybels, Administrative Science Quarterly, 1999. Biotechnology firms. Measures investors, not customers." },
    { t: "We found no rigorous public study that compares warm introductions with cold outreach in B2B. The popular \"84% start with a referral\" traces back to a vendor's marketing page. One room's votes cannot settle it either.",
      src: "Our own source check." }
  ],
  proof: [
    { n: "80%", t: "of organizations require a security or privacy assessment before they buy software.",
      src: "G2, 2024 Buyer Behavior Report. Over 1,900 software buyers. G2 sells related products." },
    { t: "Why buyers insist: Walgreens put Theranos blood tests in 40 of its stores. It later sued for $140 million, and paid $44 million to patients.",
      src: "Fortune (Kokalitcheva), Nov 2016; Axios (Rubin), Sept 2023." },
    { t: "Why it works: the buyer cannot see quality, so the seller sends a signal that is costly to fake. A reference customer is one way a supplier earns legitimacy.",
      src: "Spence, 1973; Kirmani and Rao, Journal of Marketing, 2000; Wiik et al., Industrial Marketing Management, 2025." }
  ],
  pilot: [
    { t: "Why it works: an innovation that can be tried on a limited basis feels less risky. And people who say yes to a small request are more likely to say yes to a larger one.",
      src: "Rogers, Diffusion of Innovations, 2003 (trialability); Freedman and Fraser, 1966 (experiments with individuals)." },
    { n: "50%+", t: "of generative-AI projects were abandoned after the proof of concept, Gartner finds.",
      src: "Gartner (Chandrasekaran), Jan 2026. All generative-AI projects, not only those with start-ups." },
    { t: "Palantir told investors it wins large accounts with short pilots \"at no or low cost\" to the customer, and runs them at a loss.",
      src: "Palantir Technologies, Form S-1, 2020." }
  ],
  partner: [
    { chart: { unit: "%", max: 100, groups: [
        { label: "Start-ups that were satisfied", bars: [{ label: "One unit", value: 84 }, { label: "Company-wide", value: 57, base: true }] },
        { label: "Start-ups that hit their financial goals", bars: [{ label: "One unit", value: 56 }, { label: "Company-wide", value: 29, base: true }] }] },
      t: "Start-ups did better when they partnered with one business unit than with a company-wide program.",
      src: "D\u00f6rner et al., McKinsey, Can't buy love, 2020. Start-ups in Germany, Austria and Switzerland." },
    { n: "95%", t: "of Microsoft's commercial revenue flows through its partner ecosystem.",
      src: "Schuster, Official Microsoft Blog, Feb 2019. The company's own claim." }
  ],
  // Our own view, said as opinions: "What surprised us was..." Each one repeats a sourced finding from the slides before it.
  surprised: [
    { n: "40-60%", t: "of deals are lost to no decision at all. We expected rival start-ups to be the threat. The real rival is \"do nothing\".",
      src: "Dixon and McKenna, Harvard Business Review, 2022." },
    { n: "27th of 36", t: "is where cost ranks as a driver of B2B loyalty. We expected price to be the way in. It is the ticket, not the win.",
      src: "Almquist, Cleghorn and Sherer, Harvard Business Review, 2018." },
    { n: "84%", t: "\"of deals start with a referral\" is quoted everywhere. We traced it to a vendor's marketing page. Check the source before you build a plan on it.",
      src: "Our own check: we found no rigorous public study behind it." }
  ],
  price: [
    { n: "27th of 36", t: "is where cost reduction ranked as a driver of customer loyalty, although buyers said it mattered most.",
      src: "Almquist, Cleghorn and Sherer, Harvard Business Review, 2018. Measures loyalty, not the first purchase." },
    { n: "14%", t: "of buyers see enough difference between suppliers to pay more. When you look the same, price decides.",
      src: "CEB, From Promotion to Emotion, 2013 (2009 survey of 9,000 buyers). Dated." },
    { t: "Price still matters: buyers rank pricing information as the most helpful thing on review sites.",
      src: "G2, 2024 Buyer Behavior Report." }
  ],

  // ================= 3. Who is it best for? =================
  fit: [
    { crit: "Deal size and margin", test: "Is one deal worth months of selling?",
      yes: "A contract is large and recurring enough to pay for a long, staffed sale.",
      no: "The price is low enough that customers should simply buy it online.",
      src: "Janz, 2014; Leslie and Holloway, 2006" },
    { crit: "Product type", test: "How big a leap is it for the buyer?",
      yes: "It solves a contained problem that one department owns.",
      no: "It replaces a core system the whole company runs on, from day one.",
      src: "Robinson, Faris and Wind, 1967; Anderson, Chu and Weitz, 1987" },
    { crit: "Proof", test: "Can you prove it works?",
      yes: "You have a reference customer, a certification, or a result the buyer can measure.",
      no: "Proof only arrives after years of use.",
      src: "Spence, 1973; G2, 2024" },
    { crit: "Purchase frequency and relationship", test: "Does it grow after the first sale?",
      yes: "Users and usage can spread from one unit to the next.",
      no: "It is a one-off purchase with nothing to expand into.",
      src: "Jain, ChartMogul, 2023" }
  ],
  // Named cases for the four tests. fit: "good" or "poor"; tag is the small label on the card.
  fitcases: [
    { name: "Slack and IBM", fit: "good", tag: "Good fit · 2014 to 2020",
      how: "IBM's use began in 2014 with one team of 68 engineers. By 2020 about 300,000 people there used it, and IBM was Slack's largest customer.",
      test: "Tests 2 and 4: a small leap for one team, then it spread",
      src: "CNBC (Feiner), Feb 2020, citing a Slack spokesperson; Slack, Form 8-K, Feb 2020." },
    { name: "Datadog", fit: "good", tag: "Good fit · 2019 filing",
      how: "594 customers each paid $100,000 or more a year and brought in about 72% of recurring revenue. Existing customers spent 146% of the year before.",
      test: "Tests 1 and 4: deals big enough to fund the sale, and they grow",
      src: "Datadog, Form S-1, 2019. The company's own measures." },
    { name: "CrowdStrike", fit: "good", tag: "Good fit · 2019 filing",
      how: "It won US government security authorization (FedRAMP) in September 2018. By January 2019, 44 of the Fortune 100 were customers.",
      test: "Test 3: proof a buyer can check",
      src: "CrowdStrike, Form S-1, 2019. Founded in 2011, so no longer young by then." },
    { name: "Atlassian", fit: "poor", tag: "Failed test 1 · 2015 filing",
      how: "Its entry price was \"orders-of-magnitude less\" than enterprise software, so it hired no sales force and sold online. 79 of the Fortune 100 became customers anyway.",
      test: "Test 1 failed: too cheap for a sales team, so it sold online instead",
      src: "Atlassian, Form F-1, 2015." }
  ],

  // ================= 4. Where does it fall short? =================
  limits: [
    { n: "45% / 55%", t: "of corporates and of start-ups say they are dissatisfied with their partnerships.",
      src: "Boston Consulting Group, After the Honeymoon Ends, 2019. Germany, Austria and Switzerland." },
    { n: "$10k-80k", t: "is the usual all-in cost of a first SOC 2 security audit, often before the first enterprise sale.",
      src: "Vanta, n.d. Vendor source." },
    { t: "Relying on one large customer hurts profitability early in the relationship. It pays off only as the relationship matures.",
      src: "Irvine, Park and Y\u0131ld\u0131zhan, The Accounting Review, 2016. Public-company data." },
    { t: "Stay away for now if your price is near $10k a year, you cannot fund a long sale, or one buyer would be most of your revenue.",
      src: "Our reading of Janz (2014), Leslie and Holloway (2006) and Irvine et al. (2016)." }
  ],
  failures: [
    { title: "Powa, a start-up, 2015\u201316",
      points: [
        { t: "It claimed 1,200 businesses had signed up. Its founder said it was valued at $2.7 billion.", s: "The brands it named included L'Or\u00e9al and Carrefour." },
        { t: "None of them had signed a contract. They were letters of intent that committed nobody.", s: "Sales staff got a \u00a32,000 bonus for each letter, an insider told the BBC." },
        { t: "February 2016: its biggest investor called in its loans. Powa went into administration.", s: "74 head-office staff lost their jobs." }
      ],
      lesson: "A letter of intent from a giant is interest, not revenue.",
      src: "Cellan-Jones, BBC News, March 2016, from unnamed insiders; Warmoll, Accountancy Age, March 2016. The lesson is our reading." },
    { title: "GT Advanced and Apple, 2013\u201314",
      points: [
        { t: "October 2013: it signs to supply sapphire to Apple, exclusively.", s: "Apple lends up to $578 million for the plant, and commits to no minimum purchase." },
        { t: "Apple decides not to use the sapphire for the iPhone 6 screen.", s: "GT Advanced has one customer, and that customer is not buying." },
        { t: "6 October 2014: bankruptcy, less than a year after signing.", s: "It said the deal put all the risk on the supplier. Apple disputed that." }
      ],
      lesson: "Exclusivity without a commitment to buy leaves all the risk with the small firm.",
      src: "GT Advanced Technologies, Form 10-Q, 2014; Heller, CFO, Nov 2014. A listed supplier, not a start-up." }
  ],

  // ================= 6. Where is it heading? =================
  future: [
    { n: "90%", t: "of B2B buying will be \"AI-agent intermediated\" by 2028, Gartner predicts: more than $15 trillion of spending.",
      src: "Gartner, Strategic Predictions for 2026, Nov 2025." },
    { n: "75%", t: "of B2B buyers will prefer sales experiences that put human interaction ahead of AI by 2030, Gartner also predicts.",
      src: "Gartner press release, 25 Aug 2025." },
    { n: "2 in 3", t: "providers will lose deals because buyers cannot verify their claims, Forrester predicts for 2027.",
      src: "Forrester, 2027 B2B predictions, Oct 2026." }
  ],
  playbook: [
    { t: "Pick one kind of buyer and one problem they already feel.", watch: "chasing every famous logo at once.",
      src: "Moore, 1991; D\u00f6rner et al., McKinsey, 2020: one unit, one topic." },
    { t: "Find a warm path in: investors, advisers, former colleagues, their current suppliers.", watch: "a cold pitch to a committee that has never heard of you.",
      src: "Dave et al., Bain, 2026: about 90% buy from a vendor already on their list." },
    { t: "Get your proof ready before the first meeting.", watch: "the security review arriving before you are ready for it.",
      src: "G2, 2024: 80% require a security assessment; Spence, 1973." },
    { t: "Offer a small first step in one business unit, with the next step agreed in writing.", watch: "a free pilot with no path to a contract.",
      src: "D\u00f6rner et al., McKinsey, 2020; Powa, 2016: letters of intent are not contracts." },
    { t: "Expand from that unit, and keep selling to others.", watch: "one giant customer becoming most of your revenue.",
      src: "Irvine, Park and Y\u0131ld\u0131zhan, 2016; GT Advanced, 2014." }
  ],

  // ================= References (APA 7) =================
  sources: [
    "Allen & Overy. (2023, February 15). *A&O announces exclusive launch partnership with Harvey* [Press release]. https://www.aoshearman.com/en/news/ao-announces-exclusive-launch-partnership-with-harvey",
    "Almquist, E., Cleghorn, J., & Sherer, L. (2018, March-April). The B2B elements of value. *Harvard Business Review, 96*(2), 72-81. https://www.bain.com/insights/the-b2b-elements-of-value-hbr/",
    "Anderson, E., Chu, W., & Weitz, B. (1987). Industrial purchasing: An empirical exploration of the buyclass framework. *Journal of Marketing, 51*(3), 71-86. https://doi.org/10.1177/002224298705100305",
    "Atlassian Corporation Plc. (2015, November 9). *Form F-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1650372/000104746915008450/a2226437zf-1.htm",
    "Bauer, R. A. (1960). Consumer behavior as risk taking. In R. S. Hancock (Ed.), *Dynamic marketing for a changing world: Proceedings of the 43rd National Conference of the American Marketing Association* (pp. 389-398). American Marketing Association.",
    "Baumg\u00e4rtner, L. D., Stoffregen, R., Soluk, J., Kammerlander, N., & Gimmy, G. (2025). Harnessing the innovative potential of start-ups for corporate entrepreneurship in incumbent firms: A study of asymmetric buyer-supplier relationships. *R&D Management, 55*(3), 772-794. https://doi.org/10.1111/radm.12726",
    "Boston Consulting Group. (2019, June 13). *After the honeymoon ends: Making corporate-startup relationships work*. https://www.bcg.com/publications/2019/corporate-startup-relationships-work-after-honeymoon-ends",
    "Bruce, I., & Stone, Z. (2024, January 24). *Are B2B buyers cowards? The importance of trust*. Forrester. https://www.forrester.com/blogs/are-b2b-buyers-cowards/",
    "CEB Marketing Leadership Council. (2013). *From promotion to emotion: Connecting B2B customers to brands*. The Corporate Executive Board Company.",
    "Cellan-Jones, R. (2016, March 21). Powa: The start-up that fell to earth. *BBC News*. https://www.bbc.co.uk/news/technology-35860814",
    "Celonis. (n.d.). *Siemens + Celonis*. https://www.celonis.com/solutions/stories/siemens-digital-transformation-process-mining",
    "Chandrasekaran, A. (2026, January 26). *Why half of GenAI projects fail: Avoid these 5 common mistakes*. Gartner. https://www.gartner.com/en/articles/genai-project-failure",
    "Cialdini, R. B. (2021). *Influence, new and expanded: The psychology of persuasion*. Harper Business.",
    "CrowdStrike Holdings, Inc. (2019, May 14). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1535527/000104746919003095/a2238800zs-1.htm",
    "Datadog, Inc. (2019, August 23). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1561550/000119312519227783/d745413ds1.htm",
    "Dave, R., Prauer, Z., Carikcioglu, I., Whitley, M., Nazander, E., & Cleghorn, J. (2026, June 19). *Raising the odds on a deal: How likelihood to buy rewires B2B growth*. Bain & Company. https://www.bain.com/insights/raising-the-odds-on-a-deal-how-likelihood-to-buy-rewires-b2b-growth/",
    "Dixon, M., & McKenna, T. (2022, June 24). Stop losing sales to customer indecision. *Harvard Business Review*. https://hbr.org/2022/06/stop-losing-sales-to-customer-indecision",
    "D\u00f6rner, K., Fl\u00f6totto, M., Henz, T., & Str\u00e5lin, T. (2020, September 30). *Can't buy love: Corporate-start-up partnerships in the DACH region*. McKinsey & Company. https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/cant-buy-love-corporate-start-up-partnerships-in-the-dach-region",
    "Dushnitsky, G., Garcia, C., Netessine, S., & Yakubovich, V. (2025). *When Goliath needs David: How corporations and startups are redefining corporate venturing*. Mack Institute for Innovation Management, The Wharton School. https://mackinstitute.wharton.upenn.edu/wp-content/uploads/2025/06/Mack-Institute-Corporate-Venturing-Report.pdf",
    "Feiner, L. (2020, February 10). Slack downplays report that sent stock soaring 15%, shares fall after hours. *CNBC*. https://www.cnbc.com/2020/02/10/slack-downplays-report-that-sent-stock-soaring-15percent-shares-fall-after-hours.html",
    "Forrester. (2026, October 21). *Forrester's 2027 B2B go-to-market predictions* [Press release]. https://www.forrester.com/press-newsroom/forresters-2027-b2b-go-to-market-predictions-ai-agents-will-influence-75-of-b2b-purchase-decisions/",
    "Freedman, J. L., & Fraser, S. C. (1966). Compliance without pressure: The foot-in-the-door technique. *Journal of Personality and Social Psychology, 4*(2), 195-202. https://doi.org/10.1037/h0023552",
    "G2. (2024). *2024 buyer behavior report: Proving value in the age of AI*. https://research.g2.com/2024-buyer-behavior-report",
    "Gartner. (2025a, May 7). *Gartner sales survey finds 74% of B2B buyer teams demonstrate \"unhealthy conflict\" during the decision process* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-05-07-gartner-sales-survey-finds-74-percent-of-b2b-buyer-teams-demonstrate-unhealthy-conflict-during-the-decision-process",
    "Gartner. (2025b, June 25). *Gartner sales survey finds 61% of B2B buyers prefer a rep-free buying experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-sales-survey-finds-61-percent-of-b2b-buyers-prefer-a-rep-free-buying-experience",
    "Gartner. (2025c, August 25). *Gartner says by 2030 that 75% of B2B buyers will prefer sales experiences that prioritize human interaction over AI* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-08-25-gartner-says-by-2030-that-75-percent-of-b2b-buyers-will-prefer-sales-experiences-that-prioritize-human-interaction-over-ai",
    "Gartner. (2025d, November 14). *Strategic predictions for 2026: How AI's underestimated influence is reshaping business*. https://www.gartner.com/en/articles/strategic-predictions-for-2026",
    "Gartner. (2026, March 9). *Gartner sales survey finds 67% of B2B buyers prefer a rep-free experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2026-03-09-gartner-sales-survey-finds-67-percent-of-b2b-buyers-prefer-a-rep-free-experience",
    "GT Advanced Technologies Inc. (2014). *Form 10-Q for the quarterly period ended June 28, 2014*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/0001394954/000144530514003496/gtatq2cy2014-10q.htm",
    "Heide, J. B., & Weiss, A. M. (1995). Vendor consideration and switching behavior for buyers in high-technology markets. *Journal of Marketing, 59*(3), 30-43. https://doi.org/10.1177/002224299505900303",
    "Heller, M. (2014, November 12). Glass supplier accuses Apple of \"bait and switch\". *CFO*. https://www.cfo.com/news/glass-supplier-accuses-apple-of-bait-and-switch/664792/",
    "Irvine, P. J., Park, S. S., & Y\u0131ld\u0131zhan, \u00c7. (2016). Customer-base concentration, profitability, and the relationship life cycle. *The Accounting Review, 91*(3), 883-906. https://doi.org/10.2308/accr-51246",
    "Jain, S. (2023, November 1). *SaaS retention report 2023*. ChartMogul. https://chartmogul.com/reports/saas-retention-report/",
    "Janz, C. (2014, October 27). *Five ways to build a $100 million business*. Point Nine. https://writing.pointnine.com/p/five-ways-to-build-a-100-million",
    "Kahneman, D., & Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica, 47*(2), 263-292. https://doi.org/10.2307/1914185",
    "Kirmani, A., & Rao, A. R. (2000). No pain, no gain: A critical review of the literature on signaling unobservable product quality. *Journal of Marketing, 64*(2), 66-79. https://doi.org/10.1509/jmkg.64.2.66.18000",
    "Kokalitcheva, K. (2016, November 8). Walgreens sues Theranos for $140 million for breach of contract. *Fortune*. https://fortune.com/2016/11/08/walgreens-theranos-lawsuit/",
    "Kotler, P., Keller, K. L., & Chernev, A. (2022). *Marketing management* (16th ed.). Pearson.",
    "Kurpjuweit, S., & Wagner, S. M. (2020). Startup supplier programs: A new model for managing corporate-startup partnerships. *California Management Review, 62*(3), 64-85. https://doi.org/10.1177/0008125620914995",
    "Leslie, M., & Holloway, C. A. (2006, July-August). The sales learning curve. *Harvard Business Review, 84*(7-8), 114-123. https://hbr.org/2006/07/the-sales-learning-curve",
    "Moore, G. A. (1991). *Crossing the chasm*. HarperBusiness.",
    "Palantir Technologies Inc. (2020). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1321655/000119312520230013/d904406ds1.htm",
    "Ring, K. (2025, November 6). *The Celonis story: Almost too good to be true*. Munich Startup. https://www.munich-startup.de/en/132216/the-celonis-story-almost-too-good-to-be-true/",
    "Robinson, P. J., Faris, C. W., & Wind, Y. (1967). *Industrial buying and creative marketing*. Allyn & Bacon.",
    "Rogers, E. M. (2003). *Diffusion of innovations* (5th ed.). Free Press.",
    "Rubin, A. (2023, September 11). Walgreens settles lawsuit with Theranos patients for $44 million. *Axios*. https://www.axios.com/2023/09/11/walgreens-theranos-class-action-settlement-44-million",
    "Samuelson, W., & Zeckhauser, R. (1988). Status quo bias in decision making. *Journal of Risk and Uncertainty, 1*(1), 7-59. https://doi.org/10.1007/BF00055564",
    "Schuster, G. (2019, February 5). *Inspired and powered by partners*. Official Microsoft Blog. https://blogs.microsoft.com/blog/2019/02/05/inspired-and-powered-by-partners/",
    "Slack Technologies, Inc. (2020, February 10). *Form 8-K*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1764925/000176492520000131/a8-kxitem701.htm",
    "Snowflake Inc. (2020). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1640147/000162828020013010/snowflakes-1.htm",
    "Spence, M. (1973). Job market signaling. *The Quarterly Journal of Economics, 87*(3), 355-374. https://doi.org/10.2307/1882010",
    "Stinchcombe, A. L. (1965). Social structure and organizations. In J. G. March (Ed.), *Handbook of organizations* (pp. 142-193). Rand McNally.",
    "Stuart, T. E., Hoang, H., & Hybels, R. C. (1999). Interorganizational endorsements and the performance of entrepreneurial ventures. *Administrative Science Quarterly, 44*(2), 315-349. https://doi.org/10.2307/2666998",
    "The Office. (2020, March 31). *Chili's meeting - The Office US* [Video]. YouTube. https://www.youtube.com/watch?v=vYWwfdb2A88",
    "Tully, T., Redfern, J., Das, D., & Xiao, D. (2025, December 9). *2025: The state of generative AI in the enterprise*. Menlo Ventures. https://menlovc.com/perspective/2025-the-state-of-generative-ai-in-the-enterprise/",
    "Tully, T., Redfern, J., Das, D., & Xiao, D. (2026, November 3). *2026: The state of enterprise AI*. Menlo Ventures. https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/",
    "Vanta. (n.d.). *How much does a SOC 2 audit cost?* https://www.vanta.com/collection/soc-2/soc-2-audit-cost",
    "Warmoll, C. (2016, March 1). Deloitte announce redundancies at Powa Technologies. *Accountancy Age*. https://accountancyage.com/2016/03/01/deloitte-announce-redundancies-at-powa-technologies/",
    "Webster, F. E., Jr., & Wind, Y. (1972). A general model for understanding organizational buying behavior. *Journal of Marketing, 36*(2), 12-19. https://doi.org/10.1177/002224297203600204",
    "Weiblen, T., & Chesbrough, H. W. (2015). Engaging with startups to enhance corporate innovation. *California Management Review, 57*(2), 66-90. https://doi.org/10.1525/cmr.2015.57.2.66",
    "Wiik, J., Koporcic, N., Markovic, S., & Aarikka-Stenroos, L. (2025). B2B customer referencing in a community of practice context: Conceptualizing legitimating mechanisms in the health technology sector. *Industrial Marketing Management, 127*, 29-43. https://doi.org/10.1016/j.indmarman.2025.03.005",
    "Winters, B. (2026, January 21). *The state of business buying, 2026*. Forrester. https://www.forrester.com/blogs/state-of-business-buying-2026/",
  ]
};
