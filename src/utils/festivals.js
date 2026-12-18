/**
 * Pre-added national, cultural, and global festival events for OneDesk Calendar.
 * Generated dynamically for fixed annual dates + Easter/Good Friday alongside
 * curated lunar festival dates for 2026–2027.
 */

const FIXED_ANNUAL_FESTIVALS = [
  { month: 1, day: 1, title: "New Year's Day", description: 'First day of the calendar year.' },
  { month: 1, day: 13, title: 'Lohri', description: 'Traditional winter harvest and bonfire festival.' },
  { month: 1, day: 26, title: 'Republic Day', description: 'National Republic Day observance.' },
  { month: 2, day: 14, title: "Valentine's Day", description: 'Day celebrating love and appreciation.' },
  { month: 3, day: 8, title: "International Women's Day", description: 'Global day celebrating women and achievements.' },
  { month: 4, day: 14, title: 'Baisakhi / Vishu', description: 'Traditional spring harvest and solar New Year celebration.' },
  { month: 4, day: 22, title: 'Earth Day', description: 'Annual celebration supporting environmental awareness.' },
  { month: 8, day: 15, title: 'Independence Day', description: 'National Independence Day celebration.' },
  { month: 9, day: 5, title: "Teachers' Day", description: 'Day honoring educators and mentors.' },
  { month: 10, day: 2, title: 'Gandhi Jayanti', description: 'National observance honoring Mahatma Gandhi.' },
  { month: 10, day: 31, title: 'Halloween', description: 'Evening celebration of costumes and autumn traditions.' },
  { month: 11, day: 14, title: "Children's Day", description: 'Celebration dedicated to children and education.' },
  { month: 12, day: 21, title: 'Winter Solstice', description: 'Shortest day and longest night of the year in the Northern Hemisphere.' },
  { month: 12, day: 24, title: 'Christmas Eve', description: 'Evening before Christmas Day.' },
  { month: 12, day: 25, title: 'Christmas Day', description: 'Annual festival celebrating Christmas.' },
  { month: 12, day: 31, title: "New Year's Eve", description: 'Final evening of the calendar year.' },
];

