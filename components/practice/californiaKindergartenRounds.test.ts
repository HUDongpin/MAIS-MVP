import assert from "node:assert/strict";
import test from "node:test";

import { usCaliforniaQuestions } from "@/data/usCaliforniaQuestions";
import { usCaliforniaTopicById } from "@/data/usCaliforniaTopics";
import { buildKnowledgeComponents, selectAdaptiveQuestions } from "@/lib/adaptiveLearning";

const topicIds = ["us-ca-math-k-k-cc-count-sequence", "us-ca-math-k-k-oa-compose-decompose", "us-ca-math-k-k-nbt-teen-numbers"];
const kindergarten = usCaliforniaQuestions.filter((question) => question.grade === "K");

for (const topicId of topicIds) {
  test(`${topicId} fills every five-question round from its own questions`, () => {
    const topic = usCaliforniaTopicById.get(topicId);
    assert.ok(topic);
    const skills = buildKnowledgeComponents({ topics: [topic], questions: kindergarten });
    const rounds = skills.flatMap((skill) =>
      (["repair", "lesson", "review", "practice"] as const).map((action) => ({
        stage: skill.id.split(":")[1],
        ids: selectAdaptiveQuestions({ questions: kindergarten, skill, action }).map((question) => question.id)
      }))
    );
    const topicOf = new Map(kindergarten.map((question) => [question.id, question.topicId]));
    for (const { stage, ids } of rounds) {
      assert.equal(new Set(ids).size, 5, `${stage} round is short`);
      assert.ok(ids.every((id) => topicOf.get(id) === topicId), `${stage} round borrows from another topic`);
    }

    // The round after foundation is mastered must not repeat the same questions.
    const first = new Set(rounds.find((round) => round.stage === "foundation")?.ids);
    const next = rounds.find((round) => round.stage === "fluency")?.ids ?? [];
    assert.ok(next.every((id) => !first.has(id)), "the fluency round repeats a foundation question");

    // This path serves options as written, so tapping one position must not win a round.
    const positions = next.map((id) => {
      const question = kindergarten.find((candidate) => candidate.id === id);
      return question?.options?.findIndex((option) => option.en === question.answer);
    });
    for (const position of positions) {
      assert.ok(positions.filter((other) => other === position).length <= 2, `answers sit at ${positions.join()}`);
    }
  });
}
