# Media and Alternatives

**Version:** WCAG 2.2 AA, HTML Living Standard, WebVTT.

## Read this when

- Publishing audio, video, live media, podcasts, or other time-based media.
- Writing captions, transcripts, audio descriptions, media alternatives, or images of text (WCAG 1.2.x, 1.4.5).
- Building or testing media player controls.

## Required alternatives

Match every prerecorded and live criterion; a transcript alone does not satisfy caption or audio-description criteria.

| Criterion                                                  | Level | Requirement                                                                                                                                                                                   |
| ---------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.2.1 Audio-only and Video-only (Prerecorded)              | A     | Audio-only needs a transcript with equivalent information; video-only needs a transcript or audio track with equivalent information (unless clearly labeled as a media alternative for text). |
| 1.2.2 Captions (Prerecorded)                               | A     | Captions for all prerecorded audio in synchronized media, identifying speakers and meaningful sounds.                                                                                         |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A     | Audio description or a full text media alternative for prerecorded video.                                                                                                                     |
| 1.2.4 Captions (Live)                                      | AA    | Real-time captions for live synchronized media.                                                                                                                                               |
| 1.2.5 Audio Description (Prerecorded)                      | AA    | Audio description for all prerecorded video in synchronized media.                                                                                                                            |
| 1.4.5 Images of Text                                       | AA    | Use real text, not pictures of text, except logos and essential presentation.                                                                                                                 |

- 1.2.3 is the Level A floor (description _or_ full text alternative); 1.2.5 requires audio description for video at AA.
- The media alternative for text exception applies only when the media is clearly labeled as an alternative to text.

## Captions and transcripts

- Use `<track kind="captions">` with a valid WebVTT file, `srclang`, and descriptive `label`; `default` turns captions
  on initially. `kind="subtitles"` is translation only and does not replace captions.
- Captions include dialogue verbatim, speaker identification, and meaningful non-speech sounds (`[door slams]`,
  `[music]`); keep cues synchronized, readable (line/character limits), and free of overlapping text.
- Provide a transcript for audio-only and video-only media. A descriptive transcript includes speaker IDs, dialogue,
  relevant sounds, and visual information/actions needed to understand the content; link it next to the media.
- Live captions (1.2.4) need a human captioner or reviewed speech-recognition workflow with acceptable accuracy/latency;
  label live vs. automated captions and provide a recording/transcript when available.

```html
<figure>
  <video controls width="640" poster="demo-poster.jpg">
    <source src="demo.mp4" type="video/mp4" />
    <track kind="captions" src="demo.captions.vtt" srclang="en" label="English captions" default />
    <track kind="descriptions" src="demo.descriptions.vtt" srclang="en" label="English descriptions" />
    <a href="demo-transcript.html">Read the descriptive transcript</a>
  </video>
  <figcaption>Product walkthrough. <a href="demo-transcript.html">Transcript</a></figcaption>
</figure>
```

Example WebVTT cue: start the file with `WEBVTT`, then use a timing line such as `00:00:00.000 --> 00:00:02.500`
followed by cue text (`[Presenter] Welcome to the product walkthrough.`) and a blank line before the next cue.

## Audio description, audio-only, and video-only

- Audio description narrates essential visual information (actions, setting, on-screen text, expressions) during pauses
  or via an extended/described version; use a separate audio track or described video and make it selectable in the
  player.
- `<track kind="descriptions">` exposes text descriptions to supported players/AT; confirm the player actually presents
  descriptions and does not hide them behind an unlabeled menu.
- Audio-only: provide a transcript with all spoken content and meaningful sounds (1.2.1). Video-only: provide an audio
  track or transcript conveying visual information (1.2.1); a silent decorative loop may be described or hidden if
  purely decorative.
- For live audio/video that becomes recorded, publish captions and a transcript/description if the recording remains
  available.

## Player accessibility and images of text

- Prefer native `<video controls>`/`<audio controls>` with `<track>`; custom players need keyboard-operable,
  visible-focus, labeled controls with exposed state (play/pause, mute/volume, captions, descriptions, fullscreen). Use
  native buttons or `role`/`aria-pressed`/`aria-label` only with full keyboard support.
- Give caption/audio-description toggles accessible names and current state; expose track selection by language/label;
  never convey state with icon color alone.
- Do not autoplay audio. If audio starts automatically and lasts more than 3 seconds, provide pause/stop or independent
  volume (WCAG 1.4.2); moving video longer than 5 seconds also needs pause/stop/hide (WCAG 2.2.2).
- Prefer real HTML/CSS text over images of text (WCAG 1.4.5); use CSS, SVG text with accessible names, or styled HTML.
  Images of text are acceptable for logos, brand names, or when the presentation is essential; when a text image is
  necessary, give it alt text with the same information.

## Testing

- Enable captions; verify accuracy, sync, speaker IDs, meaningful sounds, readability, and the toggle's name/state.
- Verify transcripts and audio/video-only alternatives are linked nearby and convey equivalent information.
- Toggle audio description; confirm essential visuals are described at AA (1.2.5) and 1.2.3's A-level alternative.
- Test player controls with keyboard and screen reader: focus order, names/states, volume/captions/descriptions, no
  mouse-only actions, and autoplay timing controls.
- Test live captions for latency, accuracy, speaker labels, and failure fallback.
- Inspect pages at 200%/400% zoom for images of text; automated checks cannot judge caption/description quality.

## Anti-patterns

- Relying on auto-generated captions without review, or calling translated subtitles "captions".
- Publishing audio/video without a transcript, or transcripts omitting speakers, sounds, or visual information.
- Hiding captions/audio description behind an unlabeled menu; mouse-only or unlabeled player controls.
- Autoplaying audio/video; requiring sound without alternatives; pictures of text instead of real text.
- Treating a transcript as audio description for 1.2.5.

## Validation

- Confirm every 1.2.1–1.2.5 and 1.4.5 claim against WCAG 2.2 and test with captions/descriptions enabled and disabled.
- Verify `<track>` files load in target browsers, `srclang`/`label` are correct, and WebVTT parses without errors.
- Verify media player controls with keyboard, screen reader, touch, and high-contrast modes; record tested browser/AT
  versions.
- Check live-caption workflow ownership, accuracy/latency targets, and recording fallback.

## Sources

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) (accessed 2026-12-30).
- [WCAG 2.2 Understanding](https://www.w3.org/WAI/WCAG22/Understanding/) — audio-only-and-video-only-prerecorded,
  captions-prerecorded, audio-description-or-media-alternative-prerecorded, captions-live,
  audio-description-prerecorded, images-of-text (accessed 2026-12-30).
- [WAI Media and Audio/Video](https://www.w3.org/WAI/media/av/) and
  [Images Tutorial](https://www.w3.org/WAI/tutorials/images/) (accessed 2026-12-30).
- [WHATWG HTML: media elements](https://html.spec.whatwg.org/multipage/media.html),
  [WebVTT](https://www.w3.org/TR/webvtt1/), and
  [MDN: WebVTT API](https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API) (accessed 2026-12-30).
