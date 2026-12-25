import { icon } from './icons.js';

export function createControls(root) {
  const $ = (selector) => root.querySelector(selector);
  const all = (selector) => Array.from(root.querySelectorAll(selector));
  const mark = (b, val) => b.setAttribute('aria-pressed', String(!!val));
  function annotate(b, label) {
    b.title = label;
    b.setAttribute('aria-label', label);
  }
  const tick = '<span class="badge">' + icon('check', 13) + '</span>';
  let noticeTimer;
  function notify(text) {
    let n = $('#notice');
    clearTimeout(noticeTimer);
    n.textContent = text;
    n.hidden = false;
    noticeTimer = setTimeout(() => (n.hidden = true), 2450);
  }
  const btn = (el, title, html, cb) => {
    let b = document.createElement('button');
    annotate(b, title);
    b.innerHTML = html;
    b.onclick = cb;
    $(el).append(b);
    return b;
  };
  // Keep horizontal shelves reachable on phones and with a keyboard.
  function revealSelection(shelf) {
    const active = shelf.querySelector('[aria-pressed="true"]');
    if (!active) shelf.scrollLeft = 0;
    else if (
      active.offsetLeft < shelf.scrollLeft ||
      active.offsetLeft + active.offsetWidth > shelf.scrollLeft + shelf.clientWidth + 1
    )
      shelf.scrollLeft = active.offsetLeft - (shelf.clientWidth - active.offsetWidth) / 2;
  }
  function clearNotice() {
    clearTimeout(noticeTimer);
    $('#notice').hidden = true;
  }
  return { $, all, mark, annotate, tick, notify, btn, revealSelection, clearNotice };
}
