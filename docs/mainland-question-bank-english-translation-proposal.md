# Proposal: English for the HJB and BNU question banks

Status: proposal only. No translation has been run and no paid provider has been called.

## The problem

4,500 served questions (HJB S1-S3, BNU S1-S6) have no English. HJB used to show a word-for-word
gloss with placeholders such as `term-5c06`; BNU showed Chinese with no explanation. Since
2027-01-02 English readers see the original Chinese with a notice that no translation exists yet.

## How much there is to translate

Counted from the served banks on 2027-01-02. A string is one prompt, option or explanation that
contains Chinese.

| Bank | Questions | Prompts | Options | Explanations | Strings | Unique strings |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| HJB junior | 1,500 | 1,500 | 754 | 1,490 | 3,744 | 3,441 |
| BNU junior | 1,500 | 1,500 | 772 | 1,495 | 3,767 | 3,597 |
| BNU high | 1,500 | 1,500 | 0 | 1,500 | 3,000 | 1,890 |
| **Total** | **4,500** | **4,500** | **1,526** | **4,485** | **10,511** | **8,865** |

The 8,865 unique strings hold about 500,000 characters, maths included (63 strings are shared
between banks). With numbers masked there are 6,736 distinct sentences.

490 typed-answer questions (HJB 179, BNU junior 311) have Chinese in the answer itself. Each needs an
English accepted answer as well, or a student who reads the English cannot be marked right.

## Method

1. **Glossary first.** Agree about 200 terms (同类项 "like terms", 判别式 "discriminant", 中考-style
   instructions). A maths teacher approves it before anything is translated.
2. **Pilot of 150 questions**, 50 per bank, across grades and question types. Stop and review.
3. **Translate whole questions**, not separate strings, so that prompt, options and explanation use
   the same words. Every number, formula, variable and point name is replaced by a locked token
   before translation and restored afterwards.
4. **Store the English as data**, keyed by question id with a hash of the Chinese source. If the
   Chinese changes later, the stale English is dropped and the notice returns.
5. **Release in batches** by bank and grade. A question without approved English keeps the notice, so
   a part-finished job is safe to ship.

Two ways to do step 3:

| | AI draft, then human check | Human translator |
| --- | --- | --- |
| First draft | Approved provider, about 4,500 question calls plus retries | 500,000 characters of source |
| Main risk | Fluent but wrong maths wording | Cost and time |
| Needs from the owner | Provider, model and spending limit | Translator and budget |

Recommendation: AI draft with a human check, starting with the pilot. The pilot gives the real cost
and error rate, so the full run can be approved on evidence.

## How the maths is checked

Automatic, for every question. Any failure keeps the notice:

- The numbers, formulas, variables and units in the English match the Chinese exactly, in count and value.
- The option count and order are unchanged, and all options differ from each other.
- The correct option grades as correct in English, Traditional and Simplified; every other option grades as wrong.
- `answer` and QA status are unchanged, and accepted answers are only added to.
- No Chinese characters and no `term-xxxx` remain.
- Words that change the maths are matched against the glossary: "at least", "at most", "not", "integer", "respectively".

Independent solve: a second solver sees only the English and must reach the stored answer. A mismatch
goes to a person.

Human check by a bilingual maths teacher:

- every pilot question;
- every question that fails the independent solve;
- a random 10% of each batch. If more than 1 in 100 has a maths error, the whole batch is checked.

QA status stays a separate decision (issue 289). Passing these checks does not change it.

## Decisions needed from the owner

1. Is English wanted for these Mainland banks at all, or is the notice enough?
2. If yes, approve the 150-question pilot with a provider, a model and a spending limit.
3. Who approves the glossary and does the human check?
