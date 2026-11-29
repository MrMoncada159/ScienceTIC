/**
 * LAB QUEST 2.5D — Plugin Subsystem Boundary (Fase 10 & 11)
 * Capa: Plugins Internos, Minijuegos y Herramientas Educativas en Sandbox
 */

export {
  PLUGIN_CATEGORIES,
  PLUGIN_STATUSES,
  validatePluginContract,
  PluginEventBus,
  createPluginContext,
  createPluginManager
} from './pluginManager.js';

export {
  ARCADE_CHALLENGES,
  evaluateEquationCoefficients,
  arcadeEquationBalancerPlugin
} from './equationBalancerPlugin.js';

export {
  diagnosticProbePlugin,
  faultyMountPlugin,
  missingDependencySamplePlugin
} from './diagnosticPlugin.js';

export { periodicTablePlugin } from './periodicTablePlugin.js';
export { equationBalancerToolPlugin } from './equationBalancerToolPlugin.js';
export { titrationPlugin } from './titrationPlugin.js';
export { saltAnalysisPlugin } from './saltAnalysisPlugin.js';
export { pedagogicalModulePlugin } from './pedagogicalModulePlugin.js';

export const PLUGIN_LAYER_CONTRACT = Object.freeze({
  layerName: 'internal-plugins-and-tools',
  status: 'active-phase11',
  unlockPhase: 11,
  sandboxVersion: '1.1.0',
  errorBoundaryEnforced: true,
  resourceTrackingEnforced: true,
  registeredCorePlugins: Object.freeze([
    'arcade_equation_balancer',
    'periodic_table_explorer',
    'analytical_equation_balancer',
    'acid_base_titration_simulator',
    'qualitative_salt_analyzer',
    'pedagogical_path_module',
    'diagnostic_probe',
    'advanced_titration_analyzer'
  ])
});
