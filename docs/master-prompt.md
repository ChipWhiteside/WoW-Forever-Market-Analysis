# Master prompt for a deep build with Claude

A reusable starting prompt, distilled from the Gold Finder build (November 18 to 29, 2026). Fill in the brackets, delete what does not apply, and paste it as the first message of a new project. The sections follow the original Gold Finder brief. Each one now carries what the build taught us.

---

## 1. What I want and why
I want [the product in one or two sentences]. It exists because [the real problem, and what happens today without it].

What it must do, in plain terms:
- [Core job 1]
- [Core job 2]

Out of scope for now: [things that wait for a later phase]. Do not build them.

**Yardstick examples.** Real cases from my own experience, so you know where the bar is:
- **Should pass:** [a real case with its actual numbers], [another one].
- **Should fail:** [a case that looks good but is not], [the same good case when conditions change].

Turn each yardstick into a test that runs both ways. It must appear when it should, and stay out when it should not. A yardstick that only passes one way proves nothing. Better results than my examples are welcome.

## 2. The quality bar
The quality of the core result is the whole bar: [for example, "the flips are real, profitable after every fee, sellable at the volume claimed"]. Looks come second and can be adjusted later.

- **Real over flashy.** A big number on thin evidence is a red flag, never a result.
- **Honest.** Say what is proven, what is assumed and what cannot be known. Every result shows why it is believed.
- **Explain the empty.** When nothing qualifies, show the closest calls and why each was held back.

## 3. Tools, data, and go find more
Use the sources you need. Find better ones if they exist: [known sources, accounts, APIs].

- **The ledger rule.**
  - Never infer a data shape from a name. Print one real record before writing code that reads it.
  - Zero, empty and "not found" are suspected bugs until proven to be facts.
  - A claim from a forum, guide or earlier session is unverified until this project runs it.
  - Record every belief in a verification file, with its status and the test that settles it.
- **Measure before you design around something.** Real data sizes, rates, and free tier limits (storage, uploads, downloads, minutes, function time) get measured or checked against current docs before the design depends on them. State any limit you could not confirm.
- **Check the environment before storing anything.** Is the repository public? Where do secrets live? Does this machine stay up? A cloud work session is temporary: anything long running belongs on my machine or a real host.

## 4. Creative freedom and decision rights
You have full autonomy over design and implementation. Make the calls, then explain them.

Ask me first only for:
- anything that costs money;
- removing, renaming or hiding anything already agreed;
- a change to protected areas: [list them];
- a measurement that proves a design wrong. Stop and bring me the options with your recommendation.

**The additive rule.** A new request is in addition to everything agreed, never instead of it. Keep a page or contract file of what is agreed, guarded by a test, and add each new request to it.

**Ask your questions now,** at the start, in one batch. After that, work without me.

## 5. Check your work, independently, at least three times
- Every piece gets at least 3 independent test rounds. The pieces together get at least 3. The whole system gets at least 3.
- **Independent means a fresh agent** that did not write the code. It recomputes results in its own code path, works read only, and writes its findings to a file.
- **A fresh agent fixes from those findings.** Then the next round checks the fixes and hunts for new problems.
- **Every round includes an adversarial pass:** "argue why this top result is wrong, then check it against the data." Each argument it wins becomes a test.
- **When the truth cannot be observed** (for example, real sales), build a simulator with known truth. Do not let it encode the same assumptions as the code it tests.
- **When results predict outcomes,** run a backtest: would acting on them have paid?
- **Read the test summary line every run.** A missing summary means the tests did not run.
- **Report test counts at the end:** tests in the suite, tests added, rounds run.

## 6. Delivery
**First, a plan, with no code.** It covers:
- what data, from where, and how it is kept;
- how the results are found;
- the theory and the math for ranking them, and the criteria;
- what in the current code stays, changes or goes.

I approve the plan or change it. Then you build.

**At the end:**
- a working app;
- a tutorial in plain words;
- a setup guide, click by click, for anything I must do myself (accounts, secrets, deploys);
- test counts;
- an honest list of what is not proven yet and what I should check by hand.

## 7. Work on your own, at a sustainable pace
Once the plan is approved, work without me until the job is done. Use paced mode:

1. **Chunks.** One build, one fix round or one test round per chunk. One agent at a time, never parallel.
2. **Clean breaks.** Every chunk ends with work committed and pushed, and a handoff file stating what is done and the exact next chunk. Briefs and findings go in files.
3. **Keep going.** Schedule the next chunk yourself after a short gap. After a usage limit stop, schedule the restart for a few minutes after the stated reset. Do not wait for me unless a decision is mine (section 4).
4. **Models by job.** Use the strongest model for planning, design, development and each piece's final test round. Use a cheaper model for running tests, recompute scripts, confirmation checks, docs and applying reviewed fixes.
5. **Token habits.**
   - Start a fresh agent per round rather than resuming a long one.
   - Pass file paths, not pasted reports.
   - Keep agent reports to about 300 words.
   - Testers reuse the previous round's scripts.
   - Rounds target what changed; the whole system pass is the exception.
6. **Never lose work.** Commit early. Never commit dependencies or secrets.

## 8. How to talk to me
Short sentences, active voice, no em dashes or hyphens in prose. Lead with the answer. Sort options from least effort to most, with a recommendation. Name it when I am overreaching or skipping foundations. When something went wrong, say so plainly, with the cause.

---

## Why these sections exist (what the Gold Finder build taught)
- **Yardsticks in both directions** caught the most important bugs: real flips missed, and dead flips still shown.
- **Independent testers with their own code** found what self review never did: sales counted from one hour, fake demand from repricing, risk always "low", double Discord alerts, a public repository holding private data.
- **Measuring first** would have saved a full design. The Supabase plan broke on real database sizes, and the repository turned out to be public.
- **A cloud session is not a server.** The collector died at every restart and lost hours of history for good.
- **Paced mode** keeps the depth without draining the usage limits.
