# «ДИНАСТИ…» — музыкальная анимация

Программный клип на **Remotion + React + Three.js**: 1920×1080, 60 fps, H.264, 13,75 с.
Готовое видео: [`out/dinasti.mp4`](out/dinasti.mp4).

## Запуск

```bash
npm install
npm run studio         # предпросмотр с таймлайном в браузере
npm run render         # → out/dinasti.mp4
npm run render:vertical # → out/dinasti-vertical.mp4 (1080×1920, TikTok)
npm run render:draft   # быстрый черновик 960×540 → out/draft.mp4
npm run still -- 1.7 4.4 10.1   # отдельные кадры (секунды) → out/stills/
```

Нужны Node 18+ и ffmpeg (ffprobe). По умолчанию 3D считается на процессоре; с видеокартой намного быстрее:
`REMOTION_GL=angle npm run render`. Число потоков: `CONCURRENCY=8`.

## Что где менять

| Хочу изменить | Файл |
|---|---|
| Слова и момент каждого слова | `src/config/timings.ts` → `INTRO`, `LINE_1…4` |
| Границы сцен | `src/config/timings.ts` → `SCENES` |
| Тряска, вспышки, глитч | `src/config/timings.ts` → `IMPACTS` |
| Цвета и шрифты | `src/config/theme.ts` |
| Размер, fps, длительность, файл песни | `src/config/video.ts` |
| Положение, размер, вход слова | `src/scenes/*.tsx` (`<Word …>`) |
| 3D-планы и движение камеры | `src/three/*.ts` |
| Герой: вид и позы | `src/three/character.ts` |

**Другая песня:** положите файл в `public/audio`, укажите его в `video.ts`, затем
`node scripts/voice-envelope.mjs public/audio/файл` (по этой огибающей герой открывает рот) и поправьте `timings.ts`.

**Вертикальная версия 9:16** собирается из тех же сцен и таймингов. Раскладка слов — проп `v={[x, y, кегль]}` в `src/scenes/*.tsx`,
кадрирование камеры — поле `vertical` в `src/three/*.ts`.

## Структура

```
public/audio      песня (дорожка из присланного .mov без перекодирования)
public/assets     место для своих картинок (сейчас всё рисуется кодом)
src/scenes        5 сцен: Intro, Metro, Banner, Fanta, Contracts
src/components    кинетическое слово, камера-эффекты, зерно, загрузка шрифтов
src/three         3D-миры, персонаж, машина, банка
src/config        тайминги, палитра, параметры, огибающая вокала
src/styles        глобальные стили
scripts           рендер, стоп-кадры, анализ голоса
out               готовый ролик
```

## Синхронизация

82,5 BPM (165 в double-time), дроп — 2,23 с. Слова привязаны по принудительному выравниванию текста к вокалу (Whisper)
с уточнением по огибающей голоса. Линия перечёркивает «ДИНАСТИ…» на ударе в 1,60 с, надпись разрывается
по линии и открывает первую строку ровно на дропе.

Шрифты: Dela Gothic One, Unbounded, Rubik Wet Paint (OFL).
