declare const brandSymbol: unique symbol;

export type Branded<T, Brand extends string> = T & {
  readonly [brandSymbol]: Brand;
};
