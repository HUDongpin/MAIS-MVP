# Turning California practice into games: Claude's suggestions

Date: 2026-12-31
Scope: the US California curriculum on the Practice page (`/practice`), Kindergarten to Grade 12
Status: suggestions only. No code or content was changed.

## 1. Short answer

**Yes, do it, but turn every topic into a game, not every question.**

California has 2,310 practice questions in 64 topics. Building 2,310 small games isn't realistic, and putting game art around the questions would lose what children liked. I suggest:

1. **About eight games, each with many levels.** Together they can cover all 64 topics.
2. **Play first, then check.** Each topic opens with a few game levels, followed by the five questions students answer today.
3. **Start with what already exists.** The K–3 play labs, Dolphin Leap, Taco Truck Rush and Coaster Lab suit 40 of the 64 topics, though most still need new levels. The other 24 topics need four new games.
4. **Test learning before converting everything.** Children enjoyed the prototypes, but nobody has measured yet whether they learn more.

## 2. What "New Gaming Experience Style" means here

I took this from your "New Gaming Experience" session and its prototypes: Dolphin Leap, Pip's Oops, Taco Truck Rush and Coaster Lab. They share these rules:

| Rule | Example |
|---|---|
| The math is the move | In Dolphin Leap, choosing "3 jumps of 1/4" is how you play |
| A miss shows why | The dolphin lands past the fish; the salsa has chilies left over |
| Misses cost nothing | No lives, timer or red X |
| Everyone can start | No score unlocks the game |
| There is often more than one way to win | Reach 1/2 with two different cuts |
| Sound and characters react to the math | Equal fractions land on the same musical note |

**Quick test for any new game:** could you swap in spelling questions without changing it? If so, the math isn't the play yet.

The older Adventure Island and Fishing Master fail this test. Play stops for a question, and both need an 80% practice round first.

## 3. What the California question bank looks like

I counted the question files the site uses, on `main` at `3eee9e09f` (30 December).

| Grades | Topics | Questions |
|---|---:|---:|
| K–3 | 19 | 198 |
| 4–5 | 10 | 138 |
| 6–8 | 15 | 840 |
| 9–12 | 20 | 1,134 |
| **Total** | **64** | **2,310** |

Four findings shape the plan:

- **The 1,500 generated questions for grades 6–12 use only about 98 sentence patterns.** For example, 29 questions are "A car travels # miles in # hours…" with different numbers. One good game level type can therefore replace a whole pattern. It also means that adding game art to these questions would feel repetitive quickly.
- **K–3 games already exist, but not on the Practice page, and most are only partly in this style.** All 19 K–3 topics have tap-to-play games in the Visualization Lab and lessons. Of those 65 games, 18 are hands-on, such as hopping, building, filling or measuring. The other 47 ask the child to pick the right picture card, which is closer to a friendly quiz.
- **Every one of the 64 topics already has an interactive lab assigned.** Their drawings and models can be a starting point for game scenes.
- **Some questions shouldn't become games.** In grades 4–12, 269 of the 612 textbook questions have an answer with no number in it, and many of those are vocabulary, such as "Perpendicular lines meet at a… right angle." Keep these as quick questions.

## 4. The key design move: flip the question

A normal question gives the setup and asks for the answer. A game in this style **gives the answer as a goal and asks the student to build the setup**. That creates real choices, useful misses and often several right answers.

These are real questions from the bank:

| Question today | Flipped into a game level |
|---|---|
| 3 × 2/5 = ?/5 | The fish is at 6/5. Cut each whole into equal parts and choose how many to jump. Find two ways. |
| Solve the proportion 8/4 = x/28 | The recipe is 8 tomatoes to 4 chilies. There are already 28 chilies in the pot. Fix the salsa. |
| A prism is 7 cm by 7 cm by 3 cm. What is its volume? | Pack exactly 147 cubes into one box. Now find a different box that also works. |
| Solve 3(x + 2) = 36 | Three equal bags, each holding a crate and 2 weights, balance 36 weights. Do the same thing to both sides until one crate is alone. |
| The point (2, 6) is reflected over the x-axis | The light must hit (2, −6). Where do you put the mirror? |
| 10 marbles, 3 red. What is the probability of red? | Fill a bag so red comes up 3 times in 10. Find two different bags, then test them with 1,000 draws. |
| The model is ŷ = 2x + 6. At x = 7 the observed value is 23. What is the residual? | The star is at height 23 and your track passes at 20. The gap is the residual. Change the track to shrink it. |

