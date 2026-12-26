// `oxlint/plugins-dev` does not export the rule types, so derive them.
import type { RuleTester } from 'oxlint/plugins-dev';

export type Rule = Parameters<RuleTester['run']>[1];
export type Context = Parameters<NonNullable<Rule['create']>>[0];
export type Visitor = ReturnType<NonNullable<Rule['create']>>;
export type NodeOf<K extends keyof Visitor> = Parameters<
  NonNullable<Visitor[K]>
>[0];
