// Demonstrační data – NEJDE o oficiální kalendář ani výsledky F1.
// Entity podle úvodní studie (kap. 6): Závod, Jezdec, Výsledek. Tip je v localStorage.

export const DRIVERS = [
  { id: 'ver', name: 'Max Verstappen' },
  { id: 'had', name: 'Isack Hadjar' },
  { id: 'lec', name: 'Charles Leclerc' },
  { id: 'ham', name: 'Lewis Hamilton' },
  { id: 'rus', name: 'George Russell' },
  { id: 'ant', name: 'Andrea Kimi Antonelli' },
  { id: 'nor', name: 'Lando Norris' },
  { id: 'pia', name: 'Oscar Piastri' },
  { id: 'alo', name: 'Fernando Alonso' },
  { id: 'str', name: 'Lance Stroll' },
  { id: 'gas', name: 'Pierre Gasly' },
  { id: 'col', name: 'Franco Colapinto' },
  { id: 'alb', name: 'Alexander Albon' },
  { id: 'sai', name: 'Carlos Sainz' },
  { id: 'oco', name: 'Esteban Ocon' },
  { id: 'bea', name: 'Oliver Bearman' },
  { id: 'hul', name: 'Nico Hülkenberg' },
  { id: 'bor', name: 'Gabriel Bortoleto' },
  { id: 'law', name: 'Liam Lawson' },
  { id: 'lin', name: 'Arvid Lindblad' },
  { id: 'per', name: 'Sergio Pérez' },
  { id: 'bot', name: 'Valtteri Bottas' },
];

// 24 závodů – kvůli A/B testu (kap. 12) musí být kompletní sezóna ve stejném pořadí pro obě varianty.
export const RACES = [
  { id: 'aus', round: 1,  name: 'Velká cena Austrálie',    place: 'Melbourne' },
  { id: 'chn', round: 2,  name: 'Velká cena Číny',         place: 'Šanghaj' },
  { id: 'jpn', round: 3,  name: 'Velká cena Japonska',     place: 'Suzuka' },
  { id: 'bhr', round: 4,  name: 'Velká cena Bahrajnu',     place: 'Sachír' },
  { id: 'sau', round: 5,  name: 'Velká cena Saúdské Arábie', place: 'Džidda' },
  { id: 'mia', round: 6,  name: 'Velká cena Miami',        place: 'Miami' },
  { id: 'can', round: 7,  name: 'Velká cena Kanady',       place: 'Montréal' },
  { id: 'mon', round: 8,  name: 'Velká cena Monaka',       place: 'Monte Carlo' },
  { id: 'bcn', round: 9,  name: 'Velká cena Barcelony',    place: 'Barcelona' },
  { id: 'aut', round: 10, name: 'Velká cena Rakouska',     place: 'Spielberg' },
  { id: 'gbr', round: 11, name: 'Velká cena Velké Británie', place: 'Silverstone' },
  { id: 'bel', round: 12, name: 'Velká cena Belgie',       place: 'Spa-Francorchamps' },
  { id: 'hun', round: 13, name: 'Velká cena Maďarska',     place: 'Budapešť' },
  { id: 'ned', round: 14, name: 'Velká cena Nizozemska',   place: 'Zandvoort' },
  { id: 'ita', round: 15, name: 'Velká cena Itálie',       place: 'Monza' },
  { id: 'esp', round: 16, name: 'Velká cena Španělska',    place: 'Madrid' },
  { id: 'aze', round: 17, name: 'Velká cena Ázerbájdžánu', place: 'Baku' },
  { id: 'sgp', round: 18, name: 'Velká cena Singapuru',    place: 'Marina Bay' },
  { id: 'usa', round: 19, name: 'Velká cena USA',          place: 'Austin' },
  { id: 'mex', round: 20, name: 'Velká cena Mexika',       place: 'Ciudad de México' },
  { id: 'bra', round: 21, name: 'Velká cena Brazílie',     place: 'São Paulo' },
  { id: 'lvg', round: 22, name: 'Velká cena Las Vegas',    place: 'Las Vegas' },
  { id: 'qat', round: 23, name: 'Velká cena Kataru',       place: 'Lusail' },
  { id: 'abu', round: 24, name: 'Velká cena Abú Zabí',     place: 'Yas Marina' },
];

// Demonstrační výsledky (TOP 3) – závody s výsledkem mají stav „vyhodnoceno“.
export const RESULTS = {
  aus: { p1: 'nor', p2: 'ver', p3: 'rus' },
  chn: { p1: 'pia', p2: 'nor', p3: 'rus' },
  jpn: { p1: 'ver', p2: 'nor', p3: 'pia' },
  bhr: { p1: 'pia', p2: 'rus', p3: 'nor' },
  sau: { p1: 'pia', p2: 'ver', p3: 'lec' },
  mia: { p1: 'pia', p2: 'nor', p3: 'rus' },
};

// Krátký název podle wireframů: „Velká cena Itálie“ → „GP Itálie“
RACES.forEach((r) => { r.short = r.name.replace('Velká cena ', 'GP '); });

export const formatRound = (round) => String(round).padStart(2, '0');

export const getRace = (id) => RACES.find((r) => r.id === id) ?? null;
export const getDriver = (id) => DRIVERS.find((d) => d.id === id) ?? null;
export const getResult = (raceId) => RESULTS[raceId] ?? null;
export const raceStatus = (raceId) => (getResult(raceId) ? 'vyhodnoceno' : 'připraveno');
