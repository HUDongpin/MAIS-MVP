import assert from "node:assert/strict";
import test from "node:test";
import { characterDefaults, toTraditionalMainlandText } from "../data/mainlandTraditionalChinese";
import { englishTranslationPendingNotice } from "./englishTranslationNotice";
import { traditionalToSimplifiedMap } from "./i18n";
import { practiceReadAloudLanguageCode } from "./practiceReadAloud";
import { questionAnswerMatches } from "./server/answerMatching";
import { getPublicQuestionsFromStore, getQuestionForAttemptFromStore } from "./server/questionStore";
import type { CurriculumProfile, LocalizedText, Question } from "@/types";

const servedProfiles: CurriculumProfile[] = [
  { region: "HK", publisher: "HK_EPH_MIF" },
  { region: "MAINLAND", publisher: "MAINLAND_PEP" },
  { region: "MAINLAND", publisher: "MAINLAND_BNU" },
  { region: "MAINLAND", publisher: "MAINLAND_HJB" },
  { region: "US", publisher: "US_CA_MATH" },
  { region: "US", publisher: "US_AR_MATH" }
];
const convertedPublishers = new Set(["MAINLAND_BNU", "MAINLAND_HJB"]);

const hanPattern = /[\u3400-\u9fff]/u;
const placeholderPattern = /\bterm-[0-9a-f]{4,5}\b/i;
// Wrong in any served bank. 麪 itself is right in the Hong Kong bank's 麪粉 and 麪包.
const wrongTraditionalPattern =
  /[彆覈]|麪(?![粉包條團食])|錶[示達明面格]|[標體]係|關系|系數|[圓每]週|週[長角]|註意|[，。；？]併|合並|隻[有能需要是]|若幹|限製/u;
// The inverted table also produced these, which have legitimate uses outside the converted banks.
const wrongInConvertedBanksPattern = /[麪髮糰盃]/u;

async function servedQuestions(profile: CurriculumProfile): Promise<Question[]> {
  const publicQuestions = await getPublicQuestionsFromStore({ curriculumProfile: profile });
  return Promise.all(publicQuestions.map(async ({ id }) => {
    const question = await getQuestionForAttemptFromStore(id, profile);
    assert.ok(question, `${id} is served but cannot be attempted`);
    return question;
  }));
}

function visibleTexts(question: Question): Array<[string, LocalizedText]> {
  return [
    [`${question.id} topic`, question.topic],
    [`${question.id} prompt`, question.prompt],
    [`${question.id} explanation`, question.explanation],
    ...(question.options ?? []).map((option, index) => [`${question.id} option ${index + 1}`, option] as [string, LocalizedText])
  ];
}

for (const profile of servedProfiles) {
  test(`${profile.publisher} serves no placeholder tokens and no wrongly converted characters`, async () => {
    const questions = await servedQuestions(profile);
    assert.ok(questions.length > 0, `${profile.publisher} should serve questions`);
    for (const question of questions) {
      for (const [label, value] of visibleTexts(question)) {
        assert.doesNotMatch(`${value.en} ${value.zh} ${value.zhHans ?? ""}`, placeholderPattern, label);
        assert.doesNotMatch(value.zh, wrongTraditionalPattern, label);
        if (convertedPublishers.has(profile.publisher)) assert.doesNotMatch(value.zh, wrongInConvertedBanksPattern, label);
      }
    }
  });
}

test("BNU and HJB Traditional text keeps no Simplified character that the converter knows", async () => {
  const simplifiedOnly = new Set(
    [
      ...Object.entries(traditionalToSimplifiedMap).map(([traditional, simplified]) => [simplified, traditional]),
      ...Object.entries(characterDefaults)
    ]
      .filter(([simplified, traditional]) => simplified !== traditional && characterDefaults[simplified] !== simplified)
      .map(([simplified]) => simplified)
  );
  // Kept Simplified-looking on purpose by word rules: 公里, 里程, 不准, 划算, 皇后 ...
  const wordExceptions = /公里|海里|英里|千里|里程|[批不]准|准[許予]|划[算船水艇]|[皇王太]后|茶几|佣金|松[樹鼠果柏木江]|[宿校房旅]舍|占卜|[風神精]采|[長出]征|征[服程途]|拮据/gu;

  for (const profile of servedProfiles.filter(({ publisher }) => convertedPublishers.has(publisher))) {
    for (const question of await servedQuestions(profile)) {
      for (const [label, value] of visibleTexts(question)) {
        const leftovers = Array.from(value.zh.replace(wordExceptions, "")).filter((char) => simplifiedOnly.has(char));
        assert.deepEqual(leftovers, [], `${label}: ${value.zh}`);
      }
    }
  }
});

