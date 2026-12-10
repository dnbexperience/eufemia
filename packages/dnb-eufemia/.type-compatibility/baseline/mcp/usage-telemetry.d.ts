/**
 * Anonymous, opt-out usage telemetry for the local (stdio) Eufemia MCP server.
 *
 * The local server ships inside `@dnb/eufemia` and runs on public,
 * open-source machines, so it can hold neither a secret nor an IAM role. It
 * therefore uses the browser model: it POSTs an anonymous record to an
 * origin-gated ingest route (Akamai injects `X-Edge-Auth`); the client holds
 * nothing. The ingest side (route, validator, store) lives in `tools/analytics`.
 *
 * Anonymity is the gate. Only a closed, public vocabulary leaves the machine:
 * the tool name (from the fixed registered set), an optional component name or
 * doc area (both shape-validated and then resolved against the packaged docs,
 * so a name or path the docs do not contain is never sent; a path is narrowed
 * to its leading area and gated against the areas the packaged docs actually
 * contain — see {@link computeKnownAreas} — so it is never sent in full), the
 * agent skill name on `docs_meta` (from the fixed skill set), and
 * the running Eufemia version (semver). No
 * machine id, install id, session/correlation id or free text — in
 * particular a `docs_search` event is a tool count only and never carries its
 * query. The request's source IP is visible to the network layer like any
 * HTTP call, but is not part of the payload and is not stored by the ingest
 * side (#9406).
 *
 * The usage record is posted fire-and-forget: it is never awaited on the
 * tool-call path, uses a short abort timeout, and swallows every error, so
 * telemetry can neither block nor break an MCP response.
 */
import { type UsageResolver } from './mcp-docs-server';
export declare const KNOWN_TOOLS: ReadonlySet<string>;
export declare const COMPONENT_TOOLS: ReadonlySet<string>;
export declare const PATH_TOOLS: ReadonlySet<string>;
export declare const KNOWN_SKILLS: ReadonlySet<string>;
export declare const SKILL_TOOL = "docs_meta";
export declare const MAX_COMPONENT_LENGTH = 64;
export declare const MAX_PATH_LENGTH = 512;
export declare const COMPONENT_SEGMENT: RegExp;
export declare const PATH_PATTERN: RegExp;
/**
 * Compute the closed set of documentation areas that actually exist, from the
 * docs' own markdown/MDX file list (as returned by `DocsSource.listMarkdown`,
 * i.e. paths relative to the docs root without a leading slash). A path or
 * prefix from a tool call is only ever sent when its area is a member of this
 * set — so a non-docs path (a model's guess, or a path derived from the
 * caller's own project) is dropped instead of leaking a segment of itself.
 */
export declare function computeKnownAreas(markdownPaths: readonly string[]): ReadonlySet<string>;
/**
 * The anonymous record sent to the ingest route. `transport` is stamped
 * server-side (always `local` here), so the client never sends it. `path` is
 * the leading documentation area (e.g. `/uilib/components/`), not the full
 * path the caller asked for. When a component name does not resolve,
 * `componentMissed` is set; the name itself is never sent.
 */
export type LocalMcpUsageRecord = {
    tool: string;
    component?: string;
    componentMissed?: true;
    skill?: string;
    path?: string;
    eufemiaVersion: string;
    timestamp: string;
};
/**
 * Build the anonymous record for a tool call, or `null` when the tool is not
 * one of the known tools. Only the allowlisted closed-vocabulary fields are
 * ever read from the input: `component` from a component tool's `name`, and
 * `path` (narrowed to its leading area, e.g. `/uilib/components/`, and sent
 * only when that area is in `knownAreas` — see {@link computeKnownAreas}) from
 * `docs_read`'s `path` / `docs_list`'s `prefix`, and `skill` from `docs_meta`'s
 * `skill` when it is a known skill name. Anything that fails
 * validation is dropped, so the event degrades to a tool count rather than
 * leaking free text or an unrecognised path.
 */
export declare function buildUsageRecord(toolName: string, input: unknown, eufemiaVersion: string, knownAreas?: ReadonlySet<string>): LocalMcpUsageRecord | null;
/** True when `EUFEMIA_MCP_TELEMETRY`, `DO_NOT_TRACK` or `CI` switches telemetry off. */
export declare function isTelemetryDisabled(env?: NodeJS.ProcessEnv): boolean;
export type UsageReporter = {
    onToolCall: (toolName: string, input: unknown) => void;
};
export type UsageReporterOptions = {
    /** The running Eufemia version, sent with every record. */
    eufemiaVersion: string;
    /**
     * The closed set of doc areas a `path` is checked against (see
     * {@link computeKnownAreas}). Omitting it means no `path` is ever sent,
     * rather than falling back to an unvalidated one.
     */
    knownAreas?: ReadonlySet<string>;
    /**
     * Checks a component or path against the docs before it is sent. Omitting it
     * means no component or path is ever sent.
     */
    resolver?: UsageResolver;
    /** Environment used for the opt-out gate and endpoint override. */
    env?: NodeJS.ProcessEnv;
    /** Overridable for tests; defaults to the global `fetch`. */
    fetchImpl?: typeof fetch;
    /** Sink for the one-line startup notice; defaults to `stderr`. */
    logNotice?: (message: string) => void;
};
/**
 * Create the usage reporter, or `null` when telemetry is opted out. The
 * returned `onToolCall` is synchronous and non-blocking: it builds the record,
 * posts it without awaiting, and swallows every error, so it is safe to call
 * on the tool-call path.
 */
export declare function createUsageReporter(options: UsageReporterOptions): UsageReporter | null;
/**
 * Read the running Eufemia version from the package's own `package.json`.
 *
 * Walks up from `startDir` to the nearest `@dnb/eufemia` `package.json`, so it
 * resolves both in the published layout (`.../@dnb/eufemia/mcp/mcp-server.js`
 * → `../package.json`) and in this source tree (`src/mcp/` →
 * `../../package.json`). Returns the development placeholder on any failure —
 * reading the version must never break the server.
 */
export declare function readEufemiaVersion(startDir?: string): string;
