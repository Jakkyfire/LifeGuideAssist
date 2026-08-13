import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/chat/")({
  loader: () => {
    const newThreadId = crypto.randomUUID();
    throw redirect({ to: "/chat/$threadId", params: { threadId: newThreadId } });
  },
  component: () => null,
});
