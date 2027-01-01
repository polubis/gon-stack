export type ResetResult =
  | { status: 'done' }
  | { status: 'link-invalid' }
  | { status: 'rejected'; message: string };
