/* The research shown on the slides. Edit the text here; the slides pick it up.
   (js/facts-render.js turns this into slide content.)
   Every figure must come from the source named beside it. Do not add a number without one.

   Each fact:  n = the big figure (optional)   t = one plain sentence   src = short source note
   "sources" is the APA reference list at the end; put *asterisks* around titles that should be italic. */
window.B2B_FACTS = {

  // ================= 1. What is it, and why now? =================
  defNote: "Researchers call it venture clienting: the large company buys from the start-up instead of investing in it. (Kurpjuweit and Wagner, 2020; Weiblen and Chesbrough, 2015; Baumg\u00e4rtner et al., 2025)",
  // One slide: how common it is, who gets the money, and how buyers now like to buy.
  phenomenon: [
    { n: "~40%", t: "of the world's 500 largest companies buy from start-ups.",
      src: "Dushnitsky et al., Mack Institute (Wharton), 2025. Read from annual reports and websites; not confirmed with the companies." },
    { chart: { unit: "%", max: 100, bars: [{ label: "2024", value: 36, base: true }, { label: "2025", value: 63, base: true }, { label: "2026", value: 77 }] },
      t: "Enterprise AI application spending that goes to AI-native companies.",
      src: "Menlo Ventures, 2025 and 2026: an investor's own estimate. 2026 includes OpenAI and Anthropic; without them: 61%." },
    { chart: { unit: "%", max: 100, bars: [{ label: "2025", value: 61, base: true }, { label: "2026", value: 67 }] },
      t: "B2B buyers who prefer to buy without a sales rep.",
      src: "Gartner sales surveys, June 2025 and March 2026." }
  ],

  // The marketing terms on the bridge slide after the first case (slide 7).
  termsSrc: "Social proof: Cialdini, 2021. Offer, channel and price: Kotler, Keller and Chernev, 2022. The four ways in are our own grouping: slides 14 and 15.",

  // ================= 2. How and why does it work? =================
  // The causal chain, told as five thoughts of a buyer (slide 11). q = the thought, in our own words; s = what research calls it.
  chain: [
    { q: "Who are these people?", s: "The liability of newness", src: "Stinchcombe, 1965", game: "You, in case 1" },
    { q: "If it fails, it is my name on it.", s: "Perceived risk. Personal value counts twice as much", src: "Bauer, 1960; CEB, 2013" },
    { q: "And I am not the only one who decides.", s: "The buying center: 5 to 16 people", src: "Gartner, 2025; Webster and Wind, 1972" },
    { q: "What we have works. Sort of.", s: "Status quo bias and switching costs", src: "Samuelson and Zeckhauser, 1988; Heide and Weiss, 1995" },
    { q: "Let\u2019s talk next quarter.", s: "40-60% of deals end in no decision", src: "Dixon and McKenna, 2022" }
  ],
  risk: [
    { n: "43%", t: "of B2B buyers mostly buy defensively: the safest choice, not the best.",
      src: "Forrester (Bruce and Stone), 2024. \"Mostly\": more than 70% of the time. Sample size not published." },
    { t: "Why: a loss weighs more than an equal gain. And the loss is the buyer's own.",
      src: "Kahneman and Tversky, 1979 (prospect theory). The second sentence is our reading." }
  ],
  trust: [
    { k: "In the real world", n: "~90%", t: "of B2B buyers buy from a vendor already on their list on day one.",
      src: "Dave et al., Bain, 2026: \"research continues to show\"; it names no study. Measures familiarity, not introductions." },
    { k: "Why it works", t: "Outsiders who cannot judge a young firm judge the company it keeps.",
      src: "Stuart, Hoang and Hybels, 1999. Biotech firms; investors, not customers." }
  ],
  proof: [
    { k: "In the real world", n: "80%", t: "of organizations require a security assessment before they buy software.",
      src: "G2, 2024. Over 1,900 software buyers; security or privacy assessment. G2 sells related products." },
    { k: "Why it works", t: "The buyer cannot see quality. So you send a signal that is costly to fake.",
      src: "Spence, 1973; Kirmani and Rao, 2000; Wiik et al., 2025." }
  ],
  pilot: [
    { k: "Why it works", t: "A small trial feels less risky. And a small yes makes a bigger yes more likely.",
      src: "Rogers, 2003 (trialability); Freedman and Fraser, 1966 (experiments with individuals)." },
    { k: "In the real world \u00b7 the catch", n: "50%+", t: "of generative-AI projects were abandoned after the proof of concept.",
      src: "Gartner (Chandrasekaran), Jan 2026. All generative-AI projects, not only start-ups'." }
  ],
  partner: [
    { k: "In the real world", n: "2 in 3", t: "IT dollars are forecast to go through partners in 2026. Celonis too: SAP agreed to resell it in 2015.",
      src: "Omdia forecast (Ashare, Channel Dive, Jan 2026): global IT spend, not only start-ups. Celonis: E-3 Magazin, 2015; a co-founder called working with SAP \"decisive\" for winning more customers (E-3 Magazin, 2017; our translation)." },
    { k: "Why it works", t: "The partner is already an approved supplier. You arrive inside that trust.",
      src: "Our reasoning. Microsoft: 95% of commercial revenue through partners (Schuster, 2019; its own claim)." }
  ],
  // Our own view, said as opinions: "What surprised us was..." Each one repeats a sourced finding from the slides before it.
  surprised: [
    { n: "40-60%", t: "of deals end in no decision. We had expected the rival to be another start-up.",
      src: "Dixon and McKenna, Harvard Business Review, 2022." },
    { n: "84%", t: "\"of deals start with a referral.\" We traced it to a vendor's marketing page.",
      src: "Our own check: we found no rigorous public study behind it." }
  ],
  price: [
    { n: "27th of 36", t: "is where cost reduction ranked for loyalty. Buyers had said it mattered most.",
      src: "Almquist, Cleghorn and Sherer, Harvard Business Review, 2018. IT infrastructure buyers; loyalty by Net Promoter Score, not the first purchase." },
    { n: "14%", t: "of buyers see enough difference between suppliers to pay more.",
      src: "CEB, 2013 (2009 survey of 9,000 buyers). Dated." }
  ],

  // ================= 3. Who is it best for? =================
  fit: [
    { crit: "Deal size and margin", test: "Is one deal worth months of selling?",
      yes: "A large, recurring contract.",
      no: "Cheap enough to buy online.",
      src: "Janz, 2014; Leslie and Holloway, 2006",
      co: { img: "art/photos/atlassian-sydney.jpg", alt: "Atlassian Central, Sydney, December 2024", pos: "50% 30%", name: "Atlassian", fit: "poor", tag: "Sold another way", t: "No sales force: it sold online. 79 of the Fortune 100 bought anyway.", src: "Atlassian, Form F-1, 2015" } },
    { crit: "Product type", test: "How big a leap is it for the buyer?",
      yes: "One department owns the problem.",
      no: "It replaces a core system.",
      src: "Robinson, Faris and Wind, 1967; Anderson, Chu and Weitz, 1987",
      co: { img: "art/photos/better-place-cars.jpg", alt: "Better Place electric cars in Israel, 2012", pos: "70% 60%", name: "Better Place", fit: "lost", tag: "Failed it", t: "Cars had to fit its battery swap. Only Renault made them. Liquidation announced, 2013.", src: "LaMonica, MIT Technology Review, 2013; spoken: Slack at IBM, CNBC (Feiner), Feb 2020" } },
    { crit: "Proof", test: "Can you prove it works?",
      yes: "Proof the buyer can check.",
      no: "Proof takes years.",
      src: "Spence, 1973; G2, 2024",
      co: { img: "art/photos/crowdstrike-sunnyvale.jpg", alt: "CrowdStrike's former head office in Sunnyvale", name: "CrowdStrike", fit: "good", tag: "Passed it", t: "US government authorization, 2018. 44 of the Fortune 100 by January 2019.", src: "CrowdStrike, Form S-1, 2019" } },
    { crit: "Purchase frequency and relationship", test: "Does it grow after the first sale?",
      yes: "Use spreads unit to unit.",
      no: "A one-off purchase.",
      src: "Jain, ChartMogul, 2023",
      co: { img: "art/photos/datadog-stand.jpg", alt: "Datadog's stand at a trade show, 2018", pos: "80% 40%", name: "Datadog", fit: "good", tag: "Passed it", t: "Existing customers spent 146% of the year before.", src: "Datadog, Form S-1, 2019" } }
  ],
  // ================= 4. Where does it fall short? =================
  limits: [
    { n: "45% / 55%", t: "of corporates and of start-ups are dissatisfied with their partnerships.",
      src: "Boston Consulting Group, 2019. Germany, Austria and Switzerland." },
    { n: "10.8%", t: "of Fastly's revenue was one customer. In one quarter it pulled most of its traffic.",
      src: "Fastly, shareholder letter, Oct 2020 (first nine months of 2020). Already listed, not a start-up; it missed its forecast that quarter. Research: Irvine, Park and Y\u0131ld\u0131zhan, 2016: one large customer hurts profit early." },
    { n: "2025", t: "Celonis sued SAP, the partner that agreed to resell it in 2015.",
      src: "O'Donnell, TechTarget, March 2025: a dispute over access to data. E-3 Magazin, 2015." }
  ],
  // Case 3 is GT Advanced and Apple (data/cards.json). This is the second failure, shown after it: a real start-up whose large company said yes.
  failures: [
    { title: "Quixey, a start-up, and Alibaba",
      img: "art/photos/alibaba-hangzhou.jpg", cap: "Alibaba head office, Hangzhou", by: "Thomas Lombard, CC BY-SA 3.0", pos: "50% 55%",
      points: [
        { t: "Alibaba led its funding. Then a $100 million contract.", s: "Investor and customer in one." },
        { t: "2016: Quixey believed it was owed about $37 million.", s: "Alibaba disagreed. The settlement: cash and a loan, in effect a veto over new investors." },
        { t: "2017: Alibaba blocked new investment.", s: "Lay-offs came. The board ended the business." }
      ],
      lesson: "Its customer was also its investor and its lender.",
      src: "Primack, Axios, March 2017, from unnamed sources. Alibaba said the company \"did not meet expectations\". The takeaway is ours." }
  ],

  // ================= 6. Where is it heading? =================
  future: [
    { n: "90%", t: "of B2B buying will go through AI agents by 2028.",
      src: "Gartner prediction, Nov 2025: \"AI-agent intermediated\"; more than $15 trillion of spending." },
    { n: "75%", t: "of B2B buyers will prefer sales that put people ahead of AI by 2030.",
      src: "Gartner prediction, Aug 2025." }
  ],
  // One line under "Our reading" on the same slide: a second firm, on proof.
  futureNote: "Forrester, 2026: 2 in 3 providers will lose deals over claims buyers cannot verify.",
  // Five short steps. The watch-outs are spoken (script, slide 22); one source line sits under the list.
  playbook: [
    { t: "Pick one kind of buyer with one problem.", src: "Moore, 1991; D\u00f6rner et al., McKinsey, 2020" },
    { t: "Find a warm path in.", src: "Dave et al., Bain, 2026" },
    { t: "Have proof ready before the first meeting.", src: "G2, 2024; Spence, 1973" },
    { t: "Take a small first step, with the next one in writing.", src: "D\u00f6rner et al., 2020; Gartner (Chandrasekaran), 2026" },
    { t: "Expand from that unit, and keep other customers.", src: "Irvine et al., 2016; GT Advanced, Form 10-Q, 2014" }
  ],

  // ================= Picture credits (the last slide) =================
  // Every photo on the slides, with its maker, licence and where it is used. Our own pictures are listed too.
  pictures: [
    "Design Pattern. (2026). [Advertisement, 15 seconds]. A team member's own company. Slide 4. The picture on the cover (slide 1) is the first frame of the same ad.",
    "The game screens on slide 5 are screenshots of our own classroom activity.",
    "Rufus46. (2016). *Wittelsbacherplatz, Siemens Konzernzentrale, M\u00fcnchen (1)* [Photograph]. Wikimedia Commons. CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Wittelsbacherplatz_Siemens_Konzernzentrale_Muenchen-1.jpg Slide 6.",
    "McKay, S. (2016). *Bishop's Square, Spitalfields* [Photograph]. Geograph, via Wikimedia Commons. CC BY-SA 2.0. https://commons.wikimedia.org/wiki/File:Bishop%27s_Square,_Spitalfields_-_geograph.org.uk_-_5155457.jpg Slide 13. The address is from Companies House: Allen & Overy's registered office was One Bishops Square until October 2026.",
    "Blume, M. (2019, April 27). *CMA CGM Kerguelen, Container Terminal Burchardkai, Hamburg (P1080471)* [Photograph]. Wikimedia Commons. CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:CMA_CGM_Kerguelen,_Container_Terminal_Burchardkai,_Hamburg_(P1080471).jpg Slide 16.",
    "Sardaka. (2024). *Atlassian Central 001* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:Atlassian_Central_001.jpg Slide 18.",
    "Better Place. (2012). *BP Renault Fluence ZE, Israel, January 2012* [Photograph]. Wikimedia Commons. CC BY 2.0. https://commons.wikimedia.org/wiki/File:BP_Renault_Fluence_ZE_Israel_Jan_2012.jpg Slide 18.",
    "Coolcaesar. (2024). *150 Mathilda Place* [Photograph]. Wikimedia Commons. CC BY 4.0. https://commons.wikimedia.org/wiki/File:150_Mathilda_Place.jpg Slide 18. CrowdStrike's former head office.",
    "Raysonho. (2018). *Datadog at AWS Toronto Summit 2018* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:DatadogAWSTorontoSummit.jpg Slide 18.",
    "WhiteOakTree. (2008). *Sapphire boule, Kyropoulos method* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:Sapphire_boule,_Kyropoulos_method.jpg Slide 19. Not a GT Advanced crystal.",
    "hurk. (2014). *iPhone 6 (front)* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:IPhone_6_(front).jpg Slide 19.",
    "Lombard, T. (2012). *Alibaba group headquarters (cropped)* [Photograph]. Wikimedia Commons. CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Alibaba_group_Headquarters_(cropped).jpg Slide 20.",
    "The door on slides 3 and 8 is an illustration, made with an AI image tool (Higgsfield) and shown here in the deck's two colours."
  ],

  // ================= References (APA 7) =================
  sources: [
    "Ahn, J., Khandelwal, A. K., & Wei, S.-J. (2011). The role of intermediaries in facilitating trade. *Journal of International Economics, 84*(1), 73-85. https://doi.org/10.1016/j.jinteco.2010.12.003",
    "Alibaba Group Holding Limited. (2014, May 6). *Form F-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1577552/000119312514184994/d709111df1.htm",
    "Allen & Overy. (2023, February 15). *A&O announces exclusive launch partnership with Harvey* [Press release]. https://www.aoshearman.com/en/news/ao-announces-exclusive-launch-partnership-with-harvey",
    "Almquist, E., Cleghorn, J., & Sherer, L. (2018, March-April). The B2B elements of value. *Harvard Business Review, 96*(2), 72-81. https://www.bain.com/insights/the-b2b-elements-of-value-hbr/",
    "American Marketing Association. (n.d.). *Marketing vs. advertising*. Retrieved December 7, 2026, from https://www.ama.org/marketing-vs-advertising/",
    "Anderson, E., Chu, W., & Weitz, B. (1987). Industrial purchasing: An empirical exploration of the buyclass framework. *Journal of Marketing, 51*(3), 71-86. https://doi.org/10.1177/002224298705100305",
    "Ashare, M. (2026, January 26). Channel sales to top $4 trillion this year. *Channel Dive*. https://www.channeldive.com/news/channel-partner-sales-growth-2026-omdia/810530/",
    "Atlassian Corporation Plc. (2015, November 9). *Form F-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1650372/000104746915008450/a2226437zf-1.htm",
    "Bauer, R. A. (1960). Consumer behavior as risk taking. In R. S. Hancock (Ed.), *Dynamic marketing for a changing world: Proceedings of the 43rd National Conference of the American Marketing Association* (pp. 389-398). American Marketing Association.",
    "Baumg\u00e4rtner, L. D., Stoffregen, R., Soluk, J., Kammerlander, N., & Gimmy, G. (2025). Harnessing the innovative potential of start-ups for corporate entrepreneurship in incumbent firms: A study of asymmetric buyer-supplier relationships. *R&D Management, 55*(3), 772-794. https://doi.org/10.1111/radm.12726",
    "Boston Consulting Group. (2019, June 13). *After the honeymoon ends: Making corporate-startup relationships work*. https://www.bcg.com/publications/2019/corporate-startup-relationships-work-after-honeymoon-ends",
    "Bruce, I., & Stone, Z. (2024, January 24). *Are B2B buyers cowards? The importance of trust*. Forrester. https://www.forrester.com/blogs/are-b2b-buyers-cowards/",
    "Canton Fair. (2026, November 5). *140th Canton Fair closes with record overseas buyer attendance, highlighting global trade confidence* [Press release]. PR Newswire. https://en.prnasia.com/releases/apac/140th-canton-fair-closes-with-record-overseas-buyer-attendance-highlighting-global-trade-confidence-554910.shtml",
    "CEB Marketing Leadership Council. (2013). *From promotion to emotion: Connecting B2B customers to brands*. The Corporate Executive Board Company.",
    "Celonis. (n.d.). *Siemens + Celonis*. https://www.celonis.com/solutions/stories/siemens-digital-transformation-process-mining",
    "Chandrasekaran, A. (2026, January 26). *Why half of GenAI projects fail: Avoid these 5 common mistakes*. Gartner. https://www.gartner.com/en/articles/genai-project-failure",
    "Cialdini, R. B. (2021). *Influence, new and expanded: The psychology of persuasion*. Harper Business.",
    "CrowdStrike Holdings, Inc. (2019, May 14). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1535527/000104746919003095/a2238800zs-1.htm",
    "Datadog, Inc. (2019, August 23). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1561550/000119312519227783/d745413ds1.htm",
    "Dave, R., Prauer, Z., Carikcioglu, I., Whitley, M., Nazander, E., & Cleghorn, J. (2026, June 19). *Raising the odds on a deal: How likelihood to buy rewires B2B growth*. Bain & Company. https://www.bain.com/insights/raising-the-odds-on-a-deal-how-likelihood-to-buy-rewires-b2b-growth/",
    "Dixon, M., & McKenna, T. (2022, June 24). Stop losing sales to customer indecision. *Harvard Business Review*. https://hbr.org/2022/06/stop-losing-sales-to-customer-indecision",
    "D\u00f6rner, K., Fl\u00f6totto, M., Henz, T., & Str\u00e5lin, T. (2020, September 30). *Can't buy love: Corporate-start-up partnerships in the DACH region*. McKinsey & Company. https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/cant-buy-love-corporate-start-up-partnerships-in-the-dach-region",
    "Dushnitsky, G., Garcia, C., Netessine, S., & Yakubovich, V. (2025). *When Goliath needs David: How corporations and startups are redefining corporate venturing*. Mack Institute for Innovation Management, The Wharton School. https://mackinstitute.wharton.upenn.edu/wp-content/uploads/2025/06/Mack-Institute-Corporate-Venturing-Report.pdf",
    "E-3 Magazin. (2015, November 3). *Process mining with SAP*. https://e3mag.com/en/process-mining-with-sap/",
    "E-3 Magazin. (2017, June 28). *Process Mining mit k\u00fcnstlicher Intelligenz* [Interview with B. Nominacher]. https://e3mag.com/de/process-mining-mit-kuenstlicher-intelligenz/",
    "Fastly, Inc. (2020, October 28). *Third quarter 2020 shareholder letter* (Exhibit 99.1 to Form 8-K). U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1517413/000151741320000250/ex991-shareholderlette.htm",
    "Feiner, L. (2020, February 10). Slack downplays report that sent stock soaring 15%, shares fall after hours. *CNBC*. https://www.cnbc.com/2020/02/10/slack-downplays-report-that-sent-stock-soaring-15percent-shares-fall-after-hours.html",
    "Forrester. (2024, December 4). *Forrester: To master B2B buying mayhem, providers must prioritize buyers' needs* [Press release]. https://www.forrester.com/press-newsroom/forrester-the-state-of-business-buying-2024/",
    "Forrester. (2026, October 21). *Forrester's 2027 B2B go-to-market predictions* [Press release]. https://www.forrester.com/press-newsroom/forresters-2027-b2b-go-to-market-predictions-ai-agents-will-influence-75-of-b2b-purchase-decisions/",
    "Freedman, J. L., & Fraser, S. C. (1966). Compliance without pressure: The foot-in-the-door technique. *Journal of Personality and Social Psychology, 4*(2), 195-202. https://doi.org/10.1037/h0023552",
    "Friedman, W. A. (1999, November 1). *John H. Patterson and the sales strategy of the National Cash Register Company, 1884 to 1922*. Harvard Business School Working Knowledge. Excerpt from *Business History Review, 72*(4), 552-584. https://www.library.hbs.edu/working-knowledge/john-h-patterson-and-the-sales-strategy-of-the-national-cash-register-company-1884-to-1922",
    "G2. (2024). *2024 buyer behavior report: Proving value in the age of AI*. https://research.g2.com/2024-buyer-behavior-report",
    "Gartner. (2025a, May 7). *Gartner sales survey finds 74% of B2B buyer teams demonstrate \"unhealthy conflict\" during the decision process* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-05-07-gartner-sales-survey-finds-74-percent-of-b2b-buyer-teams-demonstrate-unhealthy-conflict-during-the-decision-process",
    "Gartner. (2025b, June 25). *Gartner sales survey finds 61% of B2B buyers prefer a rep-free buying experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-sales-survey-finds-61-percent-of-b2b-buyers-prefer-a-rep-free-buying-experience",
    "Gartner. (2025c, August 25). *Gartner says by 2030 that 75% of B2B buyers will prefer sales experiences that prioritize human interaction over AI* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-08-25-gartner-says-by-2030-that-75-percent-of-b2b-buyers-will-prefer-sales-experiences-that-prioritize-human-interaction-over-ai",
    "Gartner. (2025d, November 14). *Strategic predictions for 2026: How AI's underestimated influence is reshaping business*. https://www.gartner.com/en/articles/strategic-predictions-for-2026",
    "Gartner. (2026, March 9). *Gartner sales survey finds 67% of B2B buyers prefer a rep-free experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2026-03-09-gartner-sales-survey-finds-67-percent-of-b2b-buyers-prefer-a-rep-free-experience",
    "GT Advanced Technologies Inc. (2014). *Form 10-Q for the quarterly period ended June 28, 2014*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/0001394954/000144530514003496/gtatq2cy2014-10q.htm",
    "Heide, J. B., & Weiss, A. M. (1995). Vendor consideration and switching behavior for buyers in high-technology markets. *Journal of Marketing, 59*(3), 30-43. https://doi.org/10.1177/002224299505900303",
    "Heller, M. (2014, November 12). Glass supplier accuses Apple of \"bait and switch\". *CFO*. https://www.cfo.com/news/glass-supplier-accuses-apple-of-bait-and-switch/664792/",
    "Hollander, S. C. (n.d.). Traveling salesmen. In *Dictionary of American history*. Encyclopedia.com. https://www.encyclopedia.com/history/dictionaries-thesauruses-pictures-and-press-releases/traveling-salesmen",
    "Irvine, P. J., Park, S. S., & Y\u0131ld\u0131zhan, \u00c7. (2016). Customer-base concentration, profitability, and the relationship life cycle. *The Accounting Review, 91*(3), 883-906. https://doi.org/10.2308/accr-51246",
    "Jain, S. (2023, November 1). *SaaS retention report 2023*. ChartMogul. https://chartmogul.com/reports/saas-retention-report/",
    "Janz, C. (2014, October 27). *Five ways to build a $100 million business*. Point Nine. https://writing.pointnine.com/p/five-ways-to-build-a-100-million",
    "Johanson, J., & Vahlne, J.-E. (1977). The internationalization process of the firm—A model of knowledge development and increasing foreign market commitments. *Journal of International Business Studies, 8*(1), 23-32. https://doi.org/10.1057/palgrave.jibs.8490676",
    "Kahneman, D., & Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica, 47*(2), 263-292. https://doi.org/10.2307/1914185",
    "Kirmani, A., & Rao, A. R. (2000). No pain, no gain: A critical review of the literature on signaling unobservable product quality. *Journal of Marketing, 64*(2), 66-79. https://doi.org/10.1509/jmkg.64.2.66.18000",
    "Kotler, P., Keller, K. L., & Chernev, A. (2022). *Marketing management* (16th ed.). Pearson.",
    "Kurpjuweit, S., & Wagner, S. M. (2020). Startup supplier programs: A new model for managing corporate-startup partnerships. *California Management Review, 62*(3), 64-85. https://doi.org/10.1177/0008125620914995",
    "LaMonica, M. (2013, May 31). How Better Place came to a bitter end. *MIT Technology Review*. https://www.technologyreview.com/2013/05/31/178255/",
    "Leipziger Messe. (n.d.). *The history of Leipziger Messe*. https://www.leipziger-messe.de/en/company/portrait/history/",
    "Leslie, M., & Holloway, C. A. (2006, July-August). The sales learning curve. *Harvard Business Review, 84*(7-8), 114-123. https://hbr.org/2006/07/the-sales-learning-curve",
    "Lun Plotkin, C., Stanley, J., & Harrison, L. (with Garc\u00eda de la Torre, V.). (2024, September 12). *Five fundamental truths: How B2B winners keep growing*. McKinsey & Company. https://www.mckinsey.com/capabilities/growth-marketing-and-sales/our-insights/five-fundamental-truths-how-b2b-winners-keep-growing",
    "Moore, G. A. (1991). *Crossing the chasm*. HarperBusiness.",
    "O'Donnell, J. (2025, March 19). Process mining vendor Celonis sues SAP over data access. *TechTarget*. https://www.techtarget.com/searchsap/news/366620928/Process-mining-vendor-Celonis-sues-SAP-over-data-access",
    "Primack, D. (2017, March 29). Behind the fall of Quixey. *Axios*. https://www.axios.com/2017/12/15/behind-the-fall-of-quixey-1513301224",
    "Ring, K. (2025, November 6). *The Celonis story: Almost too good to be true*. Munich Startup. https://www.munich-startup.de/en/132216/the-celonis-story-almost-too-good-to-be-true/",
    "Robinson, P. J., Faris, C. W., & Wind, Y. (1967). *Industrial buying and creative marketing*. Allyn & Bacon.",
    "Rogers, E. M. (2003). *Diffusion of innovations* (5th ed.). Free Press.",
    "Samuelson, W., & Zeckhauser, R. (1988). Status quo bias in decision making. *Journal of Risk and Uncertainty, 1*(1), 7-59. https://doi.org/10.1007/BF00055564",
    "Schuster, G. (2019, February 5). *Inspired and powered by partners*. Official Microsoft Blog. https://blogs.microsoft.com/blog/2019/02/05/inspired-and-powered-by-partners/",
    "Spence, M. (1973). Job market signaling. *The Quarterly Journal of Economics, 87*(3), 355-374. https://doi.org/10.2307/1882010",
    "Stinchcombe, A. L. (1965). Social structure and organizations. In J. G. March (Ed.), *Handbook of organizations* (pp. 142-193). Rand McNally.",
    "Stuart, T. E., Hoang, H., & Hybels, R. C. (1999). Interorganizational endorsements and the performance of entrepreneurial ventures. *Administrative Science Quarterly, 44*(2), 315-349. https://doi.org/10.2307/2666998",
    "The Office. (2020, March 31). *Chili's meeting - The Office US* [Video]. YouTube. https://www.youtube.com/watch?v=vYWwfdb2A88",
    "Tully, T., Redfern, J., Das, D., & Xiao, D. (2025, December 9). *2025: The state of generative AI in the enterprise*. Menlo Ventures. https://menlovc.com/perspective/2025-the-state-of-generative-ai-in-the-enterprise/",
    "Tully, T., Redfern, J., Das, D., & Xiao, D. (2026, November 3). *2026: The state of enterprise AI*. Menlo Ventures. https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/",
    "Video Guru - The Explainer Video Experts. (2019, January 29). *A great example for a 30 seconds B2B explainer video - Multi lock* [Video]. YouTube. https://www.youtube.com/watch?v=IzRr9hFuGBQ",
    "Webster, F. E., Jr., & Wind, Y. (1972). A general model for understanding organizational buying behavior. *Journal of Marketing, 36*(2), 12-19. https://doi.org/10.1177/002224297203600204",
    "Weiblen, T., & Chesbrough, H. W. (2015). Engaging with startups to enhance corporate innovation. *California Management Review, 57*(2), 66-90. https://doi.org/10.1525/cmr.2015.57.2.66",
    "Wiik, J., Koporcic, N., Markovic, S., & Aarikka-Stenroos, L. (2025). B2B customer referencing in a community of practice context: Conceptualizing legitimating mechanisms in the health technology sector. *Industrial Marketing Management, 127*, 29-43. https://doi.org/10.1016/j.indmarman.2025.03.005",
    "World Trade Organization. (n.d.-a). *Information note on trade in intermediate goods: Fourth quarter 2023*. https://www.wto.org/english/res_e/statis_e/miwi_e/info_note_2023q4_e.pdf",
    "World Trade Organization. (n.d.-b). *Trade finance*. https://www.wto.org/english/thewto_e/coher_e/tr_finance_e.htm"
  ]
};
