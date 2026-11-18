// One creature per project, in scroll order (the engine blends by index). The words are HUD dressing, not copy:
// nobody is meant to learn anything from them.

export type Project = {
  key: string;
  name: string;
  creature: "eel" | "jelly" | "manta";
  words: string[];
};

export const PROJECTS: Project[] = [
  {
    key: "cooking",
    name: "Guiso",
    creature: "eel",
    words: ["COOKING", "RECIPE", "KITCHEN", "SIMMER", "INGREDIENT", "REEL", "UMAMI", "SALT", "HEAT", "BROTH"],
  },
  {
    key: "music",
    name: "Teckel",
    creature: "jelly",
    words: ["MUSIC", "TEMPO", "CHORD", "RHYTHM", "LOOP", "PITCH", "SIGNAL", "VOICE", "TAPE"],
  },
  {
    key: "videogame",
    name: "Mota",
    creature: "manta",
    words: ["VIDEO GAME", "PLAYER", "LEVEL", "SPRITE", "QUEST", "PIXEL", "RESPAWN", "COMBO", "BOSS"],
  },
];

export const MODES = ["ray.trace()", "ascii.cast()", "thermal.scan()"] as const;
