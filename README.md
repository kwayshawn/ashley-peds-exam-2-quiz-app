# Ashley's NR328 Exam 2 Quiz App

A phone-friendly study site for Ashley's Chamberlain NR328 Pediatrics Exam 2: 100 questions in 5 groups of 20, shuffled every run, with wrong-answer explanations, where to look, tips, and creative memory hooks. Missed questions go into a retry pile until mastered. XP and streaks included.

Live site: https://kwayshawn.github.io/ashley-peds-exam-2-quiz-app/

## Groups
1. GI & Renal (Week 4)
2. Endocrine & Diabetes (Week 5)
3. Childhood Cancer (Week 5)
4. Neuro: ICP, Seizures, Meningitis & Drowning (Week 6)
5. Musculoskeletal & Neuromuscular (Week 7, Wong Ch. 33-34)

Built from Ashley's NR328 Exam 2 materials emailed Dec 3, 2026. Her instructor's lecture notes and Wong's textbook take priority where they differ. Groups 1 and 5 use standard Wong content for the topics named in her Week 4 and Week 7 files, since those were undownloadable Drive links.

## Memory / progress
Progress (XP, streaks, retry pile, per-group progress) is saved in the browser on the device Ashley studies on, so it is remembered every time she loads the site on that device. It does not yet sync across devices — shared progress across phones/laptops needs a small backend, which is a next step if wanted.

## Tracker (PIN lock + shared memory across devices)
`Code.gs` in this repo is the tracker backend: a Google Apps Script that lives in Kway's Google account, attached to a private Google Sheet. It checks Ashley's and Kway's PINs (stored only in the script's Script Properties, never in the quiz page) and logs every answer so progress loads on any device. Setup takes about 5 minutes and needs the Google account owner, because only he can authorize the script — the steps are in the comment at the top of `Code.gs`. Once deployed, set `window.API_URL` to the script's `/exec` URL in the quiz page and the PIN-lock banner disappears: PIN lock and cross-device memory switch on together. Until then the app works as before — tap-to-sign-in, progress saved on that device only.

## Theme
Pink theme (blush background, deep pink #D6336C primary), with green for correct and red for wrong answers so those stay unmistakable.
