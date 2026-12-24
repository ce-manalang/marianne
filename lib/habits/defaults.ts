/** My recurring items from Basecamp. Times are placeholders to edit in the app. */
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

export const DEFAULT_HABITS = [
  { name: "gallery", prompt: "How was yesterday? Look back at the journal and photos.", days: EVERY_DAY, time_of_day: "08:00" },
  { name: "dsu", prompt: "What did you do, what's next, and is anything blocking you?", days: WEEKDAYS, time_of_day: "09:00" },
  { name: "pray", prompt: "What did you pray about?", days: EVERY_DAY, time_of_day: "07:00" },
  { name: "bp", prompt: "What did you read in the Bible today?", days: EVERY_DAY, time_of_day: "07:30" },
  { name: "acfiles cleanup", prompt: "Which photos and videos did you move to the cloud?", days: EVERY_DAY, time_of_day: "12:00" },
  { name: "savings update", prompt: "What changed in your savings?", days: EVERY_DAY, time_of_day: "13:00" },
  { name: "basket", prompt: "Any Caitlin Clark, Alex Eala or workout updates?", days: EVERY_DAY, time_of_day: "17:00" },
  { name: "tokyo", prompt: "What moved forward on the Tokyo backlog?", days: EVERY_DAY, time_of_day: "18:00" },
  { name: "read", prompt: "What did you read?", days: EVERY_DAY, time_of_day: "19:00" },
  { name: "draw", prompt: "What did you draw?", days: EVERY_DAY, time_of_day: "20:00" },
  { name: "zine", prompt: "What did you write?", days: EVERY_DAY, time_of_day: "20:30" },
];
