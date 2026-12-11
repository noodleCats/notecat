/** The error's name and message, plus its stack if there is one */
function formatError(error: Error): string {
  const heading = `${error.name}: ${error.message}`;
  // V8 starts the stack with the heading, other engines don't
  return error.stack?.startsWith(heading)
    ? error.stack
    : [heading, error.stack].filter(Boolean).join("\n");
}

/** Formats an error along with everything in its chain of causes */
export function formatErrorChain(error: Error): string {
  const parts = [formatError(error)];
  // Nothing stops a chain from looping back on itself
  const seen = new Set([error]);

  let { cause } = error;
  while (cause instanceof Error && !seen.has(cause)) {
    parts.push(`Caused by: ${formatError(cause)}`);
    seen.add(cause);
    cause = cause.cause;
  }

  // Anything can be thrown, so the chain may end in something else
  if (cause !== undefined && !(cause instanceof Error))
    parts.push(`Caused by: ${String(cause)}`);

  return parts.join("\n\n");
}
