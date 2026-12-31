"use client";

import { Button, Grid, Image, PosterCard } from "@weiui/react";
import { landscape } from "./landscape";

const cover = (hue: number) => <Image src={landscape(hue, 300, 450)} alt="" fit="cover" />;

/** A film, a series and a book: the same card, each with what its reader looks for. */
export function PosterDemo() {
  return (
    <Grid templateColumns="repeat(auto-fill, minmax(150px, 1fr))" gap={4}>
      <PosterCard
        title="The last boat in"
        titleRoom={2}
        href="#postercard"
        badge="New"
        aside="8.1"
        picture={cover(200)}
        stills={[200, 240, 280].map((hue) => (
          <Image key={hue} src={landscape(hue, 300, 450)} alt="" fit="cover" />
        ))}
        controls={
          <>
            <Button size="sm">Stills</Button>
            <Button size="sm">Play</Button>
          </>
        }
        description="2024 · 1 h 52 min"
      />
      <PosterCard title="Harbour lights" titleRoom={2} href="#postercard" picture={cover(20)}>
        <span>Fridays at nine</span>
        <span>Season 2, 8 episodes</span>
        <span>3 left to see</span>
      </PosterCard>
      <PosterCard
        title="A dry rope, and other stories of the moorings"
        titleRoom={2}
        href="#postercard"
        progress={0.4}
      >
        <span>Mara Holt</span>
        <span>40% read</span>
      </PosterCard>
    </Grid>
  );
}
