import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LoadingScreen } from "@/components/ui/loading-screen";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    try {
      let user = null;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!error && data?.user) {
          user = data.user;
        }
      } catch (e) {
        console.warn("supabase.auth.getUser error in beforeLoad:", e);
      }

      if (!user) {
        try {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            user = data.session.user;
          }
        } catch (e) {
          console.warn("supabase.auth.getSession error in beforeLoad:", e);
        }
      }

      if (!user) {
        throw redirect({ to: "/auth" });
      }

      return { user };
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        ("to" in err || "href" in err || "isRedirect" in err || err.status === 302 || err.status === 307 || err.routerCode)
      ) {
        throw err;
      }
      throw redirect({ to: "/auth" });
    }
  },
  pendingComponent: () => <LoadingScreen message="Authenticating session..." />,
  component: () => (
    <Suspense fallback={<LoadingScreen message="Loading workspace components..." />}>
      <Outlet />
    </Suspense>
  ),
});

