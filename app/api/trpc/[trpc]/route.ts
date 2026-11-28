import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { cookies } from "next/headers";
import { appRouter } from "@/server/api/trpc/router";
import { getRepositories } from "@/server/data/repositoryStore";

function handler(request: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: async () => ({
      guestId: (await cookies()).get("guest_id")?.value ?? null,
      repositories: getRepositories(),
    }),
  });
}
export { handler as GET, handler as POST };