test("English readers of BNU and HJB see real English or the Chinese original with a notice", async () => {
  for (const profile of servedProfiles.filter(({ publisher }) => convertedPublishers.has(publisher))) {
    for (const question of await servedQuestions(profile)) {
      const questionInChinese = [question.prompt, ...(question.options ?? [])].some(({ en }) => hanPattern.test(en));
      assert.equal(question.prompt.en.startsWith(englishTranslationPendingNotice.prompt), questionInChinese, `${question.id} prompt notice`);
      assert.equal(
        question.explanation.en.startsWith(englishTranslationPendingNotice.explanation),
        hanPattern.test(question.explanation.en),
        `${question.id} explanation notice`
      );
      // The Chinese shown is the untouched original, never a half-translated mix.
      for (const [label, value] of visibleTexts(question).slice(1)) {
        if (!hanPattern.test(value.en)) continue;
        const shown = value.en
          .replace(englishTranslationPendingNotice.prompt, "")
          .replace(englishTranslationPendingNotice.explanation, "")
          .replace(/\nVariant \d+$/, "");
        const original = (value.zhHans ?? "").replace(/\n变式 \d+$/, "");
        if (hanPattern.test(shown)) assert.equal(shown, original, label);
      }
    }
  }
});

test("BNU and HJB options grade the same in all three languages", async () => {
  for (const profile of servedProfiles.filter(({ publisher }) => convertedPublishers.has(publisher))) {
    for (const question of await servedQuestions(profile)) {
      if (!question.options) continue;
      const grading = { answer: question.answer, accepted_answers: question.acceptedAnswers ?? null, options: question.options };
      const verdicts = question.options.map((option) =>
        [option.en, option.zh, option.zhHans ?? option.zh].map((text) => questionAnswerMatches(grading, text))
      );
      verdicts.forEach((verdict, index) => assert.equal(new Set(verdict).size, 1, `${question.id} option ${index + 1}`));
      assert.equal(verdicts.filter(([correct]) => correct).length, 1, `${question.id} should have one correct option`);
    }
  }
});

test("answers saved with the old gloss or the old wrong characters still grade as correct", async () => {
  const profile: CurriculumProfile = { region: "MAINLAND", publisher: "MAINLAND_HJB" };
  let oldGlosses = 0;
  let oldCharacters = 0;
  for (const question of await servedQuestions(profile)) {
    const grading = { answer: question.answer, accepted_answers: question.acceptedAnswers ?? null, options: question.options ?? null };
    for (const alias of question.acceptedAnswers ?? []) {
      if (placeholderPattern.test(alias)) oldGlosses += 1;
      if (wrongTraditionalPattern.test(alias)) oldCharacters += 1;
      assert.equal(questionAnswerMatches(grading, alias), true, `${question.id}: ${alias}`);
    }
  }
  assert.ok(oldGlosses > 0, "old English gloss answers should stay accepted");
  assert.ok(oldCharacters > 0, "old Traditional Chinese answers should stay accepted");
});

test("every character with more than one Traditional form has an explicit decision", () => {
  const traditionalForms = new Map<string, string[]>();
  for (const [traditional, simplified] of Object.entries(traditionalToSimplifiedMap)) {
    if (traditional !== simplified) traditionalForms.set(simplified, [...(traditionalForms.get(simplified) ?? []), traditional]);
  }
  const undecided = [...traditionalForms]
    .filter(([simplified, forms]) => forms.length > 1 && !(simplified in characterDefaults))
    .map(([simplified, forms]) => `${simplified}: ${forms.join("/")}`);
  assert.deepEqual(undecided, [], "add these to characterDefaults in data/mainlandTraditionalChinese.ts");
});

test("words decide ambiguous characters", () => {
  const cases: Array<[string, string]> = [
    ["从正面看，分别写出坐标系中的点，并指出关系", "從正面看，分別寫出坐標系中的點，並指出關係"],
    ["合并同类项后，比较各项系数", "合併同類項後，比較各項係數"],
    ["对应系数与函数系数", "對應係數與函數係數"],
    ["用表格表示周长和圆周角", "用表格表示周長和圓周角"],
    ["每分钟表示一次，用秒表示时间，买一块手表", "每分鐘表示一次，用秒表示時間，買一塊手錶"],
    ["平面条件与平面包含的直线；一个面包", "平面條件與平面包含的直線；一個麵包"],
    ["若干线段；题干；饼干", "若干線段；題幹；餅乾"],
    ["8只出现5次，一只狗，每只灯泡", "8只出現5次，一隻狗，每隻燈泡"],
    ["原计划算出的里程是5公里，袋子里有球", "原計劃算出的里程是5公里，袋子裡有球"],
    ["重复试验，如此反复，恢复原状，复数", "重複試驗，如此反覆，恢復原狀，複數"],
    ["限制作用；绘制图象", "限制作用；繪製圖像"],
    ["不准确；舍去负值，四舍五入", "不準確；捨去負值，四捨五入"],
    ["y=x²−3x+1", "y=x²−3x+1"]
  ];
  for (const [simplified, traditional] of cases) assert.equal(toTraditionalMainlandText(simplified), traditional);
});

test("untranslated questions are read aloud with a Chinese voice", () => {
  assert.equal(practiceReadAloudLanguageCode("en", `${englishTranslationPendingNotice.prompt}计算`), "zh-CN");
  assert.equal(practiceReadAloudLanguageCode("en", "Calculate 2 + 3."), "en-US");
});
