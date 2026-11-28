// Pravidla bodování (úvodní studie, kap. 3):
// přesné místo = 3 b, v TOP 3 na jiném místě = 1 b, mimo TOP 3 = 0 b. Max 9 b za závod.

export const POINTS = { exact: 3, inTop3: 1, miss: 0 };
export const MAX_POINTS = 9;

const POSITIONS = ['p1', 'p2', 'p3'];

/**
 * @param {{p1:string,p2:string,p3:string}} tip
 * @param {{p1:string,p2:string,p3:string}} result
 * @returns {{perPosition:number[], total:number}}
 */
export function scoreTip(tip, result) {
  const top3 = POSITIONS.map((p) => result[p]);
  const perPosition = POSITIONS.map((pos) => {
    const driver = tip[pos];
    if (driver === result[pos]) return POINTS.exact;
    if (top3.includes(driver)) return POINTS.inTop3;
    return POINTS.miss;
  });
  return { perPosition, total: perPosition.reduce((a, b) => a + b, 0) };
}

/**
 * Validace tipu – vrací pole chyb { field, message }. Prázdné pole = tip je v pořádku.
 * Texty hlášek odpovídají copywritingu (kap. 9).
 */
export function validateTip(tip) {
  const missing = POSITIONS.filter((p) => !tip[p]);
  if (missing.length) {
    return missing.map((field) => ({ field, message: 'Vyber jezdce pro všechna tři místa.' }));
  }
  const errors = [];
  POSITIONS.forEach((pos, i) => {
    const dupIndex = POSITIONS.findIndex((other, j) => j !== i && tip[other] === tip[pos]);
    if (dupIndex !== -1) errors.push({ field: pos, message: 'Každého jezdce můžeš vybrat jen jednou.' });
  });
  return errors;
}
