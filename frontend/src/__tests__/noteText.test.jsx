import { countTasks, countWords, downloadNote, formatDate, htmlToText } from '../utils/noteText';

describe('noteText', () => {
  test('htmlToText removes tags and keeps line breaks', () => {
    expect(htmlToText('<h2>Plan</h2><p>Buy <strong>milk</strong><br>and eggs</p>')).toBe(
      'Plan\nBuy milk\nand eggs'
    );
  });

  test('htmlToText accepts an empty note', () => {
    expect(htmlToText(null)).toBe('');
  });

  test('countTasks counts ticked checklist items', () => {
    const item = (checked) => `<li data-type="taskItem" data-checked="${checked}"><p>x</p></li>`;
    const html = `<ul data-type="taskList">${item(true)}${item(false)}</ul>`;
    expect(countTasks(html)).toEqual({ done: 1, total: 2 });
  });

  test('countWords ignores tags', () => {
    expect(countWords('<p>two <strong>words</strong></p>')).toBe(2);
    expect(countWords('<p></p>')).toBe(0);
  });

  test('htmlToText keeps indentation and empty lines in code', () => {
    const html = '<pre><code>  first\n\nsecond</code></pre><p>end</p>';
    expect(htmlToText(html)).toBe('  first\n\nsecond\nend');
    expect(countWords(html)).toBe(3);
  });

  test('formatDate gives a readable date', () => {
    expect(formatDate('2026-12-24T10:00:00')).toBe('24 Dec 2026');
  });

  test('downloadNote uses a file name that Windows accepts', () => {
    URL.createObjectURL = jest.fn(() => 'blob:note');
    URL.revokeObjectURL = jest.fn();
    let fileName;
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function saveName() {
        fileName = this.download;
      });

    downloadNote('Week 1: plan?', '<p>Hi</p>');

    expect(fileName).toBe('Week 1- plan-.txt');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:note');
    click.mockRestore();
  });
});
