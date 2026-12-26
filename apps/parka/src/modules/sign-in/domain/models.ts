export type SignInResult =
  { status: 'redirected' } | { status: 'rejected'; message: string };
