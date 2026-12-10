import { kitCommand } from './paths.js';
import { loadProjectConfig } from './project-config.js';

/** The command a project uses to run the kit: `kit.command` from its project-config, else this version's. */
export function projectKitCommand(root) {
  try {
    const command = loadProjectConfig(root).config.kit?.command;
    return typeof command === 'string' && command.trim() ? command.trim() : kitCommand();
  } catch {
    return kitCommand();
  }
}
