/**
 * Только проверяемые публичные факты. Всё остальное в ролике —
 * художественные (процедурные) образы, а не документальные кадры.
 */
export const STOCKHOLM_2021 = {
  event: "PGL MAJOR STOCKHOLM 2021",
  result: "ЧЕМПИОНЫ",
  detail: "ФИНАЛ: NAVI 2:0 G2",
  roster: ["s1mple", "electronic", "Perfecto", "b1t", "Boombl4"],
};

export const S1MPLE = {
  nick: "s1mple",
  name: "Александр Костылев",
  note: "HLTV TOP-1 ИГРОК 2021 ГОДА",
};

export const COPENHAGEN_2024 = {
  event: "PGL MAJOR COPENHAGEN 2024",
  result: "ЧЕМПИОНЫ",
  detail: "ФИНАЛ: NAVI 2:1 FaZe",
  roster: ["Aleksib", "iM", "b1t", "jL", "w0nderful"],
};

/**
 * Официальные материалы. Если у вас есть лицензионный логотип NAVI,
 * положите его в public/images/ и укажите имя файла здесь —
 * LogoReveal покажет его вместо стилизованного словесного знака.
 */
export const ASSETS = {
  officialLogo: null as string | null, // например: "images/navi-logo.png"
};
