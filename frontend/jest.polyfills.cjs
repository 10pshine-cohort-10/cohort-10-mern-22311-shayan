// Things that every browser has but jsdom does not
const { TextEncoder, TextDecoder } = require('node:util');

Object.assign(globalThis, { TextEncoder, TextDecoder });

// Opens the dialog and moves the cursor into it
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
  this.querySelector('input, button').focus();
};

// jsdom has no layout, so there is nothing to scroll and every size is zero
const noSize = () => ({ top: 0, right: 0, bottom: 0, left: 0 });
Element.prototype.scrollIntoView = () => {};
Element.prototype.setPointerCapture = () => {};
Range.prototype.getClientRects = () => [];
Range.prototype.getBoundingClientRect = noSize;
