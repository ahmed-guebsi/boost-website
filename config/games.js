// ALL PRICES AND MULTIPLIERS ARE PLACEHOLDERS. Set your own.
// `cost` = price to move up ONE step from that rank to the next.

const steps = (tier, labels, cost) => labels.map((l) => ({ name: `${tier} ${l}`, cost }));

export const GAMES = {
  valorant: {
    name: "Valorant",
    regions: ["EU", "NA", "AP", "LATAM", "BR", "KR"],
    ranks: [
      ...steps("Iron", [1, 2, 3], 4),
      ...steps("Bronze", [1, 2, 3], 5),
      ...steps("Silver", [1, 2, 3], 6),
      ...steps("Gold", [1, 2, 3], 8),
      ...steps("Platinum", [1, 2, 3], 11),
      ...steps("Diamond", [1, 2, 3], 16),
      ...steps("Ascendant", [1, 2, 3], 25),
      ...steps("Immortal", [1, 2, 3], 45),
      { name: "Radiant", cost: 0 },
    ],
  },
  lol: {
    name: "League of Legends",
    regions: ["EUW", "EUNE", "NA", "TR", "OCE", "LAN", "LAS", "BR"],
    ranks: [
      ...steps("Iron", ["IV", "III", "II", "I"], 4),
      ...steps("Bronze", ["IV", "III", "II", "I"], 5),
      ...steps("Silver", ["IV", "III", "II", "I"], 6),
      ...steps("Gold", ["IV", "III", "II", "I"], 8),
      ...steps("Platinum", ["IV", "III", "II", "I"], 11),
      ...steps("Emerald", ["IV", "III", "II", "I"], 15),
      ...steps("Diamond", ["IV", "III", "II", "I"], 25),
      { name: "Master", cost: 0 },
    ],
  },
};

export const MODES = {
  piloted: { label: "Piloted (booster plays on your account)", mult: 1 },
  duo: { label: "Duo (you play with a booster)", mult: 1.3 },
};

export const EXTRAS = {
  express: { label: "Express (priority)", mult: 0.25 },
  stream: { label: "Live stream", mult: 0.1 },
};