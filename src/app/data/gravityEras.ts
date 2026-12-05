import {
  CONTINENTS,
  GRAVITY,
  formatKm,
  latestPoint,
  latestShares,
  pctText,
  periodStats,
  placeName,
  pointIn,
  sharesIn,
  trillions,
  type ShareRow,
} from '../lib/gravity';

// Curated narrative for the economic centre of gravity page. Pins mark the
// leading centres of each era; the calculated centre of gravity comes from
// economicGravity.json. Figures that depend on the data are built from it.

export interface GravityEra {
  year: number;
  label: string;
  /** Leading economic centres of the era (the map pin). */
  centres: string;
  lat: number;
  lon: number;
  /** Before 1 CE there are no usable GDP estimates; shares are illustrative only. */
  illustrative?: boolean;
  description: string;
  details: {
    mainCities: string;
    keyTrade: string;
    innovations: string;
    economicSystem: string;
  };
  population?: string;
  keyFigures?: string;
  historicalContext: string;
  /** Year of the computed share row quoted for this era. */
  shareYear?: number;
}

export interface Source {
  text: string;
  url?: string;
  /** Data behind the figures, or history and analysis for further reading. */
  kind: 'data' | 'history';
}

export interface AnalysisPeriod {
  slug: string;
  title: string;
  range: string;
  /** First year with computed data; omitted when the period starts before 1 CE. */
  startYear?: number;
  endYear: number;
  /** Era selected on the map by "Show on map". */
  mapEra: number;
  content: string;
  /** What the period meant for the centre of gravity. */
  impact: string;
  events: { text: string; why: string }[];
  sources: Source[];
}

/**
 * Rough orders of magnitude consistent with Maddison's 1 CE estimate, to
 * show the shape of the ancient world. Not estimates in their own right.
 */
export const ILLUSTRATIVE_SHARES: ShareRow[] = [
  { year: -2000, illustrative: true, Asia: 70, Europe: 9, Americas: 3, Africa: 18, Oceania: 0 },
  { year: -1000, illustrative: true, Asia: 70, Europe: 12, Americas: 3, Africa: 15, Oceania: 0 },
  { year: -500, illustrative: true, Asia: 70, Europe: 16, Americas: 3, Africa: 11, Oceania: 0 },
  { year: -200, illustrative: true, Asia: 71, Europe: 17, Americas: 3, Africa: 9, Oceania: 0 },
];

const share = (year: number, continent: (typeof CONTINENTS)[number]) => {
  const row = sharesIn(year);
  if (!row) throw new Error(`No computed shares for ${year}`);
  return pctText(row[continent]);
};

const LATEST_YEAR = GRAVITY.extendedThrough;
const NOMINAL_YEAR = GRAVITY.latest.nominalYear;
const NOMINAL = GRAVITY.latest.nominalGdpBillionUsd;

const COUNTRY_NAMES: Record<string, string> = {
  USA: 'the United States',
  CHN: 'China',
  DEU: 'Germany',
  JPN: 'Japan',
  IND: 'India',
  GBR: 'the United Kingdom',
};

const nominalRanking = Object.entries(NOMINAL)
  .filter(([code]) => code in COUNTRY_NAMES)
  .sort((a, b) => b[1] - a[1]);

/** The most recent year before 1950 in which Asia's share was at least today's. */
function asiaLastAtThisLevel(): ShareRow | undefined {
  const now = latestShares().Asia;
  return [...GRAVITY.shares].filter(s => s.year < 1950 && s.Asia >= now).pop();
}

export function asiaReturnText(): string {
  const now = latestShares();
  const before = asiaLastAtThisLevel();
  const since = before
    ? `its highest since ${before.year}, when it stood at ${pctText(before.Asia)}`
    : 'its highest in the record';
  return `Asia's share of world output is back to ${pctText(now.Asia)}, ${since}. It remains below the ${share(1700, 'Asia')} of 1700.`;
}

function latestEra(): GravityEra {
  const [first, second] = nominalRanking;
  const others = nominalRanking.slice(2).map(([code]) => COUNTRY_NAMES[code]);
  const point = latestPoint();
  return {
    year: LATEST_YEAR,
    label: `${LATEST_YEAR}`,
    centres: 'East Asia and North America',
    lat: 31.23,
    lon: 121.47,
    description: `Asia now produces ${share(LATEST_YEAR, 'Asia')} of world output on Maddison's purchasing-power basis, against ${share(LATEST_YEAR, 'Americas')} for the Americas and ${share(LATEST_YEAR, 'Europe')} for Europe. China has been the largest economy at purchasing power parity since the mid-2010s, and the calculated centre of gravity has moved back east to near ${point.nearest.place.split(',')[0]}.`,
    details: {
      mainCities: 'Shanghai, Beijing, Shenzhen, Tokyo, New York, San Francisco, London, Mumbai, Singapore, Seoul',
      keyTrade: 'Semiconductors, electric vehicles and batteries, LNG, critical minerals, cloud and AI services, pharmaceuticals',
      innovations: 'Generative AI, mRNA vaccines, grid-scale batteries and cheap solar power, 5G networks',
      economicSystem: 'US market capitalism, Chinese state capitalism, the EU regulatory state, export-led growth across East and Southeast Asia',
    },
    population: '~8.2 billion globally',
    historicalContext: `At market exchange rates the gap is wider than at purchasing power parity: in ${NOMINAL_YEAR} ${COUNTRY_NAMES[first[0]]} produced ${trillions(first[1])} and ${COUNTRY_NAMES[second[0]]} ${trillions(second[1])}, followed by ${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}, out of a world total of ${trillions(NOMINAL.WLD)} (World Bank).`,
    shareYear: LATEST_YEAR,
  };
}

