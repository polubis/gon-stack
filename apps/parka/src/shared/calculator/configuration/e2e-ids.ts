export type CalculatorE2eId =
  | 'calculator:expression'
  | 'calculator:result'
  | 'calculator:equals'
  | 'calculator:cancel'
  | 'calculator:insert'
  | `calculator:open:${string}`
  | `calculator:key:${string}`;
