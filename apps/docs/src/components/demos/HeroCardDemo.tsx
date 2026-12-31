"use client";

import { Button, HeroCard, Image } from "@weiui/react";
import { landscape } from "./landscape";

export function HeroCardDemo() {
  return (
    <HeroCard
      eyebrow="Continue watching"
      title="Harbour lights"
      description="The harbour master finds a map in the net loft, and the ferry does not come."
      progress={0.4}
      progressLabel="12 minutes left"
      picture={<Image src={landscape(200, 1600, 900)} alt="" fit="cover" priority />}
      actions={
        <>
          <Button size="lg" color="neutral">
            Continue
          </Button>
          <Button size="lg" color="neutral" variant="soft">
            Episodes
          </Button>
        </>
      }
    />
  );
}
