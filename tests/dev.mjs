// Generate an importable development backup. Never shipped in public/.
import { fresh, nodes, stats } from "../public/model.js";
let rich = { ...fresh(), scene: 8, best: 649, cash: 100000000 };
let final = structuredClone(rich);
for (let n of nodes) final.levels[n.id] = n.max;
final.trim = stats(final).max - Number(process.argv[2] || 650);
if (final.trim < 0 || final.trim > stats(final).max - 599)
  throw Error("Choose 599 through " + stats(final).max);
console.log(
  JSON.stringify({
    version: 1,
    slots: [fresh(), rich, final],
    options: {
      master: 0.5,
      effects: 0.7,
      music: 0.3,
      fast: false,
      reduced: false,
      shake: true,
    },
  }),
);
