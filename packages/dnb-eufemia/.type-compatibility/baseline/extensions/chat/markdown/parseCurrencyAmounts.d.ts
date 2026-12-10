export type CurrencyAmount = {
    value: number;
    currency: string;
    decimals: number;
};
export type CurrencyTextContext = {
    before: string;
    after: string;
};
export declare function createCurrencyParser(locale: string, defaultCurrency: string): (text: string, _incomplete?: boolean, _context?: CurrencyTextContext) => Array<string | CurrencyAmount>;
