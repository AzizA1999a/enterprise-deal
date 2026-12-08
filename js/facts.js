/* The research shown on the slides. Edit the text here; the slides pick it up.
   (js/facts-render.js turns this into slide content.)
   Every figure must come from the source named beside it. Do not add a number without one.

   Each fact:  n = the big figure (optional)   t = one plain sentence   src = short source note
   "sources" is the APA reference list at the end; put *asterisks* around titles that should be italic. */
window.B2B_FACTS = {

  // ================= 1. What is it, and why now? =================
  defNote: "Researchers call it venture clienting: the large company buys from the start-up instead of investing in it. (Baumg\u00e4rtner et al., 2025)",
  // One slide: how common it is, who gets the money, and how buyers now like to buy.
  phenomenon: [
    { n: "~40%", t: "of the world's 500 largest companies buy from start-ups.",
      src: "Dushnitsky et al., Mack Institute (Wharton), 2025. Read from annual reports and websites; not confirmed with the companies." },
    { chart: { unit: "%", max: 100, bars: [{ label: "2025", value: 63, base: true }, { label: "2026", value: 77 }] },
      t: "Enterprise AI application spending that goes to AI-native companies.",
      src: "Tully et al., Menlo Ventures, 2026: an investor's own estimate. It counts the frontier AI labs as AI-native; without them the 2026 share is 61%." },
    { chart: { unit: "%", max: 100, bars: [{ label: "2025", value: 61, base: true }, { label: "2026", value: 67 }] },
      t: "B2B buyers who prefer to buy without a sales rep.",
      src: "Gartner sales surveys, published June 2025 and March 2026. Buyers were asked the summer before." }
  ],

  // The marketing terms on the bridge slide after the first case (slide 8).
  termsSrc: "The grouping into four is ours: slides 15 and 16.",

  // ================= 2. How and why does it work? =================
  // The causal chain, told as five thoughts of a buyer (slide 12). q = the thought, in our own words; s = what research calls it.
  chain: [
    { q: "Who are these people?", s: "The liability of newness", game: "You, in case 1" },
    { q: "If it fails, it is my name on it.", s: "Perceived risk. Personal value counts twice as much", src: "CEB, 2013" },
    { q: "And I am not the only one who decides.", s: "The buying center: 13 people, on average", src: "Forrester, 2024" },
    { q: "What we have works. Sort of.", s: "Status quo bias" },
    { q: "Let\u2019s talk next quarter.", s: "40-60% of deals end in no decision", src: "Dixon and McKenna, 2022" }
  ],
  risk: [
    { n: "43%", t: "of B2B buyers mostly buy defensively: the safest choice, not the best.",
      src: "Forrester (Bruce and Stone), 2024. \"Mostly\": more than 70% of the time. Sample size not published." },
    { t: "Why: a loss weighs more than an equal gain. And the loss is the buyer's own.",
      src: "Loss aversion, from prospect theory. The second sentence is our reading." }
  ],
  trust: [
    { k: "In the real world", n: "~90%", t: "of B2B buyers buy from a vendor already on their list on day one.",
      src: "Dave et al., Bain, 2026: \"research continues to show\"; it names no study. Measures familiarity, not introductions." },
    { k: "Why it works", t: "Outsiders who cannot judge a young firm judge the company it keeps." }
  ],
  proof: [
    { k: "In the real world", n: "80%", t: "of organizations require a security assessment before they buy software.",
      src: "G2, 2024. Over 1,900 software buyers; security or privacy assessment. G2 sells related products." },
    { k: "Why it works", t: "The buyer cannot see quality. So you send a signal that is costly to fake." }
  ],
  pilot: [
    { k: "Why it works", t: "A small trial feels less risky. And a small yes makes a bigger yes more likely." },
    { k: "In the real world \u00b7 the catch", n: "50%+", t: "of generative-AI projects were abandoned after the proof of concept.",
      src: "Gartner (Chandrasekaran), Jan 2026. All generative-AI projects, not only start-ups'." }
  ],
  partner: [
    { k: "In the real world", n: "2 in 3", t: "IT dollars are forecast to go through partners in 2026. Celonis too: SAP agreed to resell it in 2015.",
      src: "Omdia forecast (Ashare, Channel Dive, Jan 2026): global IT spend, not only start-ups. Celonis: E-3 Magazin, 2015." },
    { k: "Why it works", t: "The partner is already an approved supplier. You arrive inside that trust.",
      src: "Our reasoning." }
  ],
  // Slide 3: three companies you know, what each started with, and the line of business it now sells to other businesses.
  // Every figure is from the company's own filing (US$ millions there, rounded here to billions):
  //   Amazon: AWS net sales 7,880 (2015) and 128,725 (2025); AWS operating income 45,606 of 79,975 in 2025 = 57.0%.
  //   NVIDIA: Data Center revenue 339 (fiscal 2016) and 193,737 (fiscal 2026) of 215,938 total = 89.7%.
  //   Shopify: total revenue 205.2 (2015) and 11,556 (2025) = 56.3 times.
  // The three charts share one scale (max 194), so the bars can be compared across the companies.
  // The starts: Amazon "opened its virtual doors" in July 1995 (2015 Form 10-K) and "began serving them with books" (1997 letter to shareholders);
  // NVIDIA, founded 1993 "to bring 3D graphics to the gaming and multimedia markets" (nvidia.com, Our History); Shopify, the founder's letter in the F-1.
  grew: [
    { name: "Amazon", was: "1995: an online shop for books", now: "Cloud computing for companies",
      chart: { pre: "$", unit: "B", max: 194, bars: [{ label: "2015", value: 7.9, base: true }, { label: "2025", value: 129 }] },
      what: "AWS sales", share: "57% of Amazon's operating profit" },
    { name: "Nvidia", was: "1993: 3D graphics for games", now: "Chips for data centers",
      chart: { pre: "$", unit: "B", max: 194, bars: [{ label: "FY2016", value: 0.3, base: true }, { label: "FY2026", value: 194 }] },
      what: "Data center sales", share: "90% of Nvidia's revenue" },
    { name: "Shopify", was: "2004: an online snowboard shop", now: "Software for other merchants",
      chart: { pre: "$", unit: "B", max: 194, bars: [{ label: "2015", value: 0.2, base: true }, { label: "2025", value: 11.6 }] },
      what: "All revenue", share: "56 times its 2015 revenue" }
  ],
  grewSrc: "Company filings and results, US$ billions, one scale: Amazon, 2016, 2026 · NVIDIA, 2017, 2026 (its fiscal years end in January) · Shopify, 2015, 2016, 2026.",

  // Our own view, said as opinions: "What surprised us was..." Each one repeats a sourced finding from the slides before it.
  surprised: [
    { n: "40-60%", t: "of deals end in no decision. We had expected the rival to be another start-up.",
      src: "Dixon and McKenna, Harvard Business Review, 2022." },
    { n: "27th of 36", t: "is where cost reduction ranked for buyer loyalty. We had assumed cost comes first.",
      src: "Almquist et al., Harvard Business Review, 2018. IT infrastructure buyers; loyalty, not the first purchase." },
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
      co: { img: "art/photos/atlassian-sydney.jpg", alt: "Atlassian Central, Sydney, December 2024", pos: "50% 30%", name: "Atlassian", fit: "poor", tag: "Sold another way", t: "No sales force: it sold online. 79 of the Fortune 100 bought anyway.", src: "Atlassian, Form F-1, 2015" } },
    { crit: "Product type", test: "How big a leap is it for the buyer?",
      yes: "One department owns the problem.",
      no: "It replaces a core system.",
      co: { img: "art/photos/better-place-cars.jpg", alt: "Better Place electric cars in Israel, 2012", pos: "70% 60%", name: "Better Place", fit: "lost", tag: "Failed it", t: "Cars had to fit its battery swap. Only Renault made them. Liquidation announced, 2013.", src: "LaMonica, MIT Technology Review, 2013; spoken: Slack at IBM, CNBC (Feiner), Feb 2020" } },
    { crit: "Proof", test: "Can you prove it works?",
      yes: "Proof the buyer can check.",
      no: "Proof takes years.",
      co: { img: "art/photos/crowdstrike-sunnyvale.jpg", alt: "CrowdStrike's former head office in Sunnyvale", name: "CrowdStrike", fit: "good", tag: "Passed it", t: "US government authorization, 2018. 44 of the Fortune 100 by January 2019.", src: "CrowdStrike, Form S-1, 2019" } },
    { crit: "Purchase frequency and relationship", test: "Does it grow after the first sale?",
      yes: "Use spreads unit to unit.",
      no: "A one-off purchase.",
      co: { img: "art/photos/datadog-stand.jpg", alt: "Datadog's stand at a trade show, 2018", pos: "80% 40%", name: "Datadog", fit: "good", tag: "Passed it", t: "Existing customers spent 146% of the year before.", src: "Datadog, Form S-1, 2019" } }
  ],
  // Credit for the two photos on slide 19 whose licence asks for the maker's name.
  fitPhotos: "Photos: the cars, Better Place, CC BY 2.0; the CrowdStrike building, Coolcaesar, CC BY 4.0.",
  // ================= 4. Where does it fall short? =================
  limits: [
    { n: "45% / 55%", t: "of corporates and of start-ups are dissatisfied with their partnerships.",
      src: "Boston Consulting Group, 2019. Germany, Austria and Switzerland." },
    { n: "10.8%", t: "of Fastly's revenue was one customer. In one quarter it pulled most of its traffic.",
      src: "Fastly, shareholder letter, Oct 2020 (first nine months of 2020). Already listed, not a start-up; it missed its forecast that quarter." },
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
  // Five short steps. The watch-outs are spoken (script, slide 23); one source line sits under the list.
  playbook: [
    { t: "Pick one kind of buyer with one problem.", src: "D\u00f6rner et al., McKinsey, 2020" },
    { t: "Find a warm path in." },
    { t: "Have proof ready before the first meeting." },
    { t: "Take a small first step, with the next one in writing." },
    { t: "Expand from that unit, and keep other customers." }
  ],

  // ================= Picture credits (our own record; no longer a slide since 7 December) =================
  // Every photo on the slides, with its maker and licence. Photos that need a credit carry it on the slide itself.
  pictures: [
    "Jackson, M. (n.d.). *A person walks through a modern building lobby* [Photograph]. Unsplash. Unsplash licence (free to use, no credit required). https://unsplash.com/photos/a-person-walks-through-a-modern-building-lobby-TDnB_XxVDTQ Slide 1 (the cover).",
    "Design Pattern. (2026). [Advertisement, 15 seconds]. A team member's own company. Slide 5.",
    "The game screens on slide 6 are screenshots of our own classroom activity.",
    "Rufus46. (2016). *Wittelsbacherplatz, Siemens Konzernzentrale, M\u00fcnchen (1)* [Photograph]. Wikimedia Commons. CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Wittelsbacherplatz_Siemens_Konzernzentrale_Muenchen-1.jpg Slide 7.",
    "McKay, S. (2016). *Bishop's Square, Spitalfields* [Photograph]. Geograph, via Wikimedia Commons. CC BY-SA 2.0. https://commons.wikimedia.org/wiki/File:Bishop%27s_Square,_Spitalfields_-_geograph.org.uk_-_5155457.jpg Slide 14. The address is from Companies House: Allen & Overy's registered office was One Bishops Square until October 2026.",
    "Blume, M. (2019, April 27). *CMA CGM Kerguelen, Container Terminal Burchardkai, Hamburg (P1080471)* [Photograph]. Wikimedia Commons. CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:CMA_CGM_Kerguelen,_Container_Terminal_Burchardkai,_Hamburg_(P1080471).jpg Slide 17.",
    "Sardaka. (2024). *Atlassian Central 001* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:Atlassian_Central_001.jpg Slide 19.",
    "Better Place. (2012). *BP Renault Fluence ZE, Israel, January 2012* [Photograph]. Wikimedia Commons. CC BY 2.0. https://commons.wikimedia.org/wiki/File:BP_Renault_Fluence_ZE_Israel_Jan_2012.jpg Slide 19.",
    "Coolcaesar. (2024). *150 Mathilda Place* [Photograph]. Wikimedia Commons. CC BY 4.0. https://commons.wikimedia.org/wiki/File:150_Mathilda_Place.jpg Slide 19. CrowdStrike's former head office.",
    "Raysonho. (2018). *Datadog at AWS Toronto Summit 2018* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:DatadogAWSTorontoSummit.jpg Slide 19.",
    "WhiteOakTree. (2008). *Sapphire boule, Kyropoulos method* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:Sapphire_boule,_Kyropoulos_method.jpg Slide 20. Not a GT Advanced crystal.",
    "hurk. (2014). *iPhone 6 (front)* [Photograph]. Wikimedia Commons. CC0. https://commons.wikimedia.org/wiki/File:IPhone_6_(front).jpg Slide 20.",
    "Lombard, T. (2012). *Alibaba group headquarters (cropped)* [Photograph]. Wikimedia Commons. CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Alibaba_group_Headquarters_(cropped).jpg Slide 21.",
    "The door on slides 4 and 9 is an illustration, made with an AI image tool (Higgsfield) and shown here in the deck's two colours."
  ],

  // ================= References (APA 7) =================
  sources: [
    "Ahn, J., Khandelwal, A. K., & Wei, S.-J. (2011). The role of intermediaries in facilitating trade. *Journal of International Economics, 84*(1), 73-85. https://doi.org/10.1016/j.jinteco.2010.12.003",
    "Allen & Overy. (2023, February 15). *A&O announces exclusive launch partnership with Harvey* [Press release]. https://www.aoshearman.com/en/news/ao-announces-exclusive-launch-partnership-with-harvey",
    "Almquist, E., Cleghorn, J., & Sherer, L. (2018, March-April). The B2B elements of value. *Harvard Business Review, 96*(2), 72-81. https://www.bain.com/insights/the-b2b-elements-of-value-hbr/",
    "Amazon.com, Inc. (2016). *Form 10-K for the fiscal year ended December 31, 2015*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1018724/000101872416000172/amzn-20151231x10k.htm",
    "Amazon.com, Inc. (2026). *Form 10-K for the fiscal year ended December 31, 2025*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1018724/000101872426000004/amzn-20251231.htm",
    "American Marketing Association. (n.d.). *Marketing vs. advertising*. Retrieved December 7, 2026, from https://www.ama.org/marketing-vs-advertising/",
    "Ashare, M. (2026, January 26). Channel sales to top $4 trillion this year. *Channel Dive*. https://www.channeldive.com/news/channel-partner-sales-growth-2026-omdia/810530/",
    "Atlassian Corporation Plc. (2015, November 9). *Form F-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1650372/000104746915008450/a2226437zf-1.htm",
    "Baumg\u00e4rtner, L. D., Stoffregen, R., Soluk, J., Kammerlander, N., & Gimmy, G. (2025). Harnessing the innovative potential of start-ups for corporate entrepreneurship in incumbent firms: A study of asymmetric buyer-supplier relationships. *R&D Management, 55*(3), 772-794. https://doi.org/10.1111/radm.12726",
    "Boston Consulting Group. (2019, June 13). *After the honeymoon ends: Making corporate-startup relationships work*. https://www.bcg.com/publications/2019/corporate-startup-relationships-work-after-honeymoon-ends",
    "Bruce, I., & Stone, Z. (2024, January 24). *Are B2B buyers cowards? The importance of trust*. Forrester. https://www.forrester.com/blogs/are-b2b-buyers-cowards/",
    "Canton Fair. (2026, November 5). *140th Canton Fair closes with record overseas buyer attendance, highlighting global trade confidence* [Press release]. PR Newswire. https://en.prnasia.com/releases/apac/140th-canton-fair-closes-with-record-overseas-buyer-attendance-highlighting-global-trade-confidence-554910.shtml",
    "CEB Marketing Leadership Council. (2013). *From promotion to emotion: Connecting B2B customers to brands*. The Corporate Executive Board Company.",
    "Celonis. (n.d.). *Siemens + Celonis*. https://www.celonis.com/solutions/stories/siemens-digital-transformation-process-mining",
    "Chandrasekaran, A. (2026, January 26). *Why half of GenAI projects fail: Avoid these 5 common mistakes*. Gartner. https://www.gartner.com/en/articles/genai-project-failure",
    "CrowdStrike Holdings, Inc. (2019, May 14). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1535527/000104746919003095/a2238800zs-1.htm",
    "Datadog, Inc. (2019, August 23). *Form S-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1561550/000119312519227783/d745413ds1.htm",
    "Dave, R., Prauer, Z., Carikcioglu, I., Whitley, M., Nazander, E., & Cleghorn, J. (2026, June 19). *Raising the odds on a deal: How likelihood to buy rewires B2B growth*. Bain & Company. https://www.bain.com/insights/raising-the-odds-on-a-deal-how-likelihood-to-buy-rewires-b2b-growth/",
    "Dixon, M., & McKenna, T. (2022, June 24). Stop losing sales to customer indecision. *Harvard Business Review*. https://hbr.org/2022/06/stop-losing-sales-to-customer-indecision",
    "D\u00f6rner, K., Fl\u00f6totto, M., Henz, T., & Str\u00e5lin, T. (2020, September 30). *Can't buy love: Corporate-start-up partnerships in the DACH region*. McKinsey & Company. https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/cant-buy-love-corporate-start-up-partnerships-in-the-dach-region",
    "Dushnitsky, G., Garcia, C., Netessine, S., & Yakubovich, V. (2025). *When Goliath needs David: How corporations and startups are redefining corporate venturing*. Mack Institute for Innovation Management, The Wharton School. https://mackinstitute.wharton.upenn.edu/wp-content/uploads/2025/06/Mack-Institute-Corporate-Venturing-Report.pdf",
    "E-3 Magazin. (2015, November 3). *Process mining with SAP*. https://e3mag.com/en/process-mining-with-sap/",
    "Fastly, Inc. (2020, October 28). *Third quarter 2020 shareholder letter* (Exhibit 99.1 to Form 8-K). U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1517413/000151741320000250/ex991-shareholderlette.htm",
    "Feiner, L. (2020, February 10). Slack downplays report that sent stock soaring 15%, shares fall after hours. *CNBC*. https://www.cnbc.com/2020/02/10/slack-downplays-report-that-sent-stock-soaring-15percent-shares-fall-after-hours.html",
    "Forrester. (2024, December 4). *Forrester: To master B2B buying mayhem, providers must prioritize buyers' needs* [Press release]. https://www.forrester.com/press-newsroom/forrester-the-state-of-business-buying-2024/",
    "Forrester. (2026, October 21). *Forrester's 2027 B2B go-to-market predictions* [Press release]. https://www.forrester.com/press-newsroom/forresters-2027-b2b-go-to-market-predictions-ai-agents-will-influence-75-of-b2b-purchase-decisions/",
    "G2. (2024). *2024 buyer behavior report: Proving value in the age of AI*. https://research.g2.com/2024-buyer-behavior-report",
    "Gartner. (2025a, June 25). *Gartner sales survey finds 61% of B2B buyers prefer a rep-free buying experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-sales-survey-finds-61-percent-of-b2b-buyers-prefer-a-rep-free-buying-experience",
    "Gartner. (2025b, August 25). *Gartner says by 2030 that 75% of B2B buyers will prefer sales experiences that prioritize human interaction over AI* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2025-08-25-gartner-says-by-2030-that-75-percent-of-b2b-buyers-will-prefer-sales-experiences-that-prioritize-human-interaction-over-ai",
    "Gartner. (2025c, November 14). *Strategic predictions for 2026: How AI's underestimated influence is reshaping business*. https://www.gartner.com/en/articles/strategic-predictions-for-2026",
    "Gartner. (2026, March 9). *Gartner sales survey finds 67% of B2B buyers prefer a rep-free experience* [Press release]. https://www.gartner.com/en/newsroom/press-releases/2026-03-09-gartner-sales-survey-finds-67-percent-of-b2b-buyers-prefer-a-rep-free-experience",
    "GT Advanced Technologies Inc. (2014). *Form 10-Q for the quarterly period ended June 28, 2014*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/0001394954/000144530514003496/gtatq2cy2014-10q.htm",
    "Heller, M. (2014, November 12). Glass supplier accuses Apple of \"bait and switch\". *CFO*. https://www.cfo.com/news/glass-supplier-accuses-apple-of-bait-and-switch/664792/",
    "Hollander, S. C. (n.d.). Traveling salesmen. In *Dictionary of American history*. Encyclopedia.com. https://www.encyclopedia.com/history/dictionaries-thesauruses-pictures-and-press-releases/traveling-salesmen",
    "LaMonica, M. (2013, May 31). How Better Place came to a bitter end. *MIT Technology Review*. https://www.technologyreview.com/2013/05/31/178255/",
    "Lun Plotkin, C., Stanley, J., & Harrison, L. (with Garc\u00eda de la Torre, V.). (2024, September 12). *Five fundamental truths: How B2B winners keep growing*. McKinsey & Company. https://www.mckinsey.com/capabilities/growth-marketing-and-sales/our-insights/five-fundamental-truths-how-b2b-winners-keep-growing",
    "NVIDIA Corporation. (2017). *CFO commentary on fourth quarter and fiscal 2017 results* (Exhibit to Form 8-K). U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1045810/000104581017000016/q4fy17cfocommentary.htm",
    "NVIDIA Corporation. (2026). *Form 10-K for the fiscal year ended January 25, 2026*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm",
    "O'Donnell, J. (2025, March 19). Process mining vendor Celonis sues SAP over data access. *TechTarget*. https://www.techtarget.com/searchsap/news/366620928/Process-mining-vendor-Celonis-sues-SAP-over-data-access",
    "Primack, D. (2017, March 29). Behind the fall of Quixey. *Axios*. https://www.axios.com/2017/12/15/behind-the-fall-of-quixey-1513301224",
    "Ring, K. (2025, November 6). *The Celonis story: Almost too good to be true*. Munich Startup. https://www.munich-startup.de/en/132216/the-celonis-story-almost-too-good-to-be-true/",
    "Shopify Inc. (2015, April 14). *Form F-1 registration statement*. U.S. Securities and Exchange Commission. https://www.sec.gov/Archives/edgar/data/1594805/000119312515129273/d863202df1.htm",
    "Shopify Inc. (2016, February 17). *Shopify announces fourth-quarter and full-year 2015 financial results* [Press release]. https://www.shopify.com/news/shopify-announces-fourth-quarter-and-full-year-2015-financial-results",
    "Shopify Inc. (2026, February 11). *Shopify's standout 2025: The launchpad for a new era of commerce in 2026* [Press release]. https://www.sec.gov/Archives/edgar/data/1594805/000159480526000006/exhibit991pressreleaseq420.htm",
    "The Office. (2020, March 31). *Chili's meeting - The Office US* [Video]. YouTube. https://www.youtube.com/watch?v=vYWwfdb2A88",
    "Tully, T., Redfern, J., Das, D., & Xiao, D. (2026, November 3). *2026: The state of enterprise AI*. Menlo Ventures. https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/",
    "World Trade Organization. (n.d.-a). *Information note on trade in intermediate goods: Fourth quarter 2023*. https://www.wto.org/english/res_e/statis_e/miwi_e/info_note_2023q4_e.pdf",
    "World Trade Organization. (n.d.-b). *Trade finance*. https://www.wto.org/english/thewto_e/coher_e/tr_finance_e.htm"
  ]
};
