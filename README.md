# EMINEM — THE LEGEND

Анимированный биографический ролик (9:16, 1080×1920, 30 fps, H.264 + AAC), построенный **вокруг готовой дикторской озвучки** пользователя. Визуальный стиль повторяет референс: плоская 2D‑анимация, единый мультяшный герой, бумажный бейдж года сверху, плашка места, крупные пословные субтитры.

## Хук в начале

С первого кадра (он же превью в ленте) сверху крупно стоит заголовок **«ИСТОРИЯ ЛЕГЕНДЫ · EMINEM · как Маршалл Мэтерс изменил рэп»** (`src/components/HookTitle.tsx`). Он держится всё вступление (0–15,8 с) и уступает место большому раскрытию имени на словах «…знает его как Эминема».

## Результаты

| Файл | Что это |
|---|---|
| `out/eminem_legend_final.mp4` | финальный ролик, 168 с (озвучка 164,75 с + 3,25 с визуального финала) |
| `out/eminem_legend_preview.mp4` | первые 15 секунд для проверки стиля и синхронизации |
| `out/eminem_legend_ru.srt` | русские субтитры (по словам озвучки) |
| `out/timeline.md`, `out/timeline.json` | временная шкала сцен: таймкоды, кадры, текст, год, место; в JSON также все слова с таймкодами и паузы |
| `out/stills/` | контрольные кадры каждой сцены |

## Как устроена синхронизация

1. **Озвучка** `public/audio/voiceover.mp3` — оригинальный файл пользователя без изменений (громкость 1.0, скорость 1.0, не обрезан).
2. **Распознавание** — `scripts/transcribe.py` (faster‑whisper small, `word_timestamps=True`) → `data/transcript_raw.json`.
3. **`scripts/build_words.py`** — исправляет только написание (названия альбомов на английском, «ё», имена), уточняет границы слов по реальным паузам (`ffmpeg silencedetect`) → `src/data/words.json`. Текст и порядок не меняются.
4. **`src/data/SceneConfig.ts`** — 36 кадров‑сцен; каждая граница стоит в паузе диктора. Внутри сцен все события привязаны к словам через `cue('слово', ~время)`, поэтому картинка появляется ровно в момент, когда слово звучит.
5. **Субтитры** (`src/components/Subtitle.tsx`) — караоке по словам: до двух строк, внизу кадра (не перекрывают героя), годы и английские названия — золотым, ключевые слова — красным. Даты дополнительно выводятся анимированными карточками‑календарями.

## Звук

* **Музыка** — `scripts/build_audio.sh` собирает подложку `public/audio/music/music_bed.wav` из присланных треков по разделам истории:
  Lose Yourself (вступление, детство) → Without Me (Slim Shady, золотая эра) → Lose Yourself, приглушённый фильтром (трудный период) → Not Afraid (возвращение, сингл с Recovery) → ’Till I Collapse (финал).
  Из музыки вычитается центральный канал (рэп‑вокал), чтобы не спорить с диктором, а **sidechain‑компрессор по голосу** автоматически приглушает музыку, пока говорит диктор (ducking). Переходы — кроссфейды 1,2–1,4 с, финал — плавное затухание.
* **Звуковые эффекты** (`public/audio/sfx`, синтезированы FFmpeg) — город, машина, толпа, аплодисменты, затвор фотокамеры, треск винила, «whoosh» на переходах, удар на ключевых моментах. Расписание — `src/data/Timeline.ts`.
* Громкость: голос ≈ −17,5 LUFS, музыкальная подложка ≈ −31 LUFS.

> Права на музыкальные записи: треки предоставлены пользователем; перед публикацией убедитесь, что у вас есть лицензия на их использование (или замените файлы в `public/audio/music/` на лицензированные инструменталы и пересоберите подложку).

## Структура

```
public/audio/voiceover.mp3          оригинальная озвучка
public/audio/music/                 треки + собранная подложка music_bed.wav
public/audio/sfx/                   звуковые эффекты
src/scenes/                         Intro, Childhood, EarlyCareer, SlimShady, GoldenEra, Comeback, ModernEra, Finale
src/components/                     Character, Subtitle, YearBadge, AlbumCard, Background, CameraMovement, Props
src/audio/                          Voiceover, Music, SoundEffects
src/data/                           Timeline, Script, SceneConfig, words.json
scripts/                            transcribe.py, build_words.py, build_audio.sh, make_srt.mjs, export_timeline.mjs
```

Герой (`src/components/Character.tsx`) — один SVG‑персонаж с одинаковыми пропорциями и лицом и «образами» по годам: `kid`, `teen`, `early`, `shady`, `rabbit` (8 Mile), `dark`, `modern`, `modern2024`. Позы: стоит, идёт, читает рэп с микрофоном, пишет тексты, радуется, грустит и т.д.; рот анимируется во время читки, глаза моргают.
Обложки альбомов (`AlbumCard.tsx`) — **оригинальные стилизованные карточки** с названием и годом, а не копии настоящих обложек.

## Повторный рендер

```bash
npm install
npm run audio                       # пересобрать музыкальную подложку (нужен ffmpeg)
npm run render                      # -> out/eminem_legend_final.mp4
npm run render:preview              # -> out/eminem_legend_preview.mp4 (первые 15 с)
npm run srt                         # -> out/eminem_legend_ru.srt
node --experimental-strip-types scripts/export_timeline.mjs   # -> out/timeline.{json,md}
npm run studio                      # интерактивный предпросмотр Remotion Studio
```

Если озвучку нужно перераспознать: `python3 scripts/transcribe.py <путь_к_модели_whisper> public/audio/voiceover.mp3 data/transcript_raw.json && python3 scripts/build_words.py`.

`remotion.config.ts` использует предустановленный Chromium headless shell; на другой машине задайте `REMOTION_BROWSER=/путь/к/chrome` или удалите строку — Remotion скачает браузер сам.
