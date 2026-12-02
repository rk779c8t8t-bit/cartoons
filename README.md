# ПЛАТИНА — биографический мультфильм (9:16, 1080×1920, 30 fps, H.264)

Статус: **готово вступление 0:00–0:10 (превью на утверждение)**. Остальные сцены — после утверждения.

## Что где
- `deliverables/preview_intro_10s.mp4` — превью вступления с музыкой и SFX (без голоса).
- `deliverables/preview_intro_10s_no_music_no_voice.mp4` — версия без музыки и озвучки (только атмосфера + эффекты).
- `deliverables/stems_intro/` — отдельные дорожки: `music.wav`, `ambience.wav`, `sfx.wav` (озвучка — внешний файл).
- `deliverables/character_model_sheet.png` — модель персонажа: 4 ракурса, эмоции, позы.
- `deliverables/TIMINGS.md` — тайминги сцен и событий.
- `project/` — исходный проект (всё рисуется кодом: SVG + JS, без фото/3D).

## Как это устроено
- `project/src/character.js` — единая модель героя (все сцены используют её → внешний вид не «плывёт»).
- `project/src/scenes/*.js` — сцены; каждая — несколько слоёв с параллаксом, «кипящая» рисованная линия (10 fps), дождь, бумажная текстура и зерно.
- `project/src/timings.js` — все тайминги и надписи (белый — основной, красный — ключевые слова, жёлтый — даты).
- `project/tools/render.js` — покадровый рендер в Chromium → ffmpeg (детерминированно, 30 fps).
- `project/tools/gen_audio.py` — оригинальный инструментал и звуковой дизайн (numpy), стемы.
- `project/tools/mix.sh` — сведение; с файлом озвучки музыка и атмосфера автоматически приглушаются (sidechain) + вырез 2–4 кГц в музыке под голос.

## Сборка
```bash
cd project
node tools/export_timings.js
node tools/render.js --from 0 --to 10 --out out/video_intro_silent.mp4
python3 tools/gen_audio.py --to 10
tools/mix.sh out/video_intro_silent.mp4 out/preview_intro_10s.mp4            # без голоса
tools/mix.sh out/video_intro_silent.mp4 out/final.mp4 path/to/elevenlabs.wav  # с озвучкой
```
Просмотр отдельного кадра: открыть `project/src/index.html?t=3.5` в браузере.

## Музыка
Трек «Иней!» использован только как ориентир по настроению. Лицензии на оригинал нет, поэтому
в проекте **оригинальный инструментал** (ре минор, тёмный мелодичный трэп-эмбиент), мелодия и аранжировка не копируются.
При наличии лицензии инструментал можно подставить вместо `out/audio/music.wav`.
