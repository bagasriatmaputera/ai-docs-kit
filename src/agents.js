export const START_MARKER = '<!-- ai-docs:managed:start -->';
export const END_MARKER = '<!-- ai-docs:managed:end -->';

/**
 * Build AGENTS.md from the kit-managed block and the project section.
 * - No existing file: managed block followed by the project section.
 * - Existing file with markers: only the text between the markers is replaced.
 * - Existing file without markers: the managed block is inserted at the top and the
 *   existing content is kept, unchanged, below it as the project's own rules.
 */
export function composeAgents(existing, managedBlock, projectSection) {
  const block = `${START_MARKER}\n${managedBlock.trim()}\n${END_MARKER}`;

  if (existing === null) {
    return { content: `${block}\n\n${projectSection.trim()}\n`, mode: 'created' };
  }

  const start = existing.indexOf(START_MARKER);
  const end = existing.indexOf(END_MARKER);
  if (start >= 0 && end > start) {
    const content = existing.slice(0, start) + block + existing.slice(end + END_MARKER.length);
    return { content, mode: 'block-replaced' };
  }
  if (start >= 0 || end >= 0) {
    return { content: null, mode: 'broken-markers' };
  }

  return { content: `${block}\n\n${existing.replace(/^﻿/, '').trimStart()}`, mode: 'merged' };
}
