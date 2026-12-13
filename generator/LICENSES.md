# Third-party material in generator/

## references/hooks.json
Copied unchanged from jakeschincariol/instagram-agent-skill (`ig-reel/hooks.json`). License: MIT (checked on GitHub, 12 Dec 2026). Before shipping, paste the repository's LICENSE text (with its copyright line) here.

## Outlier method (youtube-outliers.mjs)
Median of videos 7–180 days old, 3x threshold, fewer than 10 videos = sample too small, sponsored posts excluded: adapted from melvynx/video-agent-skills (`skills/outliers`). License: MIT (checked 12 Dec 2026). Before shipping, paste the repository's LICENSE text here.

## tools/hookscore.py, tools/beats.py, tools/humanize.py, tools/detect.py, tools/slop.json
Copied from the same jakeschincariol/instagram-agent-skill repository (`ig-reel/` and `ig-human/`), MIT. Only change: the word regex in hookscore.py, beats.py and detect.py accepts any Unicode letter (so Romanian diacritics count as one word). Same LICENSE text as above covers them.

## Script method (generator/skills/script/SKILL.md)
The 9-box brief, hook checklist, A/B hook plan, on-screen headline/mute pass, CTA reason line and filming-order shot list are adapted (rewritten, not copied) from Ootto-AI/claude-content-skills (`reel-scripter`, `viral-hook-writer`, `ab-hook-tester`, `on-screen-text-writer`, `cta-writer`, `b-roll-shot-list`, `virality`). License: MIT (checked 12 Dec 2026). Before shipping, paste the repository's LICENSE text here.

## Edit method (generator/skills/edit/SKILL.md, tools/build_edit.mjs)
The 9:16 safe zone, caption grouping and placement, card timing over a talking head, the check -> snapshot -> render loop and the music/voice rules follow the HyperFrames skills by HeyGen (heygen-com/hyperframes: `hyperframes`, `hyperframes-cli`, `media-use`, `references/types/vertical.md`, `captions.md`, `overlays.md`), rewritten, not copied. License: Apache-2.0 (checked 12 Dec 2026). The job folder, rough-cut rules (last clean take, ~0.1 s gaps, never clip a word) and the self-check list come from the team's own `shorts-editor` skill. HyperFrames itself is used as a tool through `npx hyperframes`, not vendored.

## Edit principles, reference study, cut checks, face framing (TakeOff-Team/claude-shortform-video-editor)
`references/edit-principles.md` (rewritten from `references/principles.md`, `clipping.md`, `qa.md`), `tools/study.py` (adapted from `tools/study.py`), `tools/verify_cut.py` (adapted from `tools/verify_cut.py`), `tools/face_frames.py` (idea from `tools/face_frames.sh`, extended with labelled crop positions), and the style-memory / storyboard-approval steps in the /edit skill. License: MIT, Copyright (c) 2026 Zach Geleott (checked 12 Dec 2026). That repository credits jakeschincariol/master-skills (MIT) for its audio mastering and caption phrasing rules.

## Motion graphics rules, camera worlds and review gate (Liamrjohnston/remotion-motion-graphics-skill)
Ideas rewritten, not copied, from its `motion-graphics`, `cinematic-camera`, `article-highlights` and `terminal-inserts` skills: the keyframed camera through one world (`motion-library/js/engine.js` `h.world`/`h.camera`), marker strokes behind text (`h.marker`), the camera/editorial/terminal templates (`motion-library/graphics/batch-f.js`, `batch-g.js`), the zero-glow and never-restate-the-voice-over rules (`references/edit-principles.md`) and the independent-critic gate (`tools/critic_gate.py`). Its approved reference contact sheets are copied unchanged into `motion-library/references/promptible/` for comparison. License: MIT, Copyright (c) Liam Johnston / Promptible (checked 13 Dec 2026). Before shipping, paste the repository's LICENSE text here.

## Plan lint, final review, short-form numbers (OpenMontageInc/OpenMontage)
License AGPL-3.0: nothing is copied. Only ideas and published figures were used, in our own words and code: the slideshow-risk / variation scoring idea behind `tools/plan_lint.py`, the final self-review idea folded into `tools/critic_gate.py`, and Reels UI margins, caption cue timing and music/sfx levels in `references/edit-principles.md`. (Checked 13 Dec 2026.)

## jtydhr88/screenwriting-skills and erduo1998-cell/video-script-builder
Writing rules in the /script skill and `references/rules.md` (beat turns, key word last, cut what they know, show-don't-say, name test, ending types, premise test) are rewritten, not copied, from screenwriting-skills (`sw-dialogue`, `sw-scene-craft`, `sw-story-structure`, `sw-premise-theme`). The hook/close time budget, card-copies-voice check and "can this go?" pass in `tools/scriptlint.py` are adapted from video-script-builder (`references/pacing-rules.md`, `taste-principles.md`, `quality-checklist.md`). Both MIT per their READMEs (read 13 Dec 2026). Before shipping, paste each repository's LICENSE text here.
