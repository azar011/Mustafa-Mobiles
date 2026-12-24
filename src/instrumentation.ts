import type { Instrumentation } from "next";

// Every unhandled server error as one searchable line in the host's logs.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string };
  console.error(
    JSON.stringify({
      level: "error",
      message: err.message,
      digest: err.digest,
      method: request.method,
      path: request.path.split("?")[0],
      route: context.routePath,
      stack: err.stack,
      at: new Date().toISOString(),
    })
  );
};
