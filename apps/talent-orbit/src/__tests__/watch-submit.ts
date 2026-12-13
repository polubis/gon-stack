/** What the browser would send: `null` when the page blocked the submission. */
export const watchSubmit = () => {
  const sent: { current: Record<string, FormDataEntryValue> | null } = {
    current: null,
  };
  const listener = (event: SubmitEvent) => {
    if (!event.defaultPrevented) {
      sent.current = Object.fromEntries(
        new FormData(event.target as HTMLFormElement),
      );
    }
    event.preventDefault();
  };
  window.addEventListener('submit', listener);
  onTestFinished(() => window.removeEventListener('submit', listener));

  return sent;
};