export const GRAVITY_ERAS: GravityEra[] = [
  {
    year: -2000,
    label: '2000 BCE',
    centres: 'Mesopotamia and Egypt',
    lat: 33.22,
    lon: 43.68,
    illustrative: true,
    description: "Mesopotamia and the Nile Valley were the twin engines of the ancient economy. Sumerian and Akkadian city-states built the world's first surplus-based economies, which allowed specialised crafts, administration and long-distance trade across the Fertile Crescent.",
    details: {
      mainCities: 'Ur, Babylon, Nineveh, Memphis (Egypt), Mohenjo-daro (Indus)',
      keyTrade: 'Barley, wool textiles, copper, tin, lapis lazuli, timber from Lebanon',
      innovations: 'Cuneiform accounting tablets, the sexagesimal number system, wheeled carts, bronze metallurgy, canal irrigation',
      economicSystem: 'Temple and palace redistribution, early credit instruments and silver-weight money',
    },
    population: '~27 million (Mesopotamia and Egypt)',
    keyFigures: 'Ur-Nammu, Hammurabi',
    historicalContext: 'The Bronze Age economy linked Mesopotamia, Egypt, the Indus Valley and Anatolia by land and sea. The Code of Hammurabi (c. 1750 BCE) set rules for interest rates, merchant liability and contracts.',
  },
  {
    year: -1000,
    label: '1000 BCE',
    centres: 'Eastern Mediterranean',
    lat: 35.5,
    lon: 33.0,
    illustrative: true,
    description: 'Phoenician city-states led Mediterranean maritime commerce, founding trading posts from Cyprus to Iberia. In China the Zhou dynasty ran an economy built on land grants to a hereditary nobility.',
    details: {
      mainCities: 'Tyre, Sidon, Jerusalem, Athens, Luoyang (Zhou China)',
      keyTrade: 'Tyrian purple dye, cedar wood, glass, olive oil, wine, tin, Baltic amber',
      innovations: 'The Phoenician alphabet (the basis of Greek and Latin script), iron working, bireme galleys',
      economicSystem: 'Maritime city-state trade through networks of colonies, alongside temple economies',
    },
    population: '~50 million globally',
    keyFigures: 'Hiram I of Tyre, the Duke of Zhou',
    historicalContext: 'The Late Bronze Age collapse (c. 1200 BCE) destroyed the Mycenaean and Hittite palace economies and opened the way for Phoenician commerce. Iron replaced bronze, putting metal tools and weapons within wider reach.',
  },
  {
    year: -500,
    label: '500 BCE',
    centres: 'Achaemenid Persia',
    lat: 32.65,
    lon: 51.67,
    illustrative: true,
    description: "The Achaemenid Persian Empire created the largest single economic zone yet seen, from Egypt to the Indus. Greek city-states spread coinage and market exchange, and India's Mahajanapadas built trading cities along the Ganges plain.",
    details: {
      mainCities: 'Persepolis, Susa, Babylon, Athens, Varanasi, Rajagriha',
      keyTrade: 'Spices, precious metals, textiles, incense, grain tribute, Athenian silver',
      innovations: 'Coinage, the Royal Road (Susa to Sardis, about 2,700 km), the Laurium silver mines, qanat irrigation',
      economicSystem: 'Imperial taxation through satrapies, the Greek agora, Indian merchant guilds (shreni)',
    },
    population: '~100 million globally',
    keyFigures: 'Darius I, Pericles, Bimbisara of Magadha',
    historicalContext: 'Darius I issued the gold daric and silver siglos, standardised weights and measures and built roads connecting three continents. Athens paid for its golden age with Laurium silver and tribute from the Delian League.',
  },
  {
    year: -200,
    label: '200 BCE',
    centres: 'India, China and the Mediterranean',
    lat: 35.0,
    lon: 55.0,
    illustrative: true,
    description: 'Three regions held most of the world\'s output: India under the late Maurya Empire, China as the Han succeeded the Qin, and the Mediterranean as Rome rose. Each built tax systems, roads and standard currencies across vast territories.',
    details: {
      mainCities: "Pataliputra, Chang'an, Rome, Alexandria, Carthage",
      keyTrade: 'Indian spices and cotton, Chinese silk, Egyptian grain, Nabataean incense, Mediterranean wine and oil',
      innovations: 'The Arthashastra, Qin standard currency, weights and script, Roman concrete, Archimedean machines',
      economicSystem: 'Mauryan bureaucratic economy, Han state monopolies on salt and iron, Roman tax farming (publicani)',
    },
    population: '~150 million globally',
    keyFigures: 'Kautilya, Qin Shi Huang, Emperor Gaozu of Han, Scipio Africanus',
    historicalContext: "The Arthashastra, attributed to Kautilya, is one of the earliest treatises on statecraft and economic policy, covering taxation, trade regulation and price controls. Rome's defeat of Carthage (146 BCE) opened the western Mediterranean to Roman trade.",
  },
  {
    year: 1,
    label: '1 CE',
    centres: 'Rome, Han China and India',
    lat: 41.9,
    lon: 12.5,
    description: `On Maddison's estimates India produced about a third of world output and Han China about a quarter, with the Roman Empire between a fifth and a quarter. Asia's share was ${share(1, 'Asia')}. Rome's Mediterranean economy reached a peak of integration, with a common currency, banking and commercial law.`,
    details: {
      mainCities: "Rome (pop. ~1 million), Alexandria, Antioch, Chang'an, Luoyang, Taxila",
      keyTrade: 'Roman wine, glass and gold east; Chinese silk west; Indian pepper and textiles, Egyptian grain, Spanish silver',
      innovations: 'The Roman road network (about 80,000 km), aqueducts, concrete, Han paper-making, cast iron',
      economicSystem: 'Roman monetary economy on the denarius standard with bankers (argentarii); Han salt and iron monopolies alongside private merchants',
    },
    population: '~231 million globally (Maddison)',
    keyFigures: 'Augustus, Wang Mang, Pliny the Elder',
    historicalContext: "Maddison put Roman income per person at about $570 (1990 international dollars), a level western Europe did not regain for well over a millennium. Pliny the Elder complained that 50 million sesterces a year drained to India for Eastern luxuries.",
    shareYear: 1,
  },
  {
    year: 500,
    label: '500 CE',
    centres: 'Constantinople and Sasanian Persia',
    lat: 41.01,
    lon: 28.98,
    description: 'After the fall of the western Roman Empire, Constantinople preserved Roman economic institutions and became the richest city in the West. Gupta India and Sasanian Persia remained prosperous while western Europe broke into smaller, more rural economies.',
    details: {
      mainCities: 'Constantinople, Ctesiphon (Sasanian), Pataliputra (Gupta India), Nanjing',
      keyTrade: 'Byzantine silk, Sasanian metalwork, Indian cotton and spices, African gold and ivory',
      innovations: "Justinian's Corpus Juris Civilis, the Indian numeral system with zero, Byzantine silk production",
      economicSystem: 'Byzantine state-regulated guilds and monopolies, Sasanian land taxation, Gupta merchant guilds',
    },
    population: '~210 million globally',
    keyFigures: 'Justinian I, Khosrow I, Aryabhata',
    historicalContext: 'The Byzantine gold solidus kept its weight for centuries and was accepted from Scandinavia to Sri Lanka. Output per person fell in western Europe and northern China as their empires fragmented.',
  },
  {
    year: 750,
    label: '750 CE',
    centres: 'Abbasid Caliphate and Tang China',
    lat: 33.3,
    lon: 44.4,
    description: "The Abbasid Caliphate, which founded Baghdad in 762, and Tang China presided over a golden age of trade, science and finance. Tang Chang'an was among the world's largest cities, and Muslim merchants linked Africa, Europe and the Indian Ocean.",
    details: {
      mainCities: "Chang'an, Damascus, Kufa, Córdoba, Guangzhou, Samarkand, Baghdad (from 762)",
      keyTrade: 'Paper, steel, silk, tea, sugar, enslaved people, trans-Saharan gold, frankincense',
      innovations: 'Cheques (sakk), hawala transfers and mudaraba partnerships; Tang "flying cash" money drafts; the spread of paper-making west',
      economicSystem: 'Abbasid market economy with sophisticated credit; Tang equal-field land system, salt monopoly and Grand Canal trade',
    },
    population: '~220 million globally',
    keyFigures: 'Al-Mansur, Harun al-Rashid, Emperor Xuanzong',
    historicalContext: "The Abbasid revolution (750) moved the Islamic capital from Damascus to Iraq, at the meeting point of Indian Ocean, Central Asian and Mediterranean trade. China's An Lushan rebellion (755) badly damaged the Tang state but not its commerce.",
  },
  {
    year: 1000,
    label: '1000 CE',
    centres: 'Song China and India',
    lat: 34.8,
    lon: 114.3,
    description: `Song China saw what many historians call a proto-industrial revolution: by the late 11th century its iron output may have reached 125,000 tonnes a year, a level Europe matched only around 1700. On Maddison's estimates India produced about 28% of world output and China about 23%; Asia as a whole ${share(1000, 'Asia')}.`,
    details: {
      mainCities: 'Kaifeng, Cairo, Córdoba, Baghdad, Thanjavur (Chola India), Angkor',
      keyTrade: 'Chinese porcelain, silk and tea; Islamic textiles; spices; West African gold; Viking silver and furs',
      innovations: 'Paper money (jiaozi), movable type (Bi Sheng), gunpowder, the magnetic compass at sea, water-powered mills',
      economicSystem: 'Song market economy with paper currency and state monopolies; Islamic waqf endowments and hawala networks',
    },
    population: '~268 million globally (Maddison)',
    keyFigures: 'Emperor Zhenzong, Rajaraja Chola I, Mahmud of Ghazni',
    historicalContext: "The jiaozi, issued by the Song state in Sichuan from 1024, was the world's first government-issued paper money and allowed commerce to expand far beyond the supply of copper coin.",
    shareYear: 1000,
  },
  {
    year: 1200,
    label: '1200 CE',
    centres: 'Southern Song and Mongol Eurasia',
    lat: 30.27,
    lon: 120.16,
    description: 'Southern Song China was the most commercial economy in the world, centred on Hangzhou. Within a few decades the Mongols would build the largest contiguous land empire in history, unifying routes from Korea to Hungary and cutting the cost and risk of overland trade. Italian city-states were rising in Mediterranean finance.',
    details: {
      mainCities: 'Hangzhou (pop. over 1 million), Kaifeng, Venice, Genoa, Cairo, Constantinople, Timbuktu',
      keyTrade: 'Silk, porcelain, spices, horses, precious metals, Italian banking services, West African gold',
      innovations: "Fibonacci's Liber Abaci (1202), the Mongol yam relay system and paiza passes, the commenda contract",
      economicSystem: 'Song paper money and maritime trade; Italian commenda partnerships; later Mongol ortaq merchant partnerships',
    },
    population: '~360–400 million globally',
    keyFigures: 'Genghis Khan, Fibonacci, Enrico Dandolo, Sundiata Keita (founder of Mali, c. 1235)',
    historicalContext: 'The Pax Mongolica (c. 1250–1350) carried more overland trade than any earlier period, and Marco Polo travelled it. The same routes helped spread the Black Death (1346–1353), which killed 30–60% of Europe\'s population and reshaped labour markets.',
  },
  {
    year: 1500,
    label: '1500 CE',
    centres: 'Ming China, Ottoman Empire, Italy',
    lat: 45.44,
    lon: 12.32,
    description: `Ming China and India were roughly equal as the world's largest economies, together about half of world output. The Ottoman Empire controlled the trade routes between East and West, and Italian city-states led European banking. Europe's share was ${share(1500, 'Europe')} and Asia's ${share(1500, 'Asia')}.`,
    details: {
      mainCities: 'Beijing, Vijayanagara, Istanbul, Venice, Florence, Tenochtitlan, Cuzco, Lisbon',
      keyTrade: 'Spices, silk, Venetian glass, Ottoman textiles, Ming porcelain, cacao in Mesoamerica',
      innovations: 'Double-entry bookkeeping (Pacioli, 1494), the printing press, the caravel and ocean navigation',
      economicSystem: 'Italian banking houses, the Ottoman timar land system, Ming silver-based taxation, the first Portuguese maritime empire',
    },
    population: '~438 million globally (Maddison)',
    keyFigures: 'Bayezid II, the Hongzhi Emperor, Luca Pacioli, Vasco da Gama',
    historicalContext: "Columbus's voyage of 1492 and Vasco da Gama's route to India in 1498 opened the Columbian Exchange, which moved crops, diseases, animals and silver between hemispheres and changed every economy it touched.",
    shareYear: 1500,
  },
  {
    year: 1700,
    label: '1700 CE',
    centres: 'Mughal India, Qing China, North-west Europe',
    lat: 51.0,
    lon: 2.0,
    description: "The Dutch Republic and England were the most dynamic economies in the world, with the Amsterdam exchange, the Bank of England and Lloyd's building modern finance. Mughal India and Qing China were still the largest economies by far.",
    details: {
      mainCities: 'Amsterdam, London, Paris, Delhi, Beijing, Edo (pop. ~1 million), Isfahan',
      keyTrade: 'The Atlantic slave trade, sugar, tobacco, spices, Indian cotton textiles, Chinese tea, American silver',
      innovations: 'The Bank of England (1694), stock exchanges, marine insurance, the Newcomen steam engine (1712)',
      economicSystem: 'Mercantilism and chartered companies (VOC, East India Company), the Mughal mansabdari system, Qing tribute trade',
    },
    population: '~603 million globally (Maddison)',
    keyFigures: 'William III, Aurangzeb, the Kangxi Emperor, Isaac Newton (Master of the Mint)',
    historicalContext: `India and China still produced about 47% of world output in 1700, and Asia ${share(1700, 'Asia')}. Historians still debate whether north-west Europe's institutions, prices and science were already setting it apart.`,
    shareYear: 1700,
  },
  {
    year: 1800,
    label: '1800 CE',
    centres: 'Britain and Qing China',
    lat: 51.51,
    lon: -0.13,
    description: "The Industrial Revolution was making Britain the world's first industrial economy, with steam power, factories and canals. Qing China remained the largest economy, but Britain's income per person was pulling away from every rival.",
    details: {
      mainCities: 'London (pop. ~1 million), Beijing, Manchester, Paris, Canton, Calcutta',
      keyTrade: 'British cotton textiles, coal, iron, opium to China, Indian indigo and raw cotton, Caribbean sugar',
      innovations: "Watt's steam engine, the factory system, canals, the cotton gin (1793), Jenner's smallpox vaccine",
      economicSystem: 'British industrial capitalism, French state direction, the Qing Canton system, the young American republic',
    },
    population: '~1 billion globally',
    keyFigures: 'James Watt, Napoleon Bonaparte, the Jiaqing Emperor, Alexander Hamilton',
    historicalContext: `By 1820 China and India still produced about 49% of world output (Maddison), and Asia ${share(1820, 'Asia')}. But British income per person, about $1,700 in 1990 international dollars, was nearly three times China's $600.`,
    shareYear: 1820,
  },
  {
    year: 1900,
    label: '1900 CE',
    centres: 'Britain, Germany and the United States',
    lat: 40.71,
    lon: -74.01,
    description: `The United States had overtaken Britain as the world's largest economy in the 1870s. European empires reached their greatest extent, and the gold standard tied the major economies together. Europe's share of world output was ${share(1900, 'Europe')} and the Americas' ${share(1900, 'Americas')}.`,
    details: {
      mainCities: 'London, New York, Berlin, Paris, Chicago, Tokyo, Calcutta, Buenos Aires',
      keyTrade: 'Steel, oil, rubber, grain, machinery, finance, colonial raw materials',
      innovations: 'Electric power, the internal combustion engine, the telephone, radio, refrigeration, cheap steel',
      economicSystem: 'The gold standard, corporate trusts and cartels, colonial economies, Meiji Japan\'s industrialisation',
    },
    population: '~1.56 billion globally (Maddison)',
    keyFigures: 'J.P. Morgan, Andrew Carnegie, Otto von Bismarck, Emperor Meiji',
    historicalContext: "Western Europe and its offshoots (the US, Canada, Australia and New Zealand) produced about half of world output, against just over a fifth in 1700. India's share fell from about 24% in 1700 to about 9% by 1900. The first globalisation (1870–1914) reached levels of trade, capital flows and migration that took until the late 20th century to regain.",
    shareYear: 1900,
  },
  {
    year: 1950,
    label: '1950 CE',
    centres: 'United States',
    lat: 38.91,
    lon: -77.04,
    description: `After the Second World War the United States produced roughly 45% of world manufacturing. Bretton Woods (1944) made the dollar the world's reserve currency, the Marshall Plan helped rebuild Europe, and decolonisation began. The Americas' share of world output was ${share(1950, 'Americas')}.`,
    details: {
      mainCities: 'New York, Washington, Detroit, London, Moscow, Tokyo',
      keyTrade: 'American manufactures, Middle Eastern oil, Marshall Plan capital, grain, military equipment',
      innovations: 'Nuclear power, jet aircraft, early computers, the transistor (1947), petrochemicals, Green Revolution crops',
      economicSystem: 'Bretton Woods fixed exchange rates, Keynesian demand management, Soviet central planning, European welfare states',
    },
    population: '~2.5 billion globally (Maddison)',
    keyFigures: 'Harry Truman, George Marshall, Jean Monnet, Joseph Stalin',
    historicalContext: 'US income per person, about $9,600 in 1990 international dollars, was roughly double the western European average. The Cold War split the world into rival blocs, and the GATT (1947) began the tariff cuts behind decades of trade-led growth.',
    shareYear: 1950,
  },
  {
    year: 2000,
    label: '2000 CE',
    centres: 'North Atlantic and Japan',
    lat: 42.36,
    lon: -71.06,
    description: "The Washington Consensus promoted open markets and globalisation, the dot-com boom showed technology's growing weight, and the euro was launched. China's entry to the WTO in 2001 would tie it into global supply chains.",
    details: {
      mainCities: 'New York, London, Tokyo, Frankfurt, Silicon Valley, Shanghai',
      keyTrade: 'Financial services, software, semiconductors, pharmaceuticals, oil, the first wave of Chinese manufactured exports',
      innovations: 'The commercial web, mobile phones, GPS, fibre optics, genome sequencing',
      economicSystem: "Market liberalisation, the EU single market and euro, China's socialist market economy, the WTO",
    },
    population: '~6.1 billion globally',
    keyFigures: 'Alan Greenspan, Jiang Zemin, Tony Blair, Bill Gates',
    historicalContext: `The United States produced about a fifth of world output at purchasing power parity. China's share had roughly tripled since 1978, and India had been liberalising since its 1991 crisis. Asia's share was already back to ${share(2000, 'Asia')}.`,
    shareYear: 2000,
  },
  latestEra(),
];