const LUNAR_FESTIVALS_BY_YEAR = {
  2026: [
    { date: '2026-01-14', title: 'Makar Sankranti / Pongal', description: 'Harvest festival marking the sun transition into Capricorn.' },
    { date: '2026-01-23', title: 'Vasant Panchami', description: 'Spring festival dedicated to Saraswati, learning, and arts.' },
    { date: '2026-02-15', title: 'Maha Shivaratri', description: 'Sacred night dedicated to Shiva.' },
    { date: '2026-03-03', title: 'Holika Dahan', description: 'Traditional bonfire evening ahead of Holi.' },
    { date: '2026-03-04', title: 'Holi', description: 'Festival of colors celebrating spring and joy.' },
    { date: '2026-03-21', title: 'Eid al-Fitr', description: 'Celebration marking the end of Ramadan (subject to moon sighting).' },
    { date: '2026-03-26', title: 'Ram Navami', description: 'Spring festival celebrating the birth of Rama.' },
    { date: '2026-03-31', title: 'Mahavir Jayanti', description: 'Celebration honoring the birth of Mahavira.' },
    { date: '2026-05-01', title: 'Buddha Purnima', description: 'Celebration of the birth and enlightenment of Gautama Buddha.' },
    { date: '2026-05-27', title: 'Eid al-Adha (Bakrid)', description: 'Festival of sacrifice and sharing (subject to moon sighting).' },
    { date: '2026-08-28', title: 'Raksha Bandhan', description: 'Festival celebrating the bond between siblings.' },
    { date: '2026-09-04', title: 'Krishna Janmashtami', description: 'Celebration of the birth of Krishna.' },
    { date: '2026-09-14', title: 'Ganesh Chaturthi', description: 'Festival celebrating the arrival of Ganesha.' },
    { date: '2026-10-11', title: 'Sharad Navratri Begins', description: 'Opening day of nine-night autumn Navratri festivities.' },
    { date: '2026-10-19', title: 'Maha Ashtami / Maha Navami', description: 'Culminating days of Durga Puja and Navratri.' },
    { date: '2026-10-20', title: 'Dussehra (Vijayadashami)', description: 'Festival celebrating the triumph of good over evil.' },
    { date: '2026-10-29', title: 'Karva Chauth', description: 'Traditional autumn moonrise festival.' },
    { date: '2026-11-06', title: 'Dhanteras', description: 'Opening day of the Diwali festive week.' },
    { date: '2026-11-08', title: 'Diwali (Deepavali)', description: 'Festival of lights celebrating prosperity and brightness.' },
    { date: '2026-11-10', title: 'Govardhan Puja', description: 'Festive celebration following Diwali.' },
    { date: '2026-11-11', title: 'Bhai Dooj', description: 'Closing day of the Diwali festive week celebrating siblings.' },
    { date: '2026-11-15', title: 'Chhath Puja', description: 'Ancient Vedic sun worship and gratitude festival.' },
    { date: '2026-11-24', title: 'Guru Nanak Jayanti', description: 'Celebration of the birth of Guru Nanak Dev Ji.' },
  ],
  2027: [
    { date: '2027-01-15', title: 'Makar Sankranti / Pongal', description: 'Harvest festival marking the sun transition into Capricorn.' },
    { date: '2027-03-06', title: 'Maha Shivaratri', description: 'Sacred night dedicated to Shiva.' },
    { date: '2027-03-10', title: 'Eid al-Fitr', description: 'Celebration marking the end of Ramadan (subject to moon sighting).' },
    { date: '2027-03-21', title: 'Holika Dahan', description: 'Traditional bonfire evening ahead of Holi.' },
    { date: '2027-03-22', title: 'Holi', description: 'Festival of colors celebrating spring and joy.' },
    { date: '2027-04-15', title: 'Ram Navami', description: 'Spring festival celebrating the birth of Rama.' },
    { date: '2027-04-19', title: 'Mahavir Jayanti', description: 'Celebration honoring the birth of Mahavira.' },
    { date: '2027-05-17', title: 'Eid al-Adha (Bakrid)', description: 'Festival of sacrifice and sharing (subject to moon sighting).' },
    { date: '2027-05-20', title: 'Buddha Purnima', description: 'Celebration of the birth and enlightenment of Gautama Buddha.' },
    { date: '2027-06-16', title: 'Muharram', description: 'Islamic New Year observance (subject to moon sighting).' },
    { date: '2027-08-15', title: 'Milad-un-Nabi', description: 'Observance honoring Prophet Muhammad (subject to moon sighting).' },
    { date: '2027-08-17', title: 'Raksha Bandhan', description: 'Festival celebrating the bond between siblings.' },
    { date: '2027-08-25', title: 'Krishna Janmashtami', description: 'Celebration of the birth of Krishna.' },
    { date: '2027-09-04', title: 'Ganesh Chaturthi', description: 'Festival celebrating the arrival of Ganesha.' },
    { date: '2027-09-12', title: 'Onam (Thiruvonam)', description: 'Traditional harvest festival of Kerala.' },
    { date: '2027-10-09', title: 'Dussehra (Vijayadashami)', description: 'Festival celebrating the triumph of good over evil.' },
    { date: '2027-10-27', title: 'Dhanteras', description: 'Opening day of the Diwali festive week.' },
    { date: '2027-10-29', title: 'Diwali (Deepavali)', description: 'Festival of lights celebrating prosperity and brightness.' },
    { date: '2027-10-31', title: 'Bhai Dooj', description: 'Closing day of the Diwali festive week celebrating siblings.' },
    { date: '2027-11-04', title: 'Chhath Puja', description: 'Ancient Vedic sun worship and gratitude festival.' },
    { date: '2027-11-14', title: 'Guru Nanak Jayanti', description: 'Celebration of the birth of Guru Nanak Dev Ji.' },
  ],
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIsoDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Gregorian Easter Sunday via Meeus/Jones/Butcher algorithm.
 */
function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Returns built-in festival items formatted for OneDesk Calendar for the supplied years.
 */
export function getFestivalEvents(years = [2026, 2027]) {
  const uniqueYears = [...new Set(years.filter((y) => Number.isInteger(y)))].sort((a, b) => a - b);
  const results = [];

  uniqueYears.forEach((year) => {
    FIXED_ANNUAL_FESTIVALS.forEach((item) => {
      const date = toIsoDate(year, item.month, item.day);
      results.push({
        id: `festival-${date}-${slugify(item.title)}`,
        title: item.title,
        date,
        time: '',
        category: 'festival',
        description: item.description,
        isTask: false,
        isFestival: true,
      });
    });

    const easter = getEasterSunday(year);
    const goodFriday = new Date(easter);
    goodFriday.setDate(easter.getDate() - 2);

    const gfIso = toIsoDate(goodFriday.getFullYear(), goodFriday.getMonth() + 1, goodFriday.getDate());
    const eaIso = toIsoDate(easter.getFullYear(), easter.getMonth() + 1, easter.getDate());

    results.push({
      id: `festival-${gfIso}-good-friday`,
      title: 'Good Friday',
      date: gfIso,
      time: '',
      category: 'festival',
      description: 'Christian observance commemorating the Friday before Easter.',
      isTask: false,
      isFestival: true,
    });
    results.push({
      id: `festival-${eaIso}-easter-sunday`,
      title: 'Easter Sunday',
      date: eaIso,
      time: '',
      category: 'festival',
      description: 'Christian spring festival celebrating renewal and joy.',
      isTask: false,
      isFestival: true,
    });

    const lunarList = LUNAR_FESTIVALS_BY_YEAR[year] || [];
    lunarList.forEach((item) => {
      results.push({
        id: `festival-${item.date}-${slugify(item.title)}`,
        title: item.title,
        date: item.date,
        time: '',
        category: 'festival',
        description: item.description,
        isTask: false,
        isFestival: true,
      });
    });
  });

  return results;
}