## 5. The games

The topic matching is my judgment. A curriculum reviewer should confirm it before anything is built.

### Already built or prototyped: 40 topics, 1,242 questions

| Game | Topics | Questions | Covers | Today |
|---|---:|---:|---|---|
| **K–3 play labs** | 19 | 198 | Counting, adding, place value, shapes, time, money, first fractions | Already in MAIS, but not on the Practice page; 18 of 65 games are hands-on |
| **Dolphin Leap** | 5 | 173 | Fractions, decimals, negative numbers, absolute value | Being added to MAIS; six fraction rounds so far |
| **Taco Truck Rush** | 4 | 210 | Ratios, unit rates, percents, unit conversion, profit and break-even | Private prototype, played by children |
| **Coaster Lab** | 12 | 661 | Lines, quadratics, exponentials, waves, polynomials, best-fit lines | Private prototype, no student has tried it |

"Covers" means the way of playing suits the topic. New levels still have to be written for most of them. Three K–3 topics have no hands-on game yet: Grade 2 facts and arrays, Grade 3 multiplication and division, and Grade 3 rounding and arithmetic. Cargo Crew, below, would suit the first two.

### New games needed: 24 topics, 1,068 questions

| Game (working name) | Topics | Questions | The student's move | Covers |
|---|---:|---:|---|---|
| **Light Keeper** | 9 | 399 | Aim, turn and mirror a lighthouse beam to reach boats | Angles, coordinates, transformations, similarity, Pythagoras, circles |
| **Fair Game** | 5 | 282 | Design bags, spinners and samples, then run them 1,000 times | Averages, probability, sampling, expected value |
| **Treasure Scales** | 5 | 232 | Do the same thing to both sides of a scale to free a crate | Expressions and equations |
| **Cargo Crew** | 5 | 155 | Pack cargo into rows, floors and boxes of an exact size | Factors, long multiplication, area, volume, scale plans |

Fair Game should avoid betting and prize money, since the players are children.

### Two that work across topics

- **Pip's Oops** suits any topic with a common mistake: the student finds Pip's error and teaches the fix. Use it as a "boss level" at the end of a topic. It is also the best home for reasoning, proof and vocabulary that no other game suits.
- **Class Rescue**, where each student holds one clue, isn't a separate game. It could later be a team mode on top of the others.

## 6. How the Practice page would work

Today the page opens directly on a five-question Unit Exercise. I suggest three short steps per topic:

1. **Play:** four to six levels, about five minutes. Every level is open from the start.
2. **Say it in math:** the last move is written as math, such as "3 jumps of 1/4 = 3/4." The notation should also be visible while playing, not only at the end.
3. **Check:** the same five questions as today, saved the same way.

Other page rules:

- **Always show "Just the questions."** Some students, especially older ones, will prefer it. Teachers may too.
- **Only the check counts toward mastery at first.** Save the game moves, but don't let them change the adaptive learning level until you know they predict check scores.
- **Don't add points for speed or streaks.** They would bring back the pressure these games removed.
- **Give high school its own look.** Keep the same rules, with less cartoon and more engineering and design.
- **Show teachers and parents the moves,** such as "tried 3 jumps of 1/3, then 3 jumps of 1/4." That tells them more than a score.

## 7. How to build it without building 64 games

**One shared kit, taken from Dolphin Leap:** sound and music controls, saving with retry, the grown-ups' list of moves, the entry card, and phone, keyboard and screen-reader support. Dolphin Leap stores progress in its own collection. Before the second game, move to one shared store for all games.

**Levels as data, not code.** A level could look like this:

```ts
{
  id: "us-ca-g5-nf-b4-02",
  game: "dolphin-leap",
  topicId: "us-ca-math-p5-5-nf-operations",
  standardIds: ["5.NF.B.4"],
  setup: { wholes: 2 },
  goal: { landOn: [6, 5] },
  waysNeeded: 2,
  hint: "Do any of your marks line up with the fish?"
}
```

**Automatic checks for every level:**

- It can be solved, and not by the starting position.
- If it asks for two ways, at least two exist.
- Every wrong move gets a true reason.
- The server works out the result from the moves, as Dolphin Leap does now.

**Don't let AI write levels while a child is playing.** AI can draft them, but each level should be checked and reviewed before release, like the questions.

**Plan for the release process.** Each pull request needs its own admission record tied to the current `main`. PR 342 (the K–3 play labs) had to redo its record twice because other pull requests merged first. Release one game at a time, in order, rather than several in parallel.

