import { type CreateSafelistOptions } from './optimizer';
export type EufemiaCssOptimizerOptions = Pick<CreateSafelistOptions, 'components' | 'extensions' | 'sources'> & {
    /** Enable the optimizer. Defaults to `true`. */
    enabled?: boolean;
    /** Print detected components and byte savings after the build. */
    report?: boolean;
};
type ResolvedViteConfig = {
    root: string;
    logger: {
        info: (message: string) => void;
    };
};
export type EufemiaCssOptimizerPlugin = {
    name: string;
    apply: 'build' | (() => false);
    configResolved: (config: ResolvedViteConfig) => void;
    buildStart: () => void;
    transform: (css: string, id: string, options?: unknown) => Promise<{
        code: string;
        map: Record<string, unknown> | null;
    } | null>;
    closeBundle: () => void;
};
export declare function eufemiaCssOptimizer(options?: EufemiaCssOptimizerOptions): EufemiaCssOptimizerPlugin;
export {};
