import type { KidPlayTopicId } from "@/data/kidPlayLabs";
import type { SceneId } from "./KidPlayArt";

/** One California place per grade. */
export function sceneFor(topicId: KidPlayTopicId): SceneId {
  if (topicId.includes("-math-k-")) return "meadow";
  if (topicId.includes("-p1-")) return "orchard";
  return topicId.includes("-p2-") ? "beach" : "redwoods";
}
