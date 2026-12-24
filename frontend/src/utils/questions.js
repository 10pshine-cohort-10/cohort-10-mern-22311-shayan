const QUESTIONS = [
  'What made you laugh today?',
  'What are you putting off?',
  'What did you learn this week?',
  'Who should you call soon?',
  'What would make tomorrow easier?',
  'Which idea keeps coming back?',
  'What went better than you expected?',
  'What would you do with a free Sunday?',
  'What do you want to remember about today?',
];

// Starts at a different question every day
export const questionAt = (count) => QUESTIONS[(new Date().getDate() + count) % QUESTIONS.length];

// Opens a new note with the question as its title
export const questionLink = (question) => `/notes/new?${new URLSearchParams({ title: question })}`;
