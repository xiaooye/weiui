/**
 * The fixtures the content group's scenarios mount: lists and shelves, cards of things to read, watch
 * and hear, and what shows them, by name, and exactly what each must render.
 */
export const contentFixtureContracts = {
  "app-shell":
    'An application shell: its navigation with the links "Home" (`href="#home"`, the current one) and "Music" (`href="#music"`); its bar holding the text "Harbour Radio"; its main region holding the text "Low water is at ten.".',
  "app-shell-notice":
    'A notice of an application shell, open, reading "Saved to Later.", with its button "Undo". Before it, a button "Before".',
  collapse:
    'Two collapses: the first open, holding a button "Shown"; the second closed, holding a button "Hidden". After them, a button "After".',
  "comment-thread":
    'In a scroll area named "Comments" (at most "20rem" tall), a comment thread: "Mara", "It froze in one night.", with one reply by "Jon", "As it did in 1963."; then "Ines", "Is the ferry running?".',
  "feed-card":
    'A feed card linking to "#harbour": the title "The harbour freezes over", the author "Mara Holt", the time "2 hours ago", the text "The first boats are stuck." and the facts "128 points". After it, a button "After".',
  "hero-card":
    'A hero card with the title "Harbour lights", the description "The harbour master finds a map." and a progress of 0.4 labelled "12 minutes left".',
  "icon-tile": 'An icon tile holding the text "Aa". After it, a button "After".',
  image: 'An image named "A lake at dusk" (a picture of one pixel, 16 to 9).',
  list: 'A list named "Recent" of three list items, each a link: "Harbour lights" (`href="#lights"`), "Tide tables" (`href="#tides"`, the current one) and "Sea charts" (`href="#charts"`). After it, a button "After".',
  "list-group":
    'A list group labelled "Playback" of two list items, each a link: "Quality" (`href="#quality"`) and "Speed" (`href="#speed"`).',
  lyrics:
    'Lyrics of two lines, "Low water" (sung at 0 seconds) and "Only the lamps move" (at 4), standing still at 5 seconds.',
  "media-bar":
    'A media bar with the title "Low water" and the description "The Lamps", standing still at 30 seconds of 180, with a button "Play".',
  "media-viewer":
    'A media viewer of two pictures, "The harbour at dawn" and "Boats in the ice", showing the first.',
  "paged-text":
    'A paged text named "Harbour lights" of one chapter, "Fog", of two paragraphs: "It froze in one night." and "Nobody had seen that since 1963.".',
  "playing-mark": 'A playing mark, and after it a button "After".',
  "poster-card":
    'A poster card linking to "#harbour", with the title "Harbour lights", the description "Played yesterday" and a progress of 0.4. After it, a button "After".',
  prose:
    'Prose holding a heading (level 2) "Low water" and a paragraph "By ten the last boat is in.".',
  "reader-progress":
    'A reader progress at 0.42, in the chapter "Chapter 12", with "8 minutes left".',
  "scroll-area":
    'A scroll area named "Seasons" that scrolls along the line, holding the links "Spring" (`href="#spring"`) and "Summer" (`href="#summer"`).',
  shelf:
    'In a scroll area named "Games" (at most "24rem" tall), a shelf named "Games" of 3 lanes: a section of "Harbour lights" and "Low water", then a section "On the desk", which folds, of "Ice". Each entry is its name as text.',
  sparkline: 'A sparkline named "Price" of 12, 11, 13, 9, 10.',
  "time-picker":
    'A time picker labelled "Starts at", clearable, at "14:30". After it, a button "After".',
  "virtual-list":
    'In a scroll area named "Episodes" (at most "20rem" tall), a virtual list of 1000 rows, each 44 pixels tall, reading "Episode 1", "Episode 2" and so on.',
} as const satisfies Record<string, string>;

export type ContentFixtureName = keyof typeof contentFixtureContracts;
