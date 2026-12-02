# ПЛАТИНА — биографический мультфильм (9:16, 1080×1920, 30 fps, H.264)

Статус: **полная версия 90 с с озвучкой ElevenLabs**.

## Что где
- `deliverables/PLATINA_full_90s.mp4` — финальный ролик: озвучка + музыка + атмосфера + эффекты.
- `deliverables/PLATINA_90s_no_music_no_voice.mp4` — версия без музыки и озвучки (атмосфера + эффекты).
- `deliverables/PLATINA_90s_no_voice.mp4` — без голоса (для замены озвучки).
- `deliverables/stems/` — 4 отдельные дорожки по 90 с: `voice.wav`, `music.wav`, `ambience.wav`, `sfx.wav`.
- `deliverables/character_model_sheet.png` — модель персонажа.
- `deliverables/TIMINGS.md` — тайминги сцен, надписей и звуков.
- `deliverables/preview_intro_*` — первое превью вступления (старая версия, до озвучки).
- `project/` — исходный проект. `project/assets/voice_elevenlabs.mp3` — исходная озвучка, `voice_words.json` — её пословная разметка.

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
node tools/export_timings.js                         # timings.js → out/timings.json
node tools/render.js --from 0 --to 90 --out out/video_full_silent.mp4   # ~15 мин, 4 потока
python3 tools/gen_audio.py                           # music / ambience / sfx стемы
tools/place_voice.sh assets/voice_elevenlabs.mp3     # озвучка на таймлайн (+1.9 с)
tools/mix.sh out/video_full_silent.mp4 out/final.mp4 full      # с голосом
tools/mix.sh out/video_full_silent.mp4 out/nomusic.mp4 nomusic # без музыки и голоса
```
**Замена озвучки:** `tools/place_voice.sh новый_файл.wav [сдвиг]` → `tools/mix.sh … full`. Если реплики сдвинулись,
поправить числа в `src/timings.js` и перерендерить видео.
Просмотр кадра: `project/src/index.html?t=36.5` в браузере.

## Музыка
Трек «Иней!» использован только как ориентир по настроению. Лицензии на оригинал нет, поэтому
в проекте **оригинальный инструментал** (ре минор, тёмный мелодичный трэп-эмбиент), мелодия и аранжировка не копируются.
При наличии лицензии инструментал можно подставить вместо `out/audio/music.wav`.
