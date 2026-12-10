import type { Graph } from './services';

const concepts = [
  ['Machine learning', 'Models learn patterns from data and use those patterns to make predictions or discover structure.', 255, 142],
  ['Linear algebra', 'Vectors and matrices help represent features, parameters and transformations.', 35, 38],
  ['Statistics', 'Statistics helps measure uncertainty and assess whether a model generalizes.', 38, 250],
  ['Programming', 'Programming turns a model and its training procedure into a reproducible experiment.', 488, 40],
  ['Linear regression', 'Linear regression fits a line to predict a numeric outcome from input data.', 488, 248],
] as const;
const nodes = concepts.map(([label, notes, x, y]) => ({ id: crypto.randomUUID(), label, notes, x, y }));
export const sampleGraph: Graph = {
  id: 'sample',
  name: 'Machine learning foundations',
  revision: 0,
  document: {
    nodes,
    edges: nodes.slice(1).map(node => ({ id: crypto.randomUUID(), source: nodes[0].id, target: node.id })),
  },
};
