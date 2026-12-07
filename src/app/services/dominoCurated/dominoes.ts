import type { Domino } from './types';

// Each step is a link id; consecutive links must join up (one step's effect is
// the next step's cause). Branches split off after the step given by afterStep.
export const DOMINOES: Domino[] = [
  {
    id: 'oil-collapse',
    title: 'An oil price collapse',
    starter: 'oil-price',
    trigger: 'The oil price falls by half',
    summary: 'For an oil exporter, a price collapse cuts export earnings and tax revenue at once. If the currency gives way, imported inflation can turn an economic shock into a political one.',
    steps: [
      { link: 'oil-reserves', note: 'Export earnings and oil taxes fall, and the central bank starts selling reserves.' },
      { link: 'reserves-currency', note: 'Markets see reserves draining and bet against the currency.' },
      { link: 'currency-inflation', note: 'Imported food and goods become dearer in local money.' },
      { link: 'inflation-unrest', note: 'Living costs jump while wages lag behind.' },
      { link: 'unrest-falls', note: 'If protests grow and the elite splits, the government can fall.' },
    ],
    branches: [
      {
        afterStep: 0,
        label: 'Debt crisis route',
        steps: [
          { link: 'reserves-default', note: 'With reserves gone, the government cannot pay its foreign debts.' },
          { link: 'default-imf', note: 'An IMF programme becomes the only source of money.' },
          { link: 'imf-austerity', note: 'The loan comes with spending cuts and tax rises.' },
          { link: 'austerity-unrest', note: 'Cuts bring strikes and protests.' },
        ],
      },
      {
        afterStep: 2,
        label: 'In a democracy: the ballot box',
        steps: [
          { link: 'inflation-incumbent', note: 'Voters blame the government for rising prices.' },
          { link: 'incumbent-falls', note: 'The government loses the next election.' },
        ],
      },
    ],
    breakers: [
      { label: 'A savings fund', text: 'A sovereign wealth fund, as in Norway, lets the budget ride out years of low prices.' },
      { label: 'A floating currency', text: 'Letting the currency fall early protects reserves, though it brings inflation forward.' },
      { label: 'An independent central bank', text: 'A credible central bank can raise rates to stop the currency falling too far.', check: 'centralBankIndependence' },
    ],
    outcome: 'government-falls',
    example: 'russia-sanctions',
    quiz: {
      caseSlug: 'russia-sanctions',
      setup: 'In 2014 the oil price fell by about half and Western sanctions followed Russia\'s annexation of Crimea. By mid-December the rouble was in free fall.',
      question: 'What did the Bank of Russia do on the night of 15–16 December 2014?',
      options: ['Cut interest rates to support the economy', 'Raised its key rate from 10.5% to 17% overnight', 'Fixed the rouble to the euro'],
      answer: 1,
      explanation: 'It raised rates by 6.5 percentage points in one move to stop the run on the rouble, then let the currency float. Russia\'s economy shrank by about 2% in 2015.',
    },
  },
  {
    id: 'food-spike',
    title: 'A food price spike',
    starter: 'food-prices',
    trigger: 'World grain prices jump by 50%',
    summary: 'Bread and rice take a large share of spending in poorer countries. A sharp rise is felt by almost everyone at once and is easily blamed on the government.',
    steps: [
      { link: 'food-unrest', note: 'The poorest households cannot absorb the rise, and protests begin.' },
      { link: 'unrest-falls', note: 'If protests spread and the army refuses to crack down, the leader goes.' },
      { link: 'falls-uncertainty', note: 'Nobody knows what the next government will do.' },
      { link: 'uncertainty-growth', note: 'Investment and tourism stall while the uncertainty lasts.' },
    ],
    branches: [
      {
        afterStep: 0,
        label: 'The military steps in',
        steps: [
          { link: 'unrest-coup', note: 'The army takes power, claiming to restore order.' },
          { link: 'coup-growth', note: 'Aid is cut and investors stay away.' },
        ],
      },
      {
        afterStep: -1,
        label: 'Through inflation and votes',
        steps: [
          { link: 'food-inflation', note: 'Food prices push up headline inflation.' },
          { link: 'inflation-incumbent', note: 'In a democracy, voters punish the government at the next election.' },
        ],
      },
    ],
    breakers: [
      { label: 'Food subsidies and stocks', text: 'Subsidised staples and grain reserves keep local prices steady, at a cost to the budget.' },
      { label: 'Cash transfers', text: 'Targeted payments to the poorest households soften the blow.' },
      { label: 'Room for peaceful change', text: 'Where governments can be voted out or removed by parliament, anger is channelled into elections rather than the streets.', check: 'removalDifficulty' },
    ],
    outcome: 'growth',
    example: 'arab-spring-2011',
    quiz: {
      caseSlug: 'arab-spring-2011',
      setup: 'In December 2010, with world food prices near record highs, a street vendor in Sidi Bouzid, Tunisia, set himself on fire. Protests spread across the country.',
      question: 'What had happened to President Ben Ali by 14 January 2011?',
      options: ['He crushed the protests and stayed in power', 'He fled to Saudi Arabia', 'He called an early election and won it'],
      answer: 1,
      explanation: 'After 23 years in power he fled on 14 January when the army would not fire on protesters. Egypt\'s Hosni Mubarak was forced out four weeks later.',
    },
  },
  {
    id: 'high-inflation',
    title: 'Inflation above 50%',
    starter: 'inflation',
    trigger: 'Annual inflation passes 50%',
    summary: 'Very high inflation erodes wages and savings month after month. In democracies it usually ends the governing party\'s time in office.',
    steps: [
      { link: 'inflation-wages', note: 'Pay rises lag far behind prices.' },
      { link: 'wages-incumbent', note: 'Households feel poorer and blame the government.' },
      { link: 'incumbent-falls', note: 'The governing party loses the next election, sometimes to an outsider.' },
    ],
    branches: [
      {
        afterStep: -1,
        label: 'The currency spiral',
        steps: [
          { link: 'inflation-currency', note: 'People swap their savings into dollars.' },
          { link: 'currency-inflation', note: 'The weaker currency pushes inflation higher still.' },
        ],
      },
      {
        afterStep: -1,
        label: 'Onto the streets',
        steps: [
          { link: 'inflation-unrest', note: 'Strikes and protests over the cost of living.' },
          { link: 'unrest-falls', note: 'Sustained protests can force the government out.' },
        ],
      },
    ],
    breakers: [
      { label: 'An independent central bank', text: 'A central bank free to raise rates can stop inflation becoming entrenched.', check: 'centralBankIndependence' },
      { label: 'Wage indexation', text: 'Linking wages and pensions to prices protects households, though it can make inflation harder to stop.' },
      { label: 'Regular turnover', text: 'Respected term limits and elections let voters replace the government before anger turns to unrest.', check: 'termLimitIntegrity' },
    ],
    outcome: 'government-falls',
    example: 'argentina-2023',
    quiz: {
      caseSlug: 'argentina-2023',
      setup: 'By late 2023 Argentina\'s inflation was above 140% a year, and the governing coalition\'s candidate was the sitting economy minister, Sergio Massa.',
      question: 'Who won the November 2023 presidential run-off?',
      options: ['Sergio Massa, the economy minister', 'Javier Milei, a libertarian outsider', 'Patricia Bullrich of the established centre-right'],
      answer: 1,
      explanation: 'Milei, who promised to "take a chainsaw" to the state, won with about 56% of the vote. Bullrich had been knocked out in the first round.',
    },
  },
  {
    id: 'sudden-stop',
    title: 'A sudden stop in capital flows',
    starter: 'global-tightening',
    trigger: 'US interest rates rise sharply',
    summary: 'When money that flowed into an emerging economy suddenly flows out, the country can run out of dollars. The classic sequence runs from default to an IMF programme to austerity and unrest.',
    steps: [
      { link: 'tightening-flight', note: 'Investors pull money back to safer, better-paying US assets.' },
      { link: 'flight-reserves', note: 'The central bank spends reserves to defend the currency.' },
      { link: 'reserves-default', note: 'With reserves gone, foreign debts cannot be paid.' },
      { link: 'default-imf', note: 'The government turns to the IMF.' },
      { link: 'imf-austerity', note: 'The loan requires budget cuts.' },
      { link: 'austerity-unrest', note: 'Cuts bring protests and strikes.' },
    ],
    branches: [
      {
        afterStep: 0,
        label: 'Defending the currency with interest rates',
        steps: [
          { link: 'flight-hikes', note: 'The central bank raises rates to make holding the currency worthwhile.' },
          { link: 'hikes-unemployment', note: 'The economy slows and job losses mount.' },
          { link: 'unemployment-incumbent', note: 'Voters punish the government.' },
        ],
      },
    ],
    breakers: [
      { label: 'Large reserves', text: 'Countries that built up reserves after 1997 rode out later sudden stops far better.' },
      { label: 'Capital controls', text: 'Temporary limits on outflows, as Malaysia used in 1998, can buy time.' },
      { label: 'An independent central bank', text: 'Credible monetary policy makes investors less likely to run.', check: 'centralBankIndependence' },
    ],
    outcome: 'unrest',
    example: 'asian-crisis-1997',
    quiz: {
      caseSlug: 'asian-crisis-1997',
      setup: 'By May 1998 the Indonesian rupiah had lost about 80% of its value and the country was under an IMF programme. On 4 May the government raised fuel prices sharply.',
      question: 'What happened in the following three weeks?',
      options: ['Riots and the resignation of President Suharto after 31 years', 'The protests faded once the army deployed', 'A military coup'],
      answer: 0,
      explanation: 'Students occupied parliament and riots killed around a thousand people in Jakarta. Suharto resigned on 21 May 1998.',
    },
  },
  {
    id: 'cb-pressure',
    title: 'A government leans on its central bank',
    starter: 'cb-independence',
    trigger: 'The government overrides the central bank',
    summary: 'When a leader forces the central bank to cut rates or fund the budget, inflation and the currency usually pay the price, and voters eventually feel it.',
    steps: [
      { link: 'cbi-printing', note: 'The central bank cuts rates or lends to the government on command.' },
      { link: 'printing-inflation', note: 'More money chasing the same goods pushes prices up.' },
      { link: 'inflation-wages', note: 'Wages fall behind prices.' },
      { link: 'wages-incumbent', note: 'Living standards fall and support for the government drops.' },
    ],
    branches: [
      {
        afterStep: 1,
        label: 'The currency spiral',
        steps: [
          { link: 'inflation-currency', note: 'Savers flee into dollars and gold.' },
          { link: 'currency-inflation', note: 'The weaker currency feeds inflation further.' },
        ],
      },
    ],
    breakers: [
      { label: 'Legal independence', text: 'A central bank whose governor cannot easily be fired is harder to lean on.', check: 'centralBankIndependence' },
      { label: 'Courts', text: 'Courts that can strike down executive acts can block the removal of central bankers.', check: 'judicialReview' },
      { label: 'Parliamentary oversight', text: 'A legislature that controls the budget limits direct central bank financing.', check: 'legislativeOversight' },
    ],
    outcome: 'incumbent-support',
    example: 'turkey-2021',
    quiz: {
      caseSlug: 'turkey-2021',
      setup: 'In late 2021, with inflation already near 20%, President Erdoğan pressed Turkey\'s central bank to cut its policy rate from 19% to 14%.',
      question: 'What happened to the Turkish lira over 2021 as a whole?',
      options: ['It held steady', 'It lost about 44% of its value against the dollar', 'It strengthened as cheaper credit boosted growth'],
      answer: 1,
      explanation: 'The lira had its worst year in two decades and inflation reached 85% in October 2022. Rates were raised again only after the May 2023 election.',
    },
  },
  {
    id: 'fuel-subsidy',
    title: 'A fuel subsidy is removed',
    starter: 'fuel-subsidy-cut',
    trigger: 'Pump prices double overnight',
    summary: 'Fuel subsidies are costly, but removing them is one of the most common triggers of mass protest. Many reforms are reversed within days.',
    steps: [
      { link: 'subsidy-unrest', note: 'Drivers, traders and commuters take to the streets.' },
      { link: 'unrest-falls', note: 'In some cases the government resigns to calm the protests.' },
      { link: 'falls-uncertainty', note: 'Policy is in limbo while a new government forms.' },
    ],
    branches: [
      {
        afterStep: 0,
        label: 'The U-turn',
        steps: [{ link: 'unrest-subsidy', note: 'The government restores the subsidy to stop the protests.' }],
      },
      {
        afterStep: -1,
        label: 'Inflation',
        steps: [
          { link: 'subsidy-inflation', note: 'Transport and food costs rise.' },
          { link: 'inflation-wages', note: 'Real wages fall.' },
        ],
      },
    ],
    breakers: [
      { label: 'Cash transfers', text: 'Indonesia paired its 2005 and 2014–15 cuts with cash transfers and visible spending on health and education.' },
      { label: 'Good timing', text: 'Cutting subsidies when world oil prices are low keeps the pump price rise small.' },
      { label: 'Limits on emergency powers', text: 'Where emergency powers are bounded, protests are less likely to be met with lethal force.', check: 'emergencyPowers' },
    ],
    outcome: 'policy-uncertainty',
    example: 'kazakhstan-2022',
    quiz: {
      caseSlug: 'kazakhstan-2022',
      setup: 'On 1 January 2022 Kazakhstan lifted its cap on the price of liquefied gas, which many people use as car fuel. The price roughly doubled, and protests began in the oil town of Zhanaozen.',
      question: 'Where did things stand within a week?',
      options: ['The protests fizzled out', 'The government had resigned, the price cap was restored and Russian-led troops had been called in', 'Parliament was dissolved and early elections called'],
      answer: 1,
      explanation: 'More than 200 people died. President Tokayev used the crisis to remove his predecessor Nursultan Nazarbayev from his remaining posts.',
    },
  },
  {
    id: 'sanctions',
    title: 'Sanctions are imposed',
    starter: 'sanctions',
    trigger: 'Major economies impose sweeping sanctions',
    summary: 'Sanctions usually hurt the target\'s economy, but they rarely change its government, and leaders often use them to rally support.',
    steps: [
      { link: 'sanctions-currency', note: 'Investors flee and the currency plunges.' },
      { link: 'currency-inflation', note: 'Imported goods become dearer.' },
      { link: 'inflation-wages', note: 'Real wages fall.' },
      { link: 'wages-incumbent', note: 'Living standards fall, testing support for the government.' },
    ],
    branches: [
      {
        afterStep: -1,
        label: 'Rally round the flag',
        steps: [{ link: 'sanctions-incumbent', note: 'The leader blames foreign enemies and support rises at first.' }],
      },
      {
        afterStep: -1,
        label: 'Slower growth',
        steps: [{ link: 'sanctions-growth', note: 'Lost markets and blocked technology cut output over time.' }],
      },
    ],
    breakers: [
      { label: 'Capital controls', text: 'Russia\'s 2022 controls stopped the rouble\'s fall within weeks.' },
      { label: 'Other buyers', text: 'Commodity exporters can redirect sales to countries that do not apply the sanctions.' },
      { label: 'Reserves out of reach', text: 'Reserves held in gold or friendly countries cannot be frozen.' },
    ],
    outcome: 'incumbent-support',
    example: 'russia-sanctions',
    quiz: {
      caseSlug: 'russia-sanctions',
      setup: 'After Western countries froze about half of Russia\'s foreign reserves in February 2022, the rouble fell to around 120 to the dollar.',
      question: 'Where was the rouble by late June 2022?',
      options: ['Weaker, at around 200 to the dollar', 'Stronger than before the invasion, at around 55', 'Unchanged, at around 120'],
      answer: 1,
      explanation: 'Capital controls, high interest rates and soaring energy export earnings pushed the rouble to its strongest level in years.',
    },
  },
  {
    id: 'coup',
    title: 'A military coup',
    starter: 'coup',
    trigger: 'The military seizes power',
    summary: 'Coups usually bring sanctions and lower growth, and in some cases tip a country into armed conflict.',
    steps: [
      { link: 'coup-sanctions', note: 'Regional bodies suspend the country and Western aid is cut.' },
      { link: 'sanctions-growth', note: 'Trade, aid and investment fall.' },
    ],
    branches: [
      {
        afterStep: -1,
        label: 'Armed resistance',
        steps: [
          { link: 'coup-conflict', note: 'Opponents take up arms when peaceful politics is shut down.' },
          { link: 'conflict-growth', note: 'Fighting destroys lives, property and output.' },
        ],
      },
      {
        afterStep: -1,
        label: 'Investors stay away',
        steps: [{ link: 'coup-growth', note: 'The risk of further coups deters investment.' }],
      },
    ],
    breakers: [
      { label: 'Regional pressure', text: 'Suspension by regional bodies such as ECOWAS or the African Union raises the cost of a coup.' },
      { label: 'Term limits that are respected', text: 'Coups are less common where leaders leave office on time.', check: 'termLimitIntegrity' },
      { label: 'Courts', text: 'Independent courts make it harder to dress a power grab up as legal.', check: 'judicialReview' },
    ],
    outcome: 'growth',
    example: 'arab-spring-2011',
    quiz: {
      setup: 'On 1 February 2021 Myanmar\'s military detained the elected leader Aung San Suu Kyi and took power.',
      question: 'What followed over the next year?',
      options: ['A quick return to civilian rule', 'Mass protests, then armed resistance and civil war, with the economy shrinking by about 18%', 'An economic boom as sanctions were avoided'],
      answer: 1,
      explanation: 'The World Bank estimated an 18% contraction in the 2021 fiscal year. Fighting spread across much of the country.',
    },
  },
  {
    id: 'pandemic',
    title: 'A pandemic',
    starter: 'pandemic',
    trigger: 'A new disease forces lockdowns',
    summary: 'A pandemic hits growth and jobs at once. The political fallout comes later, through unemployment, inflation and anger at how the crisis was handled.',
    steps: [
      { link: 'pandemic-growth', note: 'Lockdowns and fear shut down whole sectors.' },
      { link: 'growth-unemployment', note: 'Jobs are lost where wage support is weak.' },
      { link: 'unemployment-misery', note: 'Economic pain rises.' },
      { link: 'misery-incumbent', note: 'Voters punish the government at the next election.' },
    ],
    branches: [
      {
        afterStep: -1,
        label: 'Delayed unrest',
        steps: [
          { link: 'pandemic-unrest', note: 'Once restrictions ease, pent-up grievances spill over.' },
          { link: 'unrest-growth', note: 'Protests and strikes slow the recovery.' },
        ],
      },
    ],
    breakers: [
      { label: 'Wage support', text: 'Furlough schemes kept unemployment low in much of Europe in 2020–21.' },
      { label: 'Room to borrow', text: 'Governments with low debt and their own currency could spend heavily on support.' },
      { label: 'Limits on emergency powers', text: 'Emergency rules that expire and can be reviewed make lockdowns easier to accept.', check: 'emergencyPowers' },
    ],
    outcome: 'incumbent-support',
    example: 'uk-2022',
    quiz: {
      caseSlug: 'uk-2022',
      setup: 'After the pandemic and the inflation surge that followed, 2024 was the biggest election year in history.',
      question: 'What happened to governing parties in developed democracies that faced voters in 2024?',
      options: ['Nearly all were re-elected', 'Every one of them lost vote share', 'There was no clear pattern'],
      answer: 1,
      explanation: 'A Financial Times analysis found that every governing party in a developed country facing a national election in 2024 lost vote share, the first time this had happened in more than a century of records.',
    },
  },
  {
    id: 'harvest-shock',
    title: 'A drought or harvest failure',
    starter: 'climate-shock',
    trigger: 'A major exporter\'s harvest fails',
    summary: 'A failed harvest in a big exporter can raise food prices worldwide. The link from there to unrest is well established; a direct link from drought to war is disputed.',
    steps: [
      { link: 'climate-food', note: 'Grain prices rise, made worse if exporters ban sales abroad.' },
      { link: 'food-unrest', note: 'Food importers face rising bread prices and protests.' },
      { link: 'unrest-falls', note: 'Where the regime is brittle, protests can bring it down.' },
    ],
    branches: [
      {
        afterStep: -1,
        label: 'Drought and conflict (disputed)',
        steps: [{ link: 'climate-conflict', note: 'Some researchers link drought to armed conflict; many others find the evidence weak.' }],
      },
    ],
    breakers: [
      { label: 'Grain reserves', text: 'Stocks and diverse suppliers soften a shortfall from any one exporter.' },
      { label: 'Foreign reserves', text: 'Countries with dollars to spare can keep importing at higher prices.' },
      { label: 'Room for peaceful change', text: 'Where governments can be removed peacefully, food anger is less likely to topple the state.', check: 'removalDifficulty' },
    ],
    outcome: 'government-falls',
    example: 'arab-spring-2011',
    quiz: {
      caseSlug: 'arab-spring-2011',
      setup: 'In August 2010, after a severe drought, Russia banned wheat exports. World wheat prices surged into 2011.',
      question: 'Which region, home to the world\'s largest wheat importer, saw bread prices feed into uprisings within months?',
      options: ['South-East Asia', 'The Middle East and North Africa', 'Latin America'],
      answer: 1,
      explanation: 'Egypt was the world\'s largest wheat importer. Rising bread prices added to anger over unemployment, corruption and repression across the region.',
    },
  },
];

export const DOMINO_BY_ID: Record<string, Domino> = Object.fromEntries(DOMINOES.map(d => [d.id, d]));
