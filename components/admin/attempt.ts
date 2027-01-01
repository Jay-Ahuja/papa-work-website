import { unstable_rethrow } from "next/navigation";

/** Runs a server action; a lost connection or server fault becomes a message, so nothing on the page is lost. */
export async function attempt<T>(action: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error); // redirects arrive as errors too
    return { error: "That didn't go through. Check your connection and try again." };
  }
}
