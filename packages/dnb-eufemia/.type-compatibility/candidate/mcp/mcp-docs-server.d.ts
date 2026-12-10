/**
 * Eufemia Docs MCP Server — runtime-agnostic core.
 *
 * This module deliberately avoids importing any Node built-ins so that the
 * shared core stays runtime-agnostic and importable in non-Node runtimes.
 * The Node-only stdio entry point lives in `./mcp-server.ts` and the local
 * Express HTTP server lives in `./mcp-http-server.ts`.
 */
import { z } from 'zod';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { type DocsSource } from '../../baseline/mcp/docs-source';
type ToolResult = CallToolResult;
export declare const MAX_SEARCH_QUERY_LENGTH = 10000;
/**
 * Backwards-compatible wrapper: validates a Node docs directory by path.
 * Throws an immediate, clear error when the directory is missing or not a
 * directory; otherwise delegates to {@link validateDocsSource}.
 */
export declare function validateDocsRoot(docsRootAbs: string): Promise<void>;
/** Existence checks that use the same lookup as the docs tools. */
export type UsageResolver = {
    /** Takes the name as the caller passed it, not lowercased. */
    component: (name: string) => Promise<boolean>;
    /** Doc name of the component, matched ignoring case and hyphens, or null. */
    componentDocName: (name: string) => Promise<string | null>;
    docsFile: (path: string) => Promise<boolean>;
    docsDir: (path: string) => Promise<boolean>;
};
export declare function createUsageResolver(source: DocsSource): UsageResolver;
declare const EmptyInput: z.ZodObject<{}, z.core.$strip>;
export declare const AGENT_SKILL_NAMES: readonly ['eufemia-components', 'eufemia-compose', 'eufemia-accessibility', 'eufemia-review', 'eufemia-migrate', 'eufemia-portal-content'];
export declare const DocsMetaInput: z.ZodObject<{
    skill: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        "eufemia-accessibility": "eufemia-accessibility";
        "eufemia-components": "eufemia-components";
        "eufemia-compose": "eufemia-compose";
        "eufemia-migrate": "eufemia-migrate";
        "eufemia-portal-content": "eufemia-portal-content";
        "eufemia-review": "eufemia-review";
    }>>>;
}, z.core.$strip>;
declare const DocsReadInput: z.ZodObject<{
    path: z.ZodString;
}, z.core.$strip>;
export declare const DocsSearchInput: z.ZodObject<{
    query: z.ZodPreprocess<z.ZodString, unknown>;
    limit: z.ZodDefault<z.ZodNumber>;
    prefix: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const DocsListInput: z.ZodObject<{
    prefix: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
declare const ComponentNameInput: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strip>;
type DocsReadInputType = z.infer<typeof DocsReadInput>;
type DocsListInputType = z.infer<typeof DocsListInput>;
type DocsSearchInputType = z.infer<typeof DocsSearchInput>;
type ComponentNameInputType = z.infer<typeof ComponentNameInput>;
type EmptyInputType = z.infer<typeof EmptyInput>;
type DocsMetaInputType = z.infer<typeof DocsMetaInput>;
type DocsToolHandlers = {
    docsEntry: (_input: EmptyInputType) => Promise<ToolResult>;
    docsMeta: (_input: DocsMetaInputType) => Promise<ToolResult>;
    portalContentWorkflow: (_input: EmptyInputType) => Promise<ToolResult>;
    reviewRules: (_input: EmptyInputType) => Promise<ToolResult>;
    docsIndex: (_input: EmptyInputType) => Promise<ToolResult>;
    docsList: (input: DocsListInputType) => Promise<ToolResult>;
    docsRead: (input: DocsReadInputType) => Promise<ToolResult>;
    docsSearch: (input: DocsSearchInputType) => Promise<ToolResult>;
    componentFind: (input: ComponentNameInputType) => Promise<ToolResult>;
    componentDoc: (input: ComponentNameInputType) => Promise<ToolResult>;
    componentApi: (input: ComponentNameInputType) => Promise<ToolResult>;
    componentProps: (input: ComponentNameInputType) => Promise<ToolResult>;
    source: DocsSource;
    /**
     * Convenience accessor for Node deployments. Equals the absolute docs root
     * when the tools were created with `{ docsRoot }`; otherwise mirrors the
     * source `label` so log lines stay readable.
     */
    docsRoot: string;
};
export declare function createDocsTools(options?: {
    docsRoot?: string;
    source?: never;
} | {
    source: DocsSource;
    docsRoot?: never;
} | {
    docsRoot?: string;
    source?: DocsSource;
}): DocsToolHandlers;
export declare const DOCS_SERVER_INSTRUCTIONS = "Follow Eufemia's documented patterns and defaults. A prop's availability does not make every customization recommended. Read and follow usageGuidance and prop-specific notes returned by component tools. Customizations beyond documented patterns need a use case approved by DNB UX. Read the relevant component documentation before choosing a custom appearance, content structure, or interaction pattern.";
export type DocsMeta = {
    eufemiaVersion: string;
    generatedAt: string;
    commit: string;
};
export declare function createServerInfo(eufemiaVersion?: string): {
    name: string;
    version: string;
};
export declare function readDocsMeta(source: DocsSource): Promise<DocsMeta>;
export declare function registerDocsTools(server: McpServer, tools: DocsToolHandlers, options?: {
    onToolCall?: (toolName: string, input: unknown) => void;
}): void;
export declare function createDocsServer(options?: {
    docsRoot?: string;
    onToolCall?: (toolName: string, input: unknown) => void;
}): Promise<{
    server: McpServer;
    tools: DocsToolHandlers;
}>;
export {};
