import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { authService } from "@/services/authService";
import { Loader2 } from "lucide-react";

/**
 * Root Page - Smart Router
 * 
 * This page acts as an intelligent router based on authentication state:
 * - If user is logged in → Redirect to /dashboard
 * - If user is not logged in → Redirect to /login
 * 
 * This ensures users always land in the right place and provides
 * a seamless authentication experience.
 */
export default function HomePage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        console.log("=== ROOT PAGE: Checking authentication ===");
        
        // Check if user has an active session
        const session = await authService.getCurrentSession();
        
        if (session) {
          // User is logged in, redirect to dashboard
          console.log("=== Session found, redirecting to /dashboard ===");
          router.push("/dashboard");
        } else {
          // User is not logged in, redirect to login page
          console.log("=== No session found, redirecting to /login ===");
          router.push("/login");
        }
      } catch (error) {
        console.error("=== Error checking authentication ===", error);
        // On error, default to login page
        router.push("/login");
      } finally {
        setChecking(false);
      }
    };

    checkAuthAndRedirect();
  }, [router]);

  // Show loading state while checking authentication
  return (
    <>
      <Head>
        <title>POS System</title>
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    </>
  );
}