const MADDISON_2010: Source = {
  text: 'Maddison, A. (2010). Historical Statistics of the World Economy: 1–2008 AD. Groningen Growth and Development Centre.',
  url: 'https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-database-2010',
  kind: 'data',
};
const MPD_2023: Source = {
  text: 'Bolt, J. and van Zanden, J. L. (2024). Maddison-style estimates of the evolution of the world economy: a new 2023 update. Journal of Economic Surveys.',
  url: 'https://doi.org/10.1111/joes.12618',
  kind: 'data',
};
const WDI: Source = {
  text: 'World Bank. World Development Indicators: real GDP growth (NY.GDP.MKTP.KD.ZG).',
  url: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG',
  kind: 'data',
};
const reading = (text: string, url?: string): Source => ({ text, url, kind: 'history' });

const km = (a: number, b: number) => formatKm(periodStats(a, b).km!);
const dir = (a: number, b: number) => periodStats(a, b).direction!;
const near = (year: number) => placeName(pointIn(year)!.nearest.place);
const westmost = GRAVITY.centroid.filter(p => p.year >= 1820).reduce((a, b) => (b.lon < a.lon ? b : a));
const atlanticShare = (year: number) => pctText(sharesIn(year)!.Europe + sharesIn(year)!.Americas);

export function historyTakeaways(): string[] {
  const now = latestShares();
  return [
    `For most of the last 2,000 years Asia produced most of the world's output: ${share(1, 'Asia')} in 1 CE and still ${share(1820, 'Asia')} in 1820. The centre of gravity sat in Central Asia.`,
    `Industrialisation in Europe and North America pulled it ${km(1820, westmost.year)} ${dir(1820, westmost.year)} between 1820 and ${westmost.year}, to near ${near(westmost.year)}.`,
    `From the 1950s to 1980 it stayed over the Norwegian Sea and the Arctic, while Europe and the Americas together produced ${atlanticShare(1950)} of world output in 1950 and ${atlanticShare(1980)} in 1980.`,
    `Since 1980 it has moved ${km(1980, LATEST_YEAR)} ${dir(1980, LATEST_YEAR)} as China, India and the rest of Asia grew. Asia's share is now ${pctText(now.Asia)}.`,
    `Asia is still below its ${share(1700, 'Asia')} share of 1700. Growth in India, Southeast Asia and Africa would pull the centre south as well as east.`,
  ];
}