## 8. Fix these content issues first

- **Tag the 1,500 generated questions.** They carry only a broad label, such as "Grade 6 Ratios," not an exact standard, so a level can't be matched to them reliably. Tagging the 98 patterns is enough.
- **Check one label.** All 43 generated questions in Grade 9 chapter 3 are about quadratics, but are tagged as linear and exponential models (F-LE).
- **Add Kindergarten questions.** Three topics (count sequence, compose and decompose, teen numbers) have only three questions each, and a round needs five.
- **Replace repeats.** 310 of the 1,500 repeat another question's wording and numbers exactly.

## 9. Suggested order

| Step | What | Topics covered so far | Move on when |
|---|---|---:|---|
| 1 | Release Dolphin Leap as it is | Part of 1 | It saves reliably and children can start without help |
| 2 | Put the K–3 play labs on the Practice page as Play, then Check, with the 18 hands-on games first | 19 | A K–3 child can finish both steps alone |
| 3 | Build the shared kit, extend Dolphin Leap, add Taco Truck Rush | 28 | Check scores are at least as good as with questions only |
| 4 | Add Coaster Lab, after two or three students in grades 8–12 try the prototype | 40 | Older students choose to play it |
| 5 | Light Keeper, then Treasure Scales, Fair Game and Cargo Crew; turn the K–3 card games into hands-on ones | 64 | Each game passes the same checks |
| 6 | Pip's Oops as the final level of each topic | 64 | — |

Step 2 gives the most for the least work, because those games are already built. It is a quick start for K–3, not the finished style, until more of the card games become hands-on. Coaster Lab covers the most topics of any single game, so ask a few older students to try it now.

## 10. Test whether it teaches

What we know so far is that children enjoyed the prototypes and one asked for better sound. That is encouraging, but it isn't evidence of learning.

**A small test for step 3:**

- Choose two topics of similar difficulty.
- Half the students play topic A as a game and do topic B as questions only. The other half swap.
- Everyone answers the same check questions right away and again a week later.
- Also record whether students replay by choice and where they get stuck.

A small group won't prove the approach, but it can catch a game that is fun and teaches nothing.

**What research suggests:**

- Children aged 7 to 11 learned more from a math game where the math was part of the play than from a version where it was separate ([Habgood & Ainsworth, 2011](https://nottingham-repository.worktribe.com/output/23577510/motivating-children-to-learn-effectively-exploring-the-value-of-intrinsic-integration-in-educational-games)). This supports the style.
- Across many studies, learning games beat ordinary teaching modestly (d = 0.29) but were not clearly more motivating. They worked better combined with other teaching ([Wouters et al., 2013](https://research.tue.nl/p/en/research-outputs/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri)). This supports Play plus Check.
- In one study of a business game, students did better on later problems when the formal ideas came before the game ([Barzilai & Blau, 2014](https://cris.haifa.ac.il/en/publications/scaffolding-game-based-learning-impact-on-learning-achievements-p/)). This is why I suggest showing the notation during play.

I read summaries of these papers, not the full texts.

## 11. Main risks

| Risk | How to reduce it |
|---|---|
| Fun, but little learning | Keep the check; run the small test before step 4 |
| Students guess until something works | Ask for a second way; look at moves, not only wins |
| Teenagers find it childish | Separate look for high school; "Just the questions" always there |
| Arithmetic fluency gets less practice | Keep short question sets for facts and long calculations |
| Games slow down older phones | Load a game only when it is opened; test on a real low-cost phone |
| More children's data is stored | Save only the moves, and delete them with the account, as Dolphin Leap does |

## 12. Decisions for you

1. **Does "all practices" mean every topic or every question?** I recommend every topic.
2. **Should Play open first, or be a choice?** I recommend Play first for K–8 and a choice for grades 9–12.
3. **After Dolphin Leap, K–3 or older students?** I recommend K–3, because a usable first version already exists.

## How I got these numbers

- Questions: `data/generated-content/ccss-textbook-practice-v1/question-pack.json` (810) and `data/generated-content/us-ca-math-g6-g12-generated-bank-v2-1500/question-pack.json` (1,500).
- The 98 patterns come from replacing every number in a prompt with "#". Small wording and sign differences count as separate patterns, so the real number is a little lower.
- A K–3 game counts as hands-on if at least one of its rounds asks for something other than picking a card.
- I read the code, the Dolphin Leap work in progress and your earlier session notes. I didn't play the games or test the Practice page for this document.
