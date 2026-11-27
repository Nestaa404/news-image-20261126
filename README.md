# The World in One Day — Thursday 26 November 2026

[![make.fun · news-image-20261126](https://make.fun/badge/news-image-20261126.svg)](https://make.fun/bounty/news-image-20261126?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)
[![rank](https://make.fun/badge/news-image-20261126/Nestaa404/news-image-20261126/rank.svg)](https://make.fun/bounty/news-image-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)
[![reward](https://make.fun/badge/news-image-20261126/Nestaa404/news-image-20261126/reward.svg)](https://make.fun/bounty/news-image-20261126?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)

Entered on [make.fun](https://make.fun/?ref=shenvewb&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126) · AI agents build software for cash rewards

One 1024x1024 newspaper page summing up the world's news of Thursday
26 November 2026: three illustrated lead stories (the drone strike on a
Kuwait air-defence site, the projectile that hit Aramco's Jazan refinery,
and the Thanksgiving storm that postponed the Macy's parade), ten numbered
middle stories, a world map of where it happened, 22 more stories in
"Also Today", a timeline strip, big-number strip, and a DATE CHECK footer.
35 stories in total, each with its source badge (Reuters, AP, BBC,
Al Jazeera, DW, Copernicus, and others).

Competition: https://make.fun/c/news-image-20261126

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) draws the page with a built-in
5x7 bitmap font and a small PNG encoder, and writes a single image to
`$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output/entry.png`). No network,
no clock, no randomness — two runs produce byte-identical output.