export const ANALYSIS_PERIODS: AnalysisPeriod[] = [
  {
    slug: 'ancient-world',
    title: 'The ancient world',
    range: '3000 BCE–1 CE',
    endYear: 1,
    mapEra: -500,
    content: `There are no GDP estimates before 1 CE, only an outline of where people and cities were. The first economies grew in river valleys, in Mesopotamia, Egypt, the Indus and the Yellow River, where irrigated farming fed cities, temples and specialist crafts. After the Late Bronze Age collapse around 1200 BCE, iron working and Phoenician shipping spread trade across the Mediterranean, and coinage, first struck in Lydia, made exchange easier from Greece to Persia and later to India and China. Empires then joined these regions together: the Achaemenid Persians from Egypt to the Indus, the Maurya across most of the Indian subcontinent, the Qin and Han in China, and Rome around the Mediterranean. By 1 CE Maddison's first estimates show India and China as the two largest economies and Asia producing ${share(1, 'Asia')} of world output. Estimates of the Roman Empire's share vary widely, from about a fifth to a quarter.`,
    impact: `The first centre of gravity that can be calculated, for 1 CE, lies near ${near(1)}: the balance point between the Mediterranean, India and China.`,
    events: [
      { text: 'c. 3100 BCE: Egypt is unified', why: 'The first large territorial state able to tax and organise labour across a whole region.' },
      { text: 'c. 2600–1900 BCE: Indus cities use standard weights across a wide area', why: 'Evidence of integrated long-distance trade far from Mesopotamia.' },
      { text: 'c. 1200 BCE: The Late Bronze Age collapse', why: 'Palace economies fall, and iron, cheaper and more widely available than bronze, spreads.' },
      { text: 'c. 630–600 BCE: Lydia strikes the first coins', why: 'Portable, standard money lowers the cost of trade.' },
      { text: '334–323 BCE: Alexander\'s conquests', why: 'Greek coinage and markets spread from Egypt to Afghanistan.' },
      { text: '221 BCE: Qin unifies China', why: 'One currency, one set of weights and one script for the most populous region on Earth.' },
      { text: '27 BCE: Augustus founds the Principate', why: 'Two centuries of peace allow the Mediterranean to trade as one market.' },
    ],
    sources: [
      MADDISON_2010,
      reading('Scheidel, W. and Friesen, S. J. (2009). The Size of the Economy and the Distribution of Income in the Roman Empire. Journal of Roman Studies, 99.', 'https://doi.org/10.3815/007543509789745223'),
      reading('Scheidel, W., Morris, I. and Saller, R. (eds) (2007). The Cambridge Economic History of the Greco-Roman World. Cambridge University Press.'),
      reading('Van De Mieroop, M. (1999). The Ancient Mesopotamian City. Oxford University Press.'),
      reading('Thapar, R. (2002). Early India: From the Origins to AD 1300. Allen Lane.'),
    ],
  },
  {
    slug: 'rome-han-to-song',
    title: 'From Rome and Han to the Song',
    range: '1–1000 CE',
    startYear: 1,
    endYear: 1000,
    mapEra: 750,
    content: `Over the first millennium the world economy grew slowly and its centre barely moved: Asia produced ${share(1, 'Asia')} of output in 1 CE and ${share(1000, 'Asia')} in 1000. Beneath that stability there was great change. The western Roman Empire broke up in the fifth century and output per person fell across western Europe, while Constantinople kept Roman law, coinage and trade going. In India the Gupta empire (c. 320–550) presided over a classical age of science, including the decimal numerals with zero. Aksum, in today's Ethiopia and Eritrea, minted its own coins and traded across the Red Sea. From the seventh century the Islamic caliphates created a single trading zone from Spain to Central Asia, and Tang China reunited the world's most populous region. Africa's estimated share rose from ${share(1, 'Africa')} to ${share(1000, 'Africa')}; Maddison's African figures rest largely on population, which grew faster south of the Sahara than elsewhere.`,
    impact: `The centre moved only ${km(1, 1000)} in a thousand years, staying near ${near(1000)}: decline in the western Mediterranean was offset by growth in China, India and the caliphates.`,
    events: [
      { text: '330: Constantine founds Constantinople', why: 'The eastern empire keeps Roman coinage and trade going for centuries after the west falls.' },
      { text: 'c. 320–550: The Gupta empire in India', why: 'Decimal numerals with zero, later carried west by Arab scholars, transform calculation and accounting.' },
      { text: 'c. 350–600: Aksum at its height', why: 'Coins and Red Sea trade bring north-east Africa into the Indian Ocean system.' },
      { text: '476: The last western Roman emperor is deposed', why: 'Western Europe fragments and output per person falls.' },
      { text: '618–907: Tang China; the Grand Canal links south and north', why: 'Rice from the south feeds the northern capitals and internal trade grows.' },
      { text: '661–750: The Umayyad Caliphate', why: 'One trading zone stretches from Spain to Central Asia.' },
      { text: 'c. 800: Viking traders reach the Islamic world along the Volga', why: 'Silver dirhams flow north, linking the Baltic to the Middle East.' },
    ],
    sources: [
      MADDISON_2010,
      reading('Wickham, C. (2005). Framing the Early Middle Ages: Europe and the Mediterranean, 400–800. Oxford University Press.'),
      reading('Munro-Hay, S. (1991). Aksum: An African Civilisation of Late Antiquity. Edinburgh University Press.'),
      reading('Hansen, V. (2012). The Silk Road: A New History. Oxford University Press.'),
      reading('Thapar, R. (2002). Early India: From the Origins to AD 1300. Allen Lane.'),
    ],
  },
  {
    slug: 'medieval-commerce',
    title: 'Medieval commerce',
    range: '1000–1500',
    startYear: 1000,
    endYear: 1500,
    mapEra: 1200,
    content: `Between 1000 and 1500 Europe's share of world output rose from ${share(1000, 'Europe')} to ${share(1500, 'Europe')} as its population and towns grew. Song China was the most commercial economy in the world, with paper money, booming sea trade and a large iron industry; output may have reached 125,000 tonnes a year by the late 11th century, though that is an upper estimate and others are lower. Even so, Broadberry, Guan and Li find that Chinese income per person peaked under the Northern Song and had fallen behind Italy's by about 1300. In southern India the Chola kingdom sent fleets against Srivijaya, the Sumatran power that controlled the Strait of Malacca, and Majapahit later dominated the Indonesian islands. In West Africa, Ghana and then Mali grew rich on trans-Saharan gold, while Great Zimbabwe and the Swahili city-states exported gold and ivory across the Indian Ocean. In the Americas, after the decline of the Classic Maya cities, the Aztec and Inca states of the 15th century organised millions of people without iron tools, draught animals or money. Italian city-states developed bills of exchange, public debt and banking, the Hanseatic League ran northern European trade, and the Mongol conquests briefly joined Eurasian trade routes before the Black Death cut populations across the continent.`,
    impact: `Europe's growth pulled the centre ${km(1000, 1500)} ${dir(1000, 1500)}, from near ${near(1000)} to near ${near(1500)}, but Asia still produced ${share(1500, 'Asia')} of world output in 1500.`,
    events: [
      { text: 'c. 1025: Chola fleets attack Srivijaya', why: 'A contest for the Strait of Malacca, the chokepoint of Asian sea trade.' },
      { text: '1100s: The Champagne fairs', why: 'They become the hub of European long-distance trade and credit.' },
      { text: '1206–1260s: The Mongol conquests', why: 'Much of Eurasia under one rule cuts the cost and risk of overland trade.' },
      { text: 'c. 1250–1450: Great Zimbabwe and the Swahili coast at their height', why: 'Southern African gold and ivory reach markets across the Indian Ocean.' },
      { text: '1324: Mansa Musa\'s pilgrimage to Mecca', why: "It displays Mali's gold to the Mediterranean world; accounts of its effect on Cairo's gold price vary." },
      { text: '1347–1351: The Black Death reaches Europe', why: 'Labour shortages raise real wages where the plague struck hardest.' },
      { text: '1430s: The Aztec Triple Alliance forms and Inca expansion begins under Pachacuti', why: 'The largest states in the Americas before European contact.' },
    ],
    sources: [
      MADDISON_2010,
      { text: 'Broadberry, S., Guan, H. and Li, D. D. (2018). China, Europe, and the Great Divergence: A Study in Historical National Accounting, 980–1850. Journal of Economic History, 78(4).', url: 'https://doi.org/10.1017/S0022050718000529', kind: 'data' },
      reading('Abu-Lughod, J. (1989). Before European Hegemony: The World System A.D. 1250–1350. Oxford University Press.'),
      reading('Chaudhuri, K. N. (1985). Trade and Civilisation in the Indian Ocean. Cambridge University Press.'),
      reading('Fauvelle, F.-X. (2018). The Golden Rhinoceros: Histories of the African Middle Ages. Princeton University Press.'),
      reading('Mann, C. C. (2005). 1491: New Revelations of the Americas Before Columbus. Knopf.'),
    ],
  },
  {
    slug: 'early-modern',
    title: 'Early modern',
    range: '1500–1820',
    startYear: 1500,
    endYear: 1820,
    mapEra: 1700,
    content: `From 1500 to 1820 Europe's share rose from ${share(1500, 'Europe')} to ${share(1820, 'Europe')} and Asia's fell from ${share(1500, 'Asia')} to ${share(1820, 'Asia')}. (The 1500 figures come from Maddison's 2010 estimates and the 1820 figures from the 2023 database, so the comparison is approximate.) The Columbian Exchange moved crops, animals and diseases between hemispheres; epidemics killed a large part of the Americas' population, though estimates vary widely, and American silver flowed through Europe and Manila into China, whose taxes were paid in silver. Mughal India at its height, around 1600–1700, was among the largest economies in the world, and its cotton cloth sold from West Africa to Japan. Tokugawa Japan (from 1603) enjoyed two centuries of peace, rising farm output and growing cities, with Edo among the largest in the world. In Europe the Dutch Republic and then Britain built joint-stock companies, stock markets and central banking, and the Atlantic economy ran on sugar, tobacco and the forced transport of more than 12 million enslaved Africans.`,
    impact: `The centre moved ${km(1500, 1820)} ${dir(1500, 1820)} as Europe grew, to near ${near(1820)}. The decisive break came only after 1820; whether north-west Europe was already richer per person by 1700 is the heart of the Great Divergence debate.`,
    events: [
      { text: '1492: Columbus reaches the Caribbean', why: 'The Columbian Exchange begins, and with it the conquest of the Americas.' },
      { text: '1545: Silver is found at Potosí', why: "For a century one of the largest sources of the world's silver, though estimates of its share vary." },
      { text: '1571: Manila becomes a Spanish trading port', why: 'American silver now reaches China directly across the Pacific.' },
      { text: '1602: The Dutch East India Company', why: 'The first permanent joint-stock company with tradeable shares.' },
      { text: '1603: The Tokugawa shogunate', why: 'Two centuries of peace and commercial growth in Japan.' },
      { text: 'c. 1600–1700: Mughal India at its height', why: 'Indian cotton cloth is sold across Asia, Africa and Europe.' },
      { text: '1694: The Bank of England', why: 'Cheap government borrowing helps Britain pay for its wars and empire.' },
    ],
    sources: [
      MADDISON_2010,
      MPD_2023,
      reading('Pomeranz, K. (2000). The Great Divergence: China, Europe, and the Making of the Modern World Economy. Princeton University Press.'),
      reading('Broadberry, S. and Gupta, B. (2006). The early modern great divergence: wages, prices and economic development in Europe and Asia, 1500–1800. Economic History Review, 59(1).'),
      reading('Parthasarathi, P. (2011). Why Europe Grew Rich and Asia Did Not. Cambridge University Press.'),
      reading('Reid, A. (1993). Southeast Asia in the Age of Commerce, 1450–1680, Volume 2. Yale University Press.'),
    ],
  },
  {
    slug: 'industrialisation-and-empire',
    title: 'Industrialisation and empire',
    range: '1820–1900',
    startYear: 1820,
    endYear: 1900,
    mapEra: 1900,
    content: `This period moved the centre further than any before it: ${km(1820, 1900)} ${dir(1820, 1900)} in 80 years. Asia's share almost halved, from ${share(1820, 'Asia')} to ${share(1900, 'Asia')}, while the Americas' rose from ${share(1820, 'Americas')} to ${share(1900, 'Americas')}. Steam power, railways and the telegraph spread from Britain to western Europe and the United States, which overtook Britain as the largest economy in the 1870s. Machine-made British cloth undercut Indian hand weavers, and India's share of world output kept falling. China lost two Opium Wars and was devastated by the Taiping rebellion (1850–1864), one of the deadliest conflicts in history. Japan was the exception in Asia: after the Meiji restoration of 1868 it built railways, factories and a modern state. European powers partitioned almost all of Africa after the Berlin Conference of 1884–85, and steamships, the Suez Canal and the gold standard tied the world into its first global economy.`,
    impact: `Industrialisation in western Europe and North America, and stagnation in China and India, pulled the centre from near ${near(1820)} to near ${near(1900)}.`,
    events: [
      { text: '1825: The Stockton and Darlington Railway opens', why: 'Railways go on to slash the cost of moving goods over land.' },
      { text: '1839–1842: The first Opium War', why: 'China is forced to open to British trade on unequal terms.' },
      { text: '1850–1864: The Taiping rebellion', why: "It devastates China's richest provinces." },
      { text: '1868: The Meiji restoration', why: "Japan begins Asia's first industrialisation." },
      { text: '1869: The Suez Canal opens', why: 'The sea route from London to Bombay is cut by about 40%.' },
      { text: '1870s: The United States overtakes Britain', why: 'It becomes the largest economy in the world.' },
      { text: '1884–1885: The Berlin Conference', why: "It sets the rules for Europe's partition of Africa." },
    ],
    sources: [
      MPD_2023,
      reading('Allen, R. C. (2009). The British Industrial Revolution in Global Perspective. Cambridge University Press.'),
      reading('Findlay, R. and O\'Rourke, K. H. (2007). Power and Plenty: Trade, War, and the World Economy in the Second Millennium. Princeton University Press.'),
      reading('Roy, T. (2020). The Economic History of India, 1857–2010 (4th ed.). Oxford University Press.'),
    ],
  },
  {
    slug: 'wars-and-the-american-century',
    title: 'Wars, depression and the American century',
    range: '1900–1950',
    startYear: 1900,
    endYear: 1950,
    mapEra: 1950,
    content: `Two world wars and the Great Depression moved economic weight across the Atlantic. Between 1900 and 1950 the Americas' share rose from ${share(1900, 'Americas')} to ${share(1950, 'Americas')}, Europe's fell from ${share(1900, 'Europe')} to ${share(1950, 'Europe')} and Asia's from ${share(1900, 'Asia')} to ${share(1950, 'Asia')}. The First World War ended the first globalisation. The gold standard was restored in the 1920s and then helped spread the Depression, which hit trade hardest of all. The Soviet Union industrialised by force under Stalin's five-year plans. The Second World War destroyed much of the capital of Europe, Japan and China, while US output grew by well over half. China endured invasion and civil war until 1949, and India and Indonesia won independence in 1947 and 1949.`,
    impact: `War and depression in Europe and Asia, and growth in the United States, carried the centre ${km(1900, 1950)} ${dir(1900, 1950)}. In ${westmost.year} it reached its furthest west, near ${near(westmost.year)}.`,
    events: [
      { text: '1914–1918: The First World War', why: 'It ends the first era of globalisation.' },
      { text: '1928: The Soviet Union\'s first five-year plan', why: 'Forced industrialisation under central planning.' },
      { text: '1929–1933: The Great Depression', why: 'World trade collapses and countries abandon gold.' },
      { text: '1930: The US Smoot–Hawley tariff', why: 'Retaliation follows and trade shrinks further.' },
      { text: '1939–1945: The Second World War', why: "Much of Europe's and East Asia's capital is destroyed." },
      { text: '1944: Bretton Woods', why: 'The IMF, the World Bank and fixed exchange rates around the dollar.' },
      { text: '1947–1949: Independence for India and Indonesia; the People\'s Republic of China', why: 'New states set out on their own development paths.' },
    ],
    sources: [
      MPD_2023,
      reading('Eichengreen, B. (1992). Golden Fetters: The Gold Standard and the Great Depression, 1919–1939. Oxford University Press.'),
      reading('Harrison, M. (ed.) (1998). The Economics of World War II: Six Great Powers in International Comparison. Cambridge University Press.'),
      reading('Maddison, A. (2001). The World Economy: A Millennial Perspective. OECD.'),
    ],
  },
  {
    slug: 'recovery-and-asian-tigers',
    title: 'Recovery, Japan and the Asian Tigers',
    range: '1950–1980',
    startYear: 1950,
    endYear: 1980,
    mapEra: 1950,
    content: `For much of the world the post-war decades were the fastest-growing in history. Western Europe rebuilt, and Japan grew by around 9% a year from the mid-1950s to 1973. South Korea, Taiwan, Hong Kong and Singapore followed with export-led industrialisation. Asia's share rose from ${share(1950, 'Asia')} to ${share(1980, 'Asia')}, while the Americas' slipped from ${share(1950, 'Americas')} to ${share(1980, 'Americas')}. China, by contrast, lost tens of millions of lives in the famine of 1959–1961 and grew slowly under central planning, and India's growth averaged about 3.5% a year. The oil shocks of 1973 and 1979 ended the post-war boom in the West and shifted income towards oil exporters.`,
    impact: `Japan's rise began to pull the centre ${dir(1950, 1980)}, towards Asia, even before China's reforms, but with Europe and the Americas still producing ${atlanticShare(1980)} of world output in 1980 it stayed over the North Atlantic, near ${near(1980)}.`,
    events: [
      { text: '1948–1952: The Marshall Plan', why: 'US aid supports European recovery.' },
      { text: '1955–1973: Japan\'s high-growth era', why: 'Growth of around 9% a year makes Japan the second-largest market economy.' },
      { text: '1957: The Treaty of Rome', why: 'The European Economic Community creates a common market.' },
      { text: '1959–1961: The famine of the Great Leap Forward', why: "Tens of millions die and China's growth stalls." },
      { text: '1960s: South Korea and Taiwan turn to exports', why: 'Export-led industrialisation becomes a model for developing economies.' },
      { text: '1971: Nixon ends dollar-gold convertibility', why: 'The Bretton Woods system of fixed exchange rates breaks down.' },
      { text: '1973 and 1979: The oil shocks', why: 'The post-war boom ends in the West.' },
    ],
    sources: [
      MPD_2023,
      reading('World Bank (1993). The East Asian Miracle: Economic Growth and Public Policy. Oxford University Press.'),
      reading('Eichengreen, B. (2007). The European Economy since 1945. Princeton University Press.'),
      reading('Dikötter, F. (2010). Mao\'s Great Famine. Bloomsbury.'),
    ],
  },
  {
    slug: 'asias-return',
    title: "Asia's return",
    range: `1980–${LATEST_YEAR}`,
    startYear: 1980,
    endYear: LATEST_YEAR,
    mapEra: LATEST_YEAR,
    content: `Since 1980 Asia's share of world output has roughly doubled, from ${share(1980, 'Asia')} to ${share(LATEST_YEAR, 'Asia')}. China's reforms from 1978 opened the economy to markets and foreign investment, and its entry to the WTO in 2001 put it at the centre of global manufacturing. India liberalised after its 1991 balance-of-payments crisis, and Southeast Asian economies such as Indonesia, Thailand, Malaysia and Vietnam grew on exports and investment despite the 1997–98 Asian financial crisis. Europe's share fell from ${share(1980, 'Europe')} to ${share(LATEST_YEAR, 'Europe')}, partly because of the collapse of the Soviet economy in the 1990s. Africa's share stopped falling and edged up from ${share(1980, 'Africa')} to ${share(LATEST_YEAR, 'Africa')}, helped by a commodity boom and faster growth after 2000.`,
    impact: `The centre has moved ${km(1980, LATEST_YEAR)} ${dir(1980, LATEST_YEAR)}, from near ${near(1980)} to near ${near(LATEST_YEAR)}. ${asiaReturnText()}`,
    events: [
      { text: "1978: Deng Xiaoping's reforms begin", why: 'China opens to markets and foreign investment.' },
      { text: '1991: The Soviet Union dissolves; India liberalises', why: 'Output collapses across the former Soviet Union while India speeds up.' },
      { text: '1997–1998: The Asian financial crisis', why: 'A sharp but temporary setback for Southeast Asia and South Korea.' },
      { text: '2001: China joins the WTO', why: 'It becomes the centre of global manufacturing supply chains.' },
      { text: '2008–2009: The global financial crisis', why: 'It hits the United States and Europe far harder than most of Asia.' },
      { text: 'Mid-2010s: China overtakes the United States at purchasing power parity', why: 'The year depends on the source and the price survey used.' },
      { text: '2020: The COVID-19 pandemic', why: 'World output falls by about 3% before recovering.' },
    ],
    sources: [
      MPD_2023,
      WDI,
      reading('Baldwin, R. (2016). The Great Convergence: Information Technology and the New Globalization. Harvard University Press.'),
      reading('Naughton, B. (2018). The Chinese Economy: Adaptation and Growth (2nd ed.). MIT Press.'),
      reading("Quah, D. (2011). The Global Economy's Shifting Centre of Gravity. Global Policy, 2(1).", 'https://doi.org/10.1111/j.1758-5899.2010.00066.x'),
    ],
  },
];
