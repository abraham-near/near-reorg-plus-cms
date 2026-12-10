"use client";
// "$X billion across N+ chains and M+ assets" from the live figures (useFigures), for server-rendered copy such as v4's Stack line.
// Without a FiguresProvider it reads lib/figures.ts's snapshot.
import { useFigures } from "./FiguresProvider";

export function IntentsReach() {
  const { intents } = useFigures();
  return <>{`$${intents.volumeN} billion across ${intents.chains} chains and ${intents.assets} assets`}</>;
}
