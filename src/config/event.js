// Event defaults, artwork paths, quiz bank, wheel prompts, and reactions.
export const DEFAULT_REVEAL_AT_ISO = '2026-12-24T18:30:00.000Z'; // 25 December 2026, 00:00 Asia/Kolkata (IST)

export const SCENE_ARTWORK = {
  heroVillageTrain: '/assets/aistudio/image_777d8f15.png',
  auroraToyTrain: '/assets/aistudio/image_48bb9b13.png',
  mountainRedTrain: '/assets/aistudio/image_5e98eb90.png',
};

export const REACTION_EMOJIS = ['❤️', '🎄', '✨', '🥹', '😂', '🎁'];

export const WHEEL_CHALLENGES = [
  { id: 1, label: 'Sing a Christmas Song', prompt: 'Record a 15-second voice wish humming or singing your favorite carol!', color: '#C62835' },
  { id: 2, label: 'Share a Funny Memory', prompt: 'Tell a friend about the funniest moment you both survived this year.', color: '#123D30' },
  { id: 3, label: 'Tell a Holiday Joke', prompt: 'Drop your best (or worst) dad joke inside a secret Christmas note.', color: '#B45309' },
  { id: 4, label: 'Send Another Wish', prompt: 'Pick a friend who might not expect a message and surprise them right now!', color: '#1E3A5F' },
  { id: 5, label: 'Give a Compliment', prompt: 'Write one genuine thing you admire about another passenger on the train.', color: '#7F1D1D' },
  { id: 6, label: 'Name Your Anthem', prompt: 'Share the one song that defined 2026 for your friendship group.', color: '#14532D' },
  { id: 7, label: 'Movie Night Pick', prompt: 'Nominate the movie everyone must watch together this winter.', color: '#9A3412' },
  { id: 8, label: '2027 Wish Dare', prompt: 'Predict one awesome adventure the 10 friends will have next year!', color: '#1E40AF' },
];

export const QUIZ_QUESTIONS = [
  {
    id: 'q1',
    category: 'Christmas Traditions',
    question: 'At what exact local time in India (IST) does the Christmas Express unlock all secret gifts?',
    options: ['24 Dec, 11:59 PM IST', '25 Dec, 12:00 AM IST', '25 Dec, 06:00 AM IST', '25 Dec, 12:00 PM IST'],
    answerIndex: 1,
  },
  {
    id: 'q2',
    category: 'Marvel Trivia',
    question: 'Which metal powers the shield carried by Captain America?',
    options: ['Adamantium', 'Vibranium', 'Uru', 'Titanium'],
    answerIndex: 1,
  },
  {
    id: 'q3',
    category: 'Movies',
    question: 'In "Home Alone", where is Kevin McCallister’s family flying when they accidentally leave him behind?',
    options: ['London', 'Rome', 'Paris', 'Zurich'],
    answerIndex: 2,
  },
  {
    id: 'q4',
    category: 'Marvel Trivia',
    question: 'What is the name of Thor’s enchanted hammer forged in the heart of a dying star?',
    options: ['Stormbreaker', 'Gungnir', 'Mjolnir', 'Hofund'],
    answerIndex: 2,
  },
  {
    id: 'q5',
    category: 'Music',
    question: 'Which classic holiday song opens with the line "You better watch out, you better not cry"?',
    options: ['Jingle Bell Rock', 'Santa Claus Is Comin’ to Town', 'Let It Snow!', 'Frosty the Snowman'],
    answerIndex: 1,
  },
  {
    id: 'q6',
    category: 'Christmas Traditions',
    question: 'In which country did the modern tradition of decorating an indoor Christmas tree originate?',
    options: ['Norway', 'Germany', 'Switzerland', 'Austria'],
    answerIndex: 1,
  },
  {
    id: 'q7',
    category: 'Marvel Trivia',
    question: 'What is the name of the mystical headquarters guarded by Doctor Strange in New York?',
    options: ['Stark Tower', 'Sanctum Sanctorum', 'Baxter Building', 'X-Mansion'],
    answerIndex: 1,
  },
  {
    id: 'q8',
    category: 'Movies',
    question: 'In "The Polar Express", what is the very first gift of Christmas chosen by the boy?',
    options: ['A wooden train', 'A silver sleigh bell', 'A golden compass', 'A red scarf'],
    answerIndex: 1,
  },
  {
    id: 'q9',
    category: 'Marvel Trivia',
    question: 'What cassette tape title does Star-Lord keep playing during his galactic adventures?',
    options: ['Awesome Mix Vol. 1', 'Starlight Hits 1984', 'Cosmic Jamz Tape A', 'Galaxy Gold Vol. 2'],
    answerIndex: 0,
  },
  {
    id: 'q10',
    category: 'Christmas Traditions',
    question: 'How many reindeer pull Santa’s sleigh in the classic poem, including Rudolph?',
    options: ['Seven', 'Eight', 'Nine', 'Ten'],
    answerIndex: 2,
  },
];
