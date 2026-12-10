import { kitCommand } from './paths.js';
import { bullets, toYaml } from './render.js';

export const DEFAULT_REPORT_FORMAT = 'New Update / Issue / Fixed';
export const SCOPE_STRATEGIES = ['route-prefix', 'folder', 'package', 'manual'];

/** Default answers for a preset; CLI flags and prompts override them. */
export function defaultAnswers(preset, { name, description }) {
  return {
    preset: preset.id,
    claude: true,
    kit: { command: kitCommand() },
    project: { name, description: description ?? '' },
    language: { docs: 'en', triggers: ['en', 'id'] },
    sourceOfTruth: [...preset.sourceOfTruth],
    commands: { ...preset.commands },
    architectureRules: [...preset.architectureRules],
    highRiskAreas: [],
    protectedInvariants: [],
    testingNotes: [...preset.testingNotes],
    ui: { enabled: preset.ui.enabled, qaWidths: [...preset.ui.qaWidths] },
    commit: { scopeStrategy: preset.commit.scopeStrategy, scopeSource: preset.commit.scopeSource, scopes: [] },
    report: { format: DEFAULT_REPORT_FORMAT },
    check: {
      pathRoots: [...preset.check.pathRoots],
      extensions: [...preset.check.extensions],
      routerMaxKB: 15,
      maxFileKB: 40,
      domainMaxKB: 30,
      staleDays: 90,
      domainRequiredHeadings: ['Scope And Ownership', 'Source Of Truth', 'Focused Verification'],
    },
    modules: { maintenance: false, sop: false },
  };
}

/** The object written as YAML into docs/ai/project-config.md. */
export function projectConfig(answers) {
  const { preset, claude, ...config } = answers;
  return config;
}

/** Variables available to owned templates. */
export function templateVars(answers, presetLabel, date) {
  const notConfigured = '(not configured; set it in docs/ai/project-config.md)';
  return {
    kitCommand: answers.kit?.command || kitCommand(),
    projectName: answers.project.name,
    projectDescription: answers.project.description || 'Pending: one sentence on what this project does and for whom.',
    stackLabel: presetLabel,
    preset: answers.preset,
    date,
    projectConfigYaml: toYaml(projectConfig(answers)),
    uiRoutingRows: answers.ui.enabled ? '- UI page creation or change: `docs/ai/05-ui-standards.md`.\n' : '',
    architectureRulesBullets: bullets(
      answers.architectureRules,
      '> Pending: add the core coding rules here and under `architectureRules` in `docs/ai/project-config.md`.',
    ),
    protectedInvariantsBullets: bullets(
      answers.protectedInvariants,
      '> Pending: add rules no task may change without explicit approval (also list them under `protectedInvariants` in `docs/ai/project-config.md`).',
    ),
    testCommand: answers.commands.test || notConfigured,
    testSingleCommand: answers.commands.testSingle || notConfigured,
  };
}
