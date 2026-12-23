// Turns the saved HTML into plain text. DOMParser does not run any scripts.
export function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  doc.querySelectorAll('br').forEach((el) => el.replaceWith('\n'));
  doc.querySelectorAll('p, h1, h2, h3, li, pre, blockquote').forEach((el) => el.append('\n'));
  return doc.body.textContent.replace(/\n{2,}/g, '\n').trim();
}

// Counts the ticked items of the checklists in a note
export function countTasks(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const items = [...doc.querySelectorAll('li[data-type="taskItem"]')];
  const done = items.filter((item) => item.dataset.checked === 'true').length;
  return { done, total: items.length };
}

export function countWords(html) {
  const text = htmlToText(html);
  return text ? text.split(/\s+/).length : 0;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function downloadNote(title, html) {
  const blob = new Blob([`${title}\n\n${htmlToText(html)}\n`], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // Windows does not allow these characters in file names
  link.download = `${title.replace(/[\\/:*?"<>|]/g, '-')}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
