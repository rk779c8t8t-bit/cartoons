/**
 * Shot list — the visual timeline. Every boundary sits in a real pause of the voiceover
 * (see src/data/words.json → pauses) so each picture illustrates exactly the sentence being spoken.
 * Times are seconds on the voiceover timeline.
 */
export type Transition = 'cut' | 'zoom' | 'flash' | 'wipe' | 'fade';
export type ShotCfg = {
  id: string;
  scene: 'Intro' | 'Childhood' | 'EarlyCareer' | 'SlimShady' | 'GoldenEra' | 'Comeback' | 'ModernEra' | 'Finale';
  a: number;
  b: number;
  narration: string;
  year?: string | {at: number; year: string}[];
  place?: string;
  transition?: Transition;
  cam?: {zoom?: [number, number]; pan?: [number, number]; tilt?: [number, number]; originY?: number};
};

export const SHOTS: ShotCfg[] = [
  {id: 'IntroHate', scene: 'Intro', a: 0, b: 5.6, transition: 'fade', narration: 'Его ненавидели родители, его критиковали политики, его песни запрещали,', cam: {zoom: [1.0, 1.08]}},
  {id: 'IntroMillions', scene: 'Intro', a: 5.6, b: 9.75, transition: 'flash', narration: 'но миллионы людей по всему миру слушали его снова и снова.', cam: {zoom: [1.12, 1.0]}},
  {id: 'IntroStory', scene: 'Intro', a: 9.75, b: 15.8, transition: 'wipe', narration: 'Это история человека, который доказал: чтобы изменить музыку, не обязательно вписываться в её правила.', cam: {zoom: [1.0, 1.06]}},
  {id: 'IntroName', scene: 'Intro', a: 15.8, b: 20.9, transition: 'fade', narration: 'Его имя — Маршалл Мэтерс, но весь мир знает его как Эминема.', cam: {zoom: [1.0, 1.1], originY: 0.4}},

  {id: 'ChildBorn', scene: 'Childhood', a: 20.9, b: 26.75, year: '1972', place: 'Сент-Джозеф · Миссури', transition: 'flash', narration: '1972 год. Маршалл рождается в небольшом городе Сент-Джозеф, штат Миссури.', cam: {zoom: [1.0, 1.35], pan: [0, -40], originY: 0.58}},
  {id: 'ChildMove', scene: 'Childhood', a: 26.75, b: 29.55, year: 'ДЕТСТВО', place: 'Детройт · Мичиган', transition: 'wipe', narration: 'Позже его семья переезжает в район Детройта.'},
  {id: 'ChildHard', scene: 'Childhood', a: 29.55, b: 34.3, year: 'ДЕТСТВО', place: 'Детройт', transition: 'zoom', narration: 'Детство проходит непросто, денег не хватает, вокруг постоянные проблемы,', cam: {zoom: [1.0, 1.1]}},
  {id: 'ChildFinds', scene: 'Childhood', a: 34.3, b: 37.45, year: 'ДЕТСТВО', place: 'Детройт', transition: 'fade', narration: 'но подросток находит то, что изменит его жизнь.', cam: {zoom: [1.05, 1.0]}},
  {id: 'RapWord', scene: 'Childhood', a: 37.45, b: 38.38, transition: 'flash', narration: 'Рэп.', cam: {zoom: [1.25, 1.0]}},

  {id: 'Infinite', scene: 'EarlyCareer', a: 38.38, b: 44.45, year: '1996', place: 'Детройт', transition: 'cut', narration: '1996 год. Он выпускает свой первый альбом Infinite. Успеха почти нет,'},
  {id: 'Grind', scene: 'EarlyCareer', a: 44.45, b: 46.95, year: '1996', transition: 'zoom', narration: 'но Маршалл не собирается останавливаться.', cam: {zoom: [1.0, 1.12]}},
  {id: 'Olympics', scene: 'EarlyCareer', a: 46.95, b: 52.4, year: '1997', place: 'Лос-Анджелес · Rap Olympics', transition: 'flash', narration: 'В 1997 году он занимает второе место на Rap Olympics в Лос-Анджелесе.'},
  {id: 'Dre', scene: 'EarlyCareer', a: 52.4, b: 57.05, year: '1997', place: 'Студия Dr. Dre', transition: 'wipe', narration: 'Его демозапись попадает к Dr. Dre. Dre видит в нём нечто особенное.'},

  {id: 'SlimLP', scene: 'SlimShady', a: 57.05, b: 64.5, year: '1999', transition: 'flash', narration: 'В 1999 году выходит The Slim Shady LP, и музыкальная индустрия уже никогда не будет прежней.'},
  {id: 'ShadyAppears', scene: 'SlimShady', a: 64.5, b: 70.05, year: '1999', transition: 'flash', narration: 'Появляется Slim Shady — дерзкий, провокационный и абсолютно непредсказуемый персонаж.', cam: {zoom: [1.1, 1.0]}},

  {id: 'MMLP', scene: 'GoldenEra', a: 70.05, b: 74.43, year: '2000', transition: 'wipe', narration: '2000 год. The Marshall Mathers LP становится мировым хитом.'},
  {id: 'EminemShow', scene: 'GoldenEra', a: 74.43, b: 77.55, year: '2002', transition: 'zoom', narration: '2002 год. Выходит The Eminem Show.'},
  {id: 'EightMile', scene: 'GoldenEra', a: 77.55, b: 80.65, year: '2002', place: 'Детройт · 8 Mile Road', transition: 'wipe', narration: 'В том же году Маршалл снимается в фильме 8 Mile.'},
  {id: 'LoseYourself', scene: 'GoldenEra', a: 80.65, b: 83.42, year: '2002', transition: 'fade', narration: 'Именно для него он записывает Lose Yourself.', cam: {zoom: [1.0, 1.12]}},
  {id: 'Oscar', scene: 'GoldenEra', a: 83.42, b: 86.95, year: '2003', transition: 'flash', narration: 'В 2003 году эта песня получает премию Оскар.'},
  {id: 'OscarNews', scene: 'GoldenEra', a: 86.95, b: 91.4, year: '2003', transition: 'zoom', narration: 'Рэп-исполнитель впервые забирает эту награду за лучшую оригинальную песню.'},

  {id: 'DarkRoom', scene: 'Comeback', a: 91.4, b: 97.3, year: '2005–2008', transition: 'fade', narration: 'Но за мировой славой скрывается тяжёлый период. Личные проблемы, зависимость от обезболивающих', cam: {zoom: [1.0, 1.14], originY: 0.5}},
  {id: 'DarkMic', scene: 'Comeback', a: 97.3, b: 101.3, year: '2005–2008', transition: 'fade', narration: 'и пауза в карьере. Казалось, его лучшие годы уже позади.', cam: {zoom: [1.08, 1.0]}},
  {id: 'Recovery', scene: 'Comeback', a: 101.3, b: 105.85, year: '2010', transition: 'flash', narration: 'Но в 2010 году выходит Recovery. Это не просто новый альбом.'},
  {id: 'Return', scene: 'Comeback', a: 105.85, b: 110.1, year: '2010', transition: 'zoom', narration: 'Это возвращение человека, который сумел выбраться из собственного кризиса.', cam: {zoom: [1.15, 1.0]}},

  {id: 'Albums', scene: 'ModernEra', a: 110.1, b: 115.68, year: [{at: 110.1, year: '2013'}, {at: 112.5, year: '2017'}, {at: 113.25, year: '2018'}, {at: 114.1, year: '2020'}], transition: 'wipe', narration: 'Дальше The Marshall Mathers LP 2 — Revival, Kamikaze и Music to Be Murdered By.'},
  {id: 'RapGod', scene: 'ModernEra', a: 115.68, b: 122.05, year: '2013', transition: 'flash', narration: 'В 2013 году он выпускает Rap God, демонстрируя невероятную скорость и технику исполнения.'},
  {id: 'HallOfFame', scene: 'ModernEra', a: 122.05, b: 126.45, year: '2022', place: 'Зал славы рок-н-ролла', transition: 'wipe', narration: 'В 2022 году Эминема включают в зал славы рок-н-ролла.'},
  {id: 'Year2024', scene: 'ModernEra', a: 126.45, b: 128.85, year: '2024', transition: 'fade', narration: '2024 год.', cam: {zoom: [1.0, 1.08]}},
  {id: 'FaceOff', scene: 'ModernEra', a: 128.85, b: 134.3, year: '2024', transition: 'flash', narration: 'Спустя десятилетия после появления Slim Shady, Маршалл выпускает The Death of Slim Shady.'},
  {id: 'AlterEgo', scene: 'ModernEra', a: 134.3, b: 141.35, year: '2024', transition: 'wipe', narration: 'Он снова возвращается к своему знаменитому альтер-эго, персонажу, с которого началась его мировая слава.', cam: {zoom: [1.0, 1.08]}},

  {id: 'WorldStage', scene: 'Finale', a: 141.35, b: 145.4, transition: 'flash', narration: 'От небольших рэп-баттлов в Детройте до мировой сцены.'},
  {id: 'NoChance', scene: 'Finale', a: 145.4, b: 151.5, transition: 'wipe', narration: 'От человека, которому никто не давал шанса, до одного из самых влиятельных рэперов в истории.'},
  {id: 'UpsDowns', scene: 'Finale', a: 151.5, b: 157.95, transition: 'zoom', narration: 'Он прошёл через взлёты, падения, критику и собственных демонов. Но так и не перестал читать рэп.'},
  {id: 'Names', scene: 'Finale', a: 157.95, b: 161.9, transition: 'flash', narration: 'Маршалл Мэтерс. Slim Shady. Эминем.'},
  {id: 'Legend', scene: 'Finale', a: 161.9, b: 168, transition: 'flash', narration: 'Легенда, которую невозможно повторить.', cam: {zoom: [1.0, 1.06]}},
];

/** Important dates: animated calendar cards, shown when the year is spoken */
export const DATE_CARDS: {year: string; text: string; near: number; label?: string}[] = [
  {year: '1972', text: '1972', near: 21.1, label: 'РОЖДЕНИЕ'},
  {year: '1996', text: '1996', near: 39.2, label: 'INFINITE'},
  {year: '1997', text: '1997', near: 47.2, label: 'RAP OLYMPICS'},
  {year: '1999', text: '1999', near: 57.3, label: 'SLIM SHADY LP'},
  {year: '2000', text: '2000', near: 70.2, label: 'MATHERS LP'},
  {year: '2002', text: '2002', near: 74.5, label: 'EMINEM SHOW'},
  {year: '2003', text: '2003', near: 83.6, label: '«ОСКАР»'},
  {year: '2010', text: '2010', near: 101.7, label: 'RECOVERY'},
  {year: '2013', text: '2013', near: 115.9, label: 'RAP GOD'},
  {year: '2022', text: '2022', near: 122.3, label: 'ЗАЛ СЛАВЫ'},
  {year: '2024', text: '2024', near: 126.9, label: 'НОВАЯ ГЛАВА'},
];
