/**
 * True when telemetry is switched off: the tool's own variable set to
 * `0|false|off|no`, the cross-tool `DO_NOT_TRACK` convention, or a CI
 * environment. Has no imports, so the skills CLI can use it without loading
 * the MCP server.
 */
export declare function isTelemetryOptedOut(env: NodeJS.ProcessEnv, variable: string): boolean;
