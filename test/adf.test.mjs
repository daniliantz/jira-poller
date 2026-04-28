import assert from 'node:assert/strict';
import test from 'node:test';
import { jiraDescriptionToText } from '../dist/adf.js';

test('jiraDescriptionToText returns plain strings unchanged except trim', () => {
  assert.equal(jiraDescriptionToText('  hello  '), 'hello');
});

test('jiraDescriptionToText extracts text from Jira ADF', () => {
  const description = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Hello' }, { type: 'hardBreak' }, { type: 'text', text: 'world' }]
      },
      {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Item' }] }] }]
      }
    ]
  };

  assert.equal(jiraDescriptionToText(description), 'Hello\nworld\n\n- Item');
});
