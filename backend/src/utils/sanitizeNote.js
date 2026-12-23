const sanitizeHtml = require('sanitize-html');

// Only the tags the editor toolbar can produce. Anything else, such as <script>, is removed.
const options = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'em',
    'u',
    's',
    'mark',
    'h1',
    'h2',
    'h3',
    'ul',
    'ol',
    'li',
    'blockquote',
    'pre',
    'code',
    'hr',
    'a',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    ol: ['start'],
    // Checklists: the editor reads these to know which items are ticked
    ul: [{ name: 'data-type', values: ['taskList'] }],
    li: [
      { name: 'data-type', values: ['taskItem'] },
      { name: 'data-checked', values: ['true', 'false'] },
    ],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
};

module.exports = (html) => sanitizeHtml(html, options);
