import {Fragment} from 'react';

// Question text with `backtick` spans shown as code. Built from React elements, never innerHTML,
// so text from user-made topics can't inject markup.
export default function Rich({text}) {
  return String(text ?? '').split(/`([^`]+)`/).map((part, i) =>
    i % 2 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>);
}
