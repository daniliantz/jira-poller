export function jiraDescriptionToText(description: unknown): string {
  if (!description) {
    return '';
  }

  if (typeof description === 'string') {
    return description.trim();
  }

  return walkAdf(description).replace(/\n{3,}/g, '\n\n').trim();
}

function walkAdf(node: unknown): string {
  if (!node || typeof node !== 'object') {
    return '';
  }

  const record = node as Record<string, unknown>;
  const type = record.type;

  if (type === 'text') {
    return typeof record.text === 'string' ? record.text : '';
  }

  if (type === 'hardBreak') {
    return '\n';
  }

  const content = Array.isArray(record.content) ? record.content.map(walkAdf).join('') : '';

  switch (type) {
    case 'paragraph':
    case 'heading':
      return `${content}\n\n`;
    case 'bulletList':
    case 'orderedList':
      return `${content}\n`;
    case 'listItem':
      return `- ${content.trim()}\n`;
    case 'blockquote':
      return content
        .split('\n')
        .filter(Boolean)
        .map((line) => `> ${line}`)
        .join('\n');
    case 'codeBlock':
      return `\n${content}\n\n`;
    case 'rule':
      return '\n---\n';
    default:
      return content;
  }
}
