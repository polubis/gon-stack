/** Records what the browser would post for native forms, without navigating. */
export const captureSubmits = () => {
  const submits: { action: string; fields: Record<string, unknown> }[] = [];
  const listener = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    submits.push({
      action: form.getAttribute('action') ?? '',
      fields: Object.fromEntries(new FormData(form)),
    });
  };
  document.addEventListener('submit', listener);
  onTestFinished(() => document.removeEventListener('submit', listener));

  return submits;
};
