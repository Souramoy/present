// Predefined friend identities matching the seeded rows in Neon PostgreSQL.
// Users may only register and sign in using one of these 10 identities.
export const PREDEFINED_FRIENDS = [
  { name: 'Souramoy', characterKey: 'iron-man', seatNumber: '01' },
  { name: 'Sayak', characterKey: 'spider-man', seatNumber: '02' },
  { name: 'Sreyasree', characterKey: 'thor', seatNumber: '03' },
  { name: 'rupsa', characterKey: 'captain-america', seatNumber: '04' },
  { name: 'Sahil', characterKey: 'hulk', seatNumber: '05' },
  { name: 'Anupam', characterKey: 'doctor-strange', seatNumber: '06' },
  { name: 'Sagnik', characterKey: 'black-panther', seatNumber: '07' },
  { name: 'Sayan', characterKey: 'loki', seatNumber: '08' },
  { name: 'Sourav', characterKey: 'scarlet-witch', seatNumber: '09' },
  { name: 'Srijan', characterKey: 'star-lord', seatNumber: '10' },
];

export const ALLOWED_FRIEND_NAMES = new Set(PREDEFINED_FRIENDS.map((f) => f.name));
