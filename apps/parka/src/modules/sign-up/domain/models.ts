export type SignUpResult =
  | { status: 'redirected' }
  | { status: 'pending-confirmation' }
  | { status: 'rejected'; message: string };
