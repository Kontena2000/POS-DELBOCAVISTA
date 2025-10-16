import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Loader2, Smartphone, Hash, ArrowRight } from "lucide-react";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { posAuthService } from "@/services/posAuthService";

/**
 * Unified Login Page
 * 
 * Two login modes:
 * 1. Staff Mode (Default): Phone + PIN for quick POS access
 * 2. Admin Mode: Email + Password for secure admin panel access
 */
export default function LoginPage() {
  const router = useRouter();
  const [loginMode, setLoginMode] = useState<"staff" | "admin">("staff");
  
  // Staff login fields
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  
  // Admin login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check if user is already authenticated on page load
  useEffect(() => {
    const checkExistingSession = async () => {
      try {
        const session = await authService.getCurrentSession();
        if (session) {
          router.push("/dashboard");
        }
      } catch (err) {
        console.error("Session check error:", err);
      }
    };

    checkExistingSession();
  }, [router]);

  // Clear error when switching modes
  useEffect(() => {
    setError("");
  }, [loginMode]);

  /**
   * Handle staff login (Phone + PIN)
   */
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      console.log("=== STAFF LOGIN ATTEMPT ===");
      console.log("Phone:", phone);
      
      const result = await posAuthService.authenticateWithPhonePin(phone, pin);

      if (!result.success || !result.user) {
        setError(result.error || "Invalid phone number or PIN. Please try again.");
        setLoading(false);
        return;
      }

      console.log("=== STAFF LOGIN SUCCESS ===");
      console.log("User:", result.user.name);
      console.log("Role:", result.user.role);

      // Redirect to dashboard
      router.push("/dashboard");

    } catch (err: any) {
      console.error("=== STAFF LOGIN ERROR ===", err);
      setError(err.message || "An error occurred. Please try again.");
      setLoading(false);
    }
  };

  /**
   * Handle admin login (Email + Password)
   */
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      console.log("=== ADMIN LOGIN ATTEMPT ===");
      console.log("Email:", email);
      
      const result = await authService.signIn(email, password);
      
      if (result.error) {
        console.error("=== AUTH ERROR ===", result.error);
        
        if (result.error.message.includes("Invalid login credentials")) {
          setError("Invalid email or password. Please check your credentials and try again.");
        } else if (result.error.message.includes("Email not confirmed")) {
          setError("Please confirm your email address before logging in.");
        } else {
          setError(result.error.message);
        }
        setLoading(false);
        return;
      }

      if (!result.user) {
        setError("Login failed. Please try again.");
        setLoading(false);
        return;
      }

      console.log("=== AUTH SUCCESS ===");
      
      await new Promise(resolve => setTimeout(resolve, 500));

      const userRecord = await userService.getCurrentUser();
      
      if (!userRecord) {
        console.error("=== USER RECORD NOT FOUND ===");
        setError("User account not found in database. Please contact your administrator.");
        await authService.signOut();
        setLoading(false);
        return;
      }

      console.log("=== ADMIN LOGIN SUCCESS ===");
      router.push("/dashboard");

    } catch (err: any) {
      console.error("=== ADMIN LOGIN ERROR ===", err);
      setError(err.message || "An error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Login - POS System</title>
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
        <Card className="w-full max-w-md shadow-xl border-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center mb-2">
              {loginMode === "staff" ? (
                <Smartphone className="w-8 h-8 text-white" />
              ) : (
                <Lock className="w-8 h-8 text-white" />
              )}
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              {loginMode === "staff" ? "Staff Login" : "Admin Login"}
            </CardTitle>
            <CardDescription className="text-base">
              {loginMode === "staff" 
                ? "Enter your phone number and PIN to continue"
                : "Sign in with your admin credentials"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loginMode === "staff" ? (
              // STAFF LOGIN FORM (Phone + PIN)
              <form onSubmit={handleStaffLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">
                    Phone Number
                  </Label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="pl-10 h-11 border-slate-200 dark:border-slate-700"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pin" className="text-sm font-medium">
                    PIN Code
                  </Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="pin"
                      type="password"
                      placeholder="Enter your 4-digit PIN"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      className="pl-10 h-11 border-slate-200 dark:border-slate-700"
                      maxLength={4}
                      pattern="[0-9]{4}"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm border border-red-200 dark:border-red-800">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  size="lg"
                  disabled={loading || !phone || !pin || pin.length !== 4}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
              </form>
            ) : (
              // ADMIN LOGIN FORM (Email + Password)
              <form onSubmit={handleAdminLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11 border-slate-200 dark:border-slate-700"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 h-11 border-slate-200 dark:border-slate-700"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm border border-red-200 dark:border-red-800">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  size="lg"
                  disabled={loading || !email || !password}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* MODE TOGGLE */}
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setLoginMode(loginMode === "staff" ? "admin" : "staff")}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium hover:underline transition-colors"
                disabled={loading}
              >
                {loginMode === "staff" 
                  ? "Login as Admin User →" 
                  : "← Back to Staff Login"}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
