# EMINEM — THE LEGEND

Анимированная биография (Remotion + React), 1080×1920, 9:16, 30 fps, H.264 + AAC.
Визуальный принцип взят из референса: один персонаж, год на бумажной бирке сверху,
плашки-локации, красные «штампы», плакаты на тумбе, пословные субтитры по центру.

## Сборка

```bash
npm install
npm run music     # пересобрать оригинальный бит + SFX (Python 3, numpy, scipy)
npm run render    # → out/eminem-the-legend.mp4
npm run studio    # предпросмотр
```

## Как устроено

| Файл | Что внутри |
|---|---|
| `public/audio/voiceover.mp3` | озвучка пользователя — без изменений (скорость и длина оригинальные) |
| `data/whisper-transcript.json` | распознавание озвучки (faster-whisper small) с таймкодами слов |
| `scripts/build_captions.py` | исправленный текст + таймкоды → `src/data/captions.ts` |
| `src/timing.ts` | `W('слово')` — время слова в озвучке; все склейки и события привязаны к словам |
| `src/characters/Person.tsx` | одна параметрическая модель персонажа (лицо, пропорции, позы, мимика) |
| `src/characters/models.ts` | базовые модели Eminem по эпохам (1972 → 2024) + Dr. Dre |
| `src/props.tsx` | мир: город, фонари, тумба, афиши, сцена, толпа, альбомы-объекты, «Оскар» |
| `src/scenes/*` | 7 сцен / 26 планов |
| `scripts/make_music.py` | оригинальный бит (синтез, без сэмплов) + автодакинг по огибающей голоса (−12 дБ) + SFX |

Обложки альбомов нарисованы как стилизованные объекты, а не копии оригиналов.
Коммерческие треки не используются.

Финальный файл: `out/EMINEM_THE_LEGEND_final.mp4` — после рендера цветовой диапазон
приведён к yuv420p (tv range), громкость нормализована до −15 LUFS:

```bash
ffmpeg -i out/render.mp4 -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -crf 19 \
  -movflags +faststart -af "loudnorm=I=-15:TP=-1.5:LRA=11" -c:a aac -b:a 192k out/EMINEM_THE_LEGEND_final.mp4
```
