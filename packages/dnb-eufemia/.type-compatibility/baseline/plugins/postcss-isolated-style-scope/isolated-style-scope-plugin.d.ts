export = postcssIsolateStyle;
declare function postcssIsolateStyle(opts?: {}): {
    postcssPlugin: string;
    Once(root: any, { result }: {
        result: any;
    }): void;
};
declare namespace postcssIsolateStyle {
    let postcss: boolean;
}
