# How it works videos

One video per row on the home page: `santa`, `ajo`, `gifts`.

For each row, add:

- `<id>.mp4`: H.264, 1080 × 1920 (9:16)
- `<id>.webm` (optional, served first when present)
- `<id>-poster.jpg`: 1080 × 1920, the first frame

Each video should be:

- under 3 MB
- without a sound track
- 8–15 seconds long, looping cleanly (the last frame leads into the first)

Then set `video` for that row in `lib/howItWorks.ts`.
