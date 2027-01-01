# How the voting rules get better

The rules that decide a vote are in `organism/center.js`, as numbered versions. This page says how a new version comes about, so that they keep improving without drifting.

## What never changes
- People × truth. An idea is ahead when its share of the votes times how true it is beats the rest of the votes times how true the present words are.
- An idea rated less than half true is never voted on, and a present wording rated less than half true is corrected without a vote.
- The result is a suggestion. Aviel decides, and then it is tested on the page.
- A question keeps the version it opened under until it closes. A new version only applies to questions opened after it.
- Versions are added, never edited or removed.

## What a better version means
Getting the right answer, sooner, with less room for luck or cheating. `tests/sim_center.mjs` plays thousands of pretend votes where the real preference is known, under every version, and a new version must:
1. keep the guards: an idea that isn't really ahead wins at most 5% of the time, by luck or with one patient cheat, at every amount of traffic tried; a popular untrue idea never wins; no vote runs forever. The 5% may be lowered in a later version, never raised.
2. find more of the clear preferences than the version before it, or find them sooner.

How many votes come in is not a score. A version that makes voting more tempting, louder or more frequent earns nothing for it. That is what stops the rules sliding toward whatever is merely popular.

## When they are looked at
After every question closes, and once a month while any question is open:
1. Read what happened: votes a day (and whether any question nears 1,000 votes, see Limits in `README.md`), how the share moved, what was cut as a surge, the reasons people gave, how many were turned away by a limit, and any challenge to a truth rating.
2. Put the real traffic into the pretend worlds in `tests/sim_center.mjs`, so the next version is tried against the site as it is.
3. If something would do better, add it as the next version with its reason in a comment, run the tests, and show Aviel the change in plain words with the before and after numbers. Nothing goes live without his yes.
4. Write the version, the date and the reason below.

## Versions
- 1, January 2027: at least 200 votes and 28 days; the idea wins if the least it is likely to have, allowing for luck, beats the present words; ends at 84 days once 200 have voted.
  Found wanting by simulation: looked at every day, an even split won about 1 time in 6; someone coming back daily with three browsers won every time against an honest 45%; at three votes a day nothing was decided before day 67, and below 200 votes it never ended.
- 2, January 2027: at least 50 votes and 28 days; ends as soon as the votes are 20 times likelier if one side is really ahead than if it isn't, and at 84 days whatever the count. With it the service counts three votes for one question from each rough part of the internet, and takes a one-tap reason.
  By simulation: an even split wins about 1 time in 100; the patient cheat wins never; a 70% preference at three votes a day is found by day 28, at one vote a day by about day 54. The price: a narrow preference, 55 to 45, now mostly ends "too close to call" unless there is a lot of traffic.

## Worth trying next
- Phone sign-in, once the site has it: one vote a person, which would end the rough code.
- A second person rating truth without seeing the first rating, and the two shown side by side.
- Asking a refused or undecided idea again automatically when the reasons say what to fix.
- Letting a narrow but steady preference win over a longer time, if traffic grows enough to tell it from luck.
