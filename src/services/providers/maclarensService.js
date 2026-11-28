const jokes = [
  'I told an architect to draw the shortest route to the booth. He came back with a mezzanine.',
  'The jukebox takes two kinds of payment: quarters and promises to stop singing.',
  'A detective walks into a bar. The bartender asks for a tip. The detective opens a notebook.',
];
const notebook = [
  'We kept a spare chair by the corner booth. Somebody always turned up after we thought the table was full.',
  'The opening receipt stayed in the till. The coat ledger stayed by the door. Check both when you need to put the night in order.',
  'We filed the drafts and the signed notes separately. Check the signatures before you say who wrote a line.',
];
export const maclarensService = {
  pick(kind, index) {
    const items = kind === 'joke' ? jokes : notebook;
    return { text: items[index % items.length], source: 'Original pub fiction' };
  },
};
