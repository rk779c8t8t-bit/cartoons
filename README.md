# NAVI — От вершины до падения

Кинематографичный фан-трейлер (Remotion, 1920×1080, 30 fps, H.264, 88 с) о пути NAVI:
Stockholm Major 2021 → перелом → Copenhagen Major 2024 → открытый вопрос.

> Неофициальный проект. Все сцены — **художественная реконструкция** из процедурной
> графики, а не архивные кадры. Реальные игроки показаны только обобщёнными силуэтами,
> без лиц. Логотип — стилизованный словесный знак, а не официальный логотип.
> На кадрах есть пометка «Художественная реконструкция», в финале — дисклеймер.

## Быстрый старт

```bash
npm install
npm run audio      # (пере)собрать музыку, SFX, дорожку озвучки и субтитры
npm run studio     # предпросмотр в Remotion Studio
npm run render     # → out/navi-trailer.mp4
npm run check      # проверка: длительность, чёрные/застывшие кадры, громкость
```

Для `npm run audio` нужны Python 3 с numpy и ffmpeg.

## Монтажная линейка

Единственный источник таймингов — `src/data/timeline.json`: границы сцен и раскладка
фрагментов озвучки. Его читают и Remotion, и `scripts/build_audio.py`, поэтому картинка,
голос и субтитры не расходятся.

| Сцена | Время | Файл | Титр |
|---|---|---|---|
| 1. Хук | 0:00–0:08 | `scenes/Intro.tsx` | ОНИ БЫЛИ ЛУЧШИМИ |
| 2. Золотая эпоха | 0:08–0:25 | `scenes/GoldenEra.tsx` | 2021. ВЕРШИНА МИРА |
| 3. Перелом | 0:25–0:45.6 | `scenes/Collapse.tsx` | КОГДА-ТО ВСЁ ИЗМЕНИЛОСЬ |
| 4. Новая эпоха | 0:45.6–1:01 | `scenes/Comeback.tsx` | 2024. ОНИ ВЕРНУЛИСЬ |
| 5. Главный вопрос | 1:01–1:18 | `scenes/Question.tsx` | ЛЕГЕНДА ЗАКАНЧИВАЕТСЯ? |
| 6. Финал | 1:18–1:28 | `scenes/Final.tsx` | BORN TO WIN / ЭТО КОНЕЦ ИЛИ НАЧАЛО НОВОЙ ЭПОХИ? |

Границы сцен 3–5 сдвинуты относительно ТЗ не больше чем на 2 с, чтобы реплики озвучки
(71.7 с) попадали в свои сцены, не обрываясь посередине.

## Звук

* `public/audio/voiceover_source.mp3` — исходная озвучка; `voiceover.wav` — она же, разложенная по таймлайну (отдельная дорожка).
* `music.wav`, `sfx.wav` — **синтезированы процедурно** в `scripts/build_audio.py` (numpy). Сторонних сэмплов нет, вопросов с лицензией тоже.
  Музыка и эффекты автоматически приглушаются под голос (sidechain-дакинг, ≈ −8 дБ).
* `src/data/subtitles.json` — субтитры (генерируются из `scripts/subtitles_src.json` и транскрипции `scripts/transcript.json`).

## Официальные материалы

Положите лицензионные материалы в `public/images`, `public/video`. Чтобы подставить
официальный логотип, укажите путь в `ASSETS.officialLogo` (`src/data/facts.ts`).
Проверяемые факты (составы, финалы) лежат в том же файле.

## Структура

```
src/
  Root.tsx, Video.tsx, index.ts
  scenes/      Intro, GoldenEra, Collapse, Comeback, Question, Final
  components/  CinematicText, ParticleBackground, LogoReveal, Arena, Silhouette,
               Trophy, Desk, Glitch, Overlays (зерно, виньетка, каше, вспышки, дым), Subtitles
  data/        timeline.json, subtitles.json, facts.ts
  lib/         time.ts, fonts.ts
public/ audio/ images/ video/ fonts/ (Oswald, Inter — SIL OFL)
scripts/ build_audio.py, make_grain.py, stills.mjs, check_output.sh
```

Remotion бесплатен для частных лиц и небольших компаний. Подробности — в его лицензии.
