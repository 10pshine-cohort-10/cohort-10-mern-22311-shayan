const TASKS = [
  'Tick this box',
  'Pick another colour at the top',
  'Go back and pin this note',
  'Switch to the board and drag it around',
  'Press Ctrl + K and type a few letters',
];

const taskItem = (text) => `<li data-type="taskItem" data-checked="false"><p>${text}</p></li>`;

// New users can add this note to try the app
export const EXAMPLE_NOTE = {
  title: 'Things to try here',
  color: 'sun',
  category: 'Start here',
  content:
    '<p>This note is yours. Change it, break it, or throw it away.</p>' +
    `<ul data-type="taskList">${TASKS.map(taskItem).join('')}</ul>`,
};
