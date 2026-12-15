// src/index.ts — public barrel for the bunny-tools module internals.
//
// Only client-safe symbols are exported here. Server actions
// (`*.Server.ts`) are imported directly by their consumers so the
// "use server" boundary is never accidentally re-exported into a client
// bundle.
//
// This barrel grows as each phase lands. Server actions (`*.Server.ts`) are
// imported directly by their consumers so the "use server" boundary is never
// accidentally re-exported into a client bundle.

// ── Contracts ──────────────────────────────────────────────────────────────
export * from "./types/BTTypes";

// ── Tool catalog metadata (client-safe) ────────────────────────────────────
export {
  BT_TOOLS,
  BT_TOOL_CATEGORY_LABELS,
  BT_TOOL_CATEGORY_ORDER,
  btGetTool,
  btGroupToolsByCategory,
} from "./modules/catalog/BTCatalog.tools";

// ── Shell configuration ────────────────────────────────────────────────────
export {
  BT_NAV_SECTIONS,
  BT_SHELL_CONFIG,
  BT_SHELL_THEME,
  type BTNavItem,
  type BTNavSection,
  type BTShellConfig,
  type BTShellProfile,
  type BTShellTheme,
} from "./modules/shell/BTShell.config";

// ── Pure helpers (client/server safe) ──────────────────────────────────────
export {
  BT_LIMITS,
  BT_VARIABLE_NAME_PATTERN,
  btClamp,
  btDefaultRunTitle,
  btErrorMessage,
  btGoogleEmbedSearchUrl,
  btGoogleSearchUrl,
  btIsProviderConfigError,
  btIsValidVariableName,
  btNormalizeVariableName,
  btResolveAiConfig,
  btSlugify,
  btTruncate,
  type BTResolvedAiConfig,
} from "./btFunctions";
export {
  btFindTemplateTokens,
  btMissingVariables,
  btRenderTemplate,
  btRenderTemplateChecked,
} from "./btFunctions.template";
export {
  btComposePrompt,
  btFormatInputBlock,
  btFormatVariableBlock,
  btHumanizeKey,
  btJoinPrompt,
} from "./btFunctions.prompt";
export {
  btCopyText,
  btDownloadJson,
  btDownloadText,
  btExportFilename,
  btExportFormat,
  btObjectRowsToMatrix,
  btOutputToText,
  btParseCsv,
  btParseCsvLine,
  btStructuredToMarkdown,
  btTitleCase,
  btToCsv,
  btToPgSql,
} from "./btFunctions.export";

// ── API guard constants ────────────────────────────────────────────────────
export {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
  btApiHeaders,
  btApiToken,
} from "./BTSecurity";

// ── Voice settings + text-to-speech ────────────────────────────────────────
export {
  BT_VOICE_PITCH_MAX,
  BT_VOICE_PITCH_MIN,
  BT_VOICE_RATE_MAX,
  BT_VOICE_RATE_MIN,
  BT_VOICE_SETTINGS_DEFAULTS,
  BT_VOICE_SETTINGS_KEY,
  btClampVoiceNumber,
  btNormalizeVoiceFavorites,
  btNormalizeVoiceSettings,
  type BTVoiceSettings,
  type BTVoiceSettingsPatch,
} from "./modules/voice/BTVoice.Types";
export {
  btGetSpeechServerSnapshot,
  btGetSpeechSnapshot,
  btListVoices,
  btLoadVoiceSettings,
  btPauseSpeech,
  btResolveVoice,
  btResumeSpeech,
  btSpeak,
  btSpeechChunks,
  btSpeechPlainText,
  btSpeechSupported,
  btStopSpeech,
  btSubscribeSpeech,
  type BTSpeakOptions,
  type BTSpeechSnapshot,
  type BTSpeechStatus,
} from "./modules/voice/BTVoice.Speech";
export {
  BTVoiceSettingsProvider,
  useBTVoiceSettings,
  type BTVoiceSettingsContextValue,
} from "./modules/voice/BTVoiceSettings.Context";
export {
  BTReadAloudButton,
  type BTReadAloudButtonProps,
} from "./modules/voice/BTVoice.Controls";

// ── Persistence ────────────────────────────────────────────────────────────
export { btDB, BTDatabase } from "./BTDatabase";
export { btDataDB, BTDataDatabase } from "./BTDataDatabase";
export { BTRepository, type BTCreateInput } from "./BTRepository";

