"use client";

import { hasKidPlayLab } from "@/data/kidPlayLabs";
import { Bear, Frog, Scene } from "./KidPlayArt";
import { kidPlayGames } from "./kidPlayModel";
import { sceneFor } from "./kidPlayScenes";
import { Picture } from "./KidPlayPicture";

/** The picture on a play lab's directory tile: its first game, in its scene. */
export function KidPlayTileArt({ topicId }: { topicId: string }) {
  if (!hasKidPlayLab(topicId)) return null;
  return (
    <span className="relative isolate flex h-36 items-center justify-center overflow-hidden" aria-hidden="true">
      <Scene scene={sceneFor(topicId)} />
      <Bear mood="happy" className="absolute bottom-1 left-3 h-14 w-14" />
      <span className="relative ml-10 flex h-24 w-3/5 items-center justify-center rounded-3xl bg-white/90 p-3">
        {/* Frog Hops is about the frog; its first round's icon is only "+ −". */}
        {topicId === "us-ca-math-p1-1-oa-add-subtract" ? <Frog className="h-full w-1/2 shrink-0" /> : null}
        <Picture visual={kidPlayGames[topicId][0].icon} className="h-full w-full min-w-0" />
      </span>
    </span>
  );
}
