export const teams = ["Falcons", "Herons", "Cedars", "Iris"];
export const colours = ["#aa2e1b", "#254997", "#236246", "#79326b"];

export function matchup(winners: readonly number[]) {
  switch (winners.length) {
    case 0:
      return [0, 1];
    case 1:
      return [2, 3];
    case 2:
      return winners.slice();
    default:
      return [];
  }
}
