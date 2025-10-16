import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  MonitorPlay, 
  Clock, 
  MessageSquare, 
  FileText, 
  Settings, 
  LogOut,
  ChevronRight,
  Building2,
  Users,
  Receipt,
  BarChart3,
  Terminal
} from "lucide-react";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { QuickClockIn } from "@/components/QuickClockIn";
import { MessageCenter } from "@/components/MessageCenter";
import { useUserStore, useVenueStore } from "@/stores";
import type { User } from "@/types";
import Link from "next/link";

/**
 * User Dashboard Page
 * 
 * Central hub for all users after login. Features include:
 * - Welcome message with user info
 * - Quick clock in/out functionality
 * - Message center for communications
 * - Payslips section (placeholder for future development)
 * - Navigation to Kiosk Mode (POS interface)
 * - Admin tools for authorized users
 */
export default function DashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const { users, timesheets, clockIn } = useUserStore();
  const { venues } = useVenueStore();

  // Check authentication and load user data
  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        const session = await authService.getCurrentSession();
        
        if (!session) {
          // No session, redirect to login
          router.push("/login");
          return;
        }

        // Fetch current user data
        const user = await userService.getCurrentUser();
        
        if (!user) {
          // User record not found, sign out and redirect
          await authService.signOut();
          router.push("/login");
          return;
        }

        setCurrentUser(user);
      } catch (error) {
        console.error("Dashboard initialization error:", error);
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };

    initializeDashboard();
  }, [router]);

  /**
   * Handle user logout
   * Clears session and redirects to login page
   */
  const handleLogout = async () => {
    try {
      await authService.signOut();
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  /**
   * Navigate to Kiosk Mode (POS interface)
   */
  const handleGoToKiosk = () => {
    router.push("/pos");
  };

  /**
   * Handle clock in from QuickClockIn component
   */
  const handleClockIn = (userId: string, venueId: string) => {
    const user = users.find(u => u.id === userId);
    const venue = venues.find(v => v.id === venueId);
    if (user && venue) {
      clockIn(userId, venueId, venue.client_id, user.role, user.hourly_rate || 0);
    }
  };

  // Check if user has admin permissions
  const isAdmin = currentUser?.role === "TENANT_ADMIN" || 
                  currentUser?.role === "CLIENT_ADMIN" || 
                  currentUser?.role === "VENUE_MANAGER";

  // Admin features for quick access
  const adminFeatures = [
    {
      icon: Building2,
      title: "Clients & Venues",
      description: "Manage locations",
      href: "/admin/clients",
      color: "text-blue-600"
    },
    {
      icon: Users,
      title: "Users",
      description: "Manage team",
      href: "/admin/users",
      color: "text-indigo-600"
    },
    {
      icon: Clock,
      title: "Workforce",
      description: "Timesheets & rosters",
      href: "/admin/workforce",
      color: "text-green-600"
    },
    {
      icon: Receipt,
      title: "Billing",
      description: "Invoices & payments",
      href: "/admin/billing",
      color: "text-purple-600"
    },
    {
      icon: BarChart3,
      title: "Reports",
      description: "Analytics & insights",
      href: "/admin/reports",
      color: "text-orange-600"
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  return (
    <>
      <Head>
        <title>Dashboard - POS System</title>
      </Head>
      
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        {/* Header */}
        <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                  <MonitorPlay className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">POS Dashboard</h1>
                  <p className="text-sm text-muted-foreground">Welcome back, {currentUser.name}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="hidden sm:flex">
                  {currentUser.role.replace("_", " ")}
                </Badge>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Welcome Card with Kiosk Mode Button */}
            <Card className="border-0 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
              <CardContent className="p-8">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold">Welcome, {currentUser.name}!</h2>
                    <p className="text-blue-100 text-lg">
                      Ready to start your shift? Use the tools below to manage your work.
                    </p>
                  </div>
                  <Link href="/pos">
                    <Button 
                      size="lg"
                      className="bg-white text-blue-600 hover:bg-blue-50 shadow-lg whitespace-nowrap"
                    >
                      <MonitorPlay className="w-5 h-5 mr-2" />
                      Open Kiosk Mode
                      <ChevronRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Main Dashboard Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-4 h-auto p-1">
                <TabsTrigger value="overview" className="flex flex-col items-center py-3">
                  <Clock className="w-4 h-4 mb-1" />
                  <span className="text-xs">Overview</span>
                </TabsTrigger>
                <TabsTrigger value="messages" className="flex flex-col items-center py-3">
                  <MessageSquare className="w-4 h-4 mb-1" />
                  <span className="text-xs">Messages</span>
                </TabsTrigger>
                <TabsTrigger value="payslips" className="flex flex-col items-center py-3">
                  <FileText className="w-4 h-4 mb-1" />
                  <span className="text-xs">Payslips</span>
                </TabsTrigger>
                {isAdmin && (
                  <TabsTrigger value="admin" className="flex flex-col items-center py-3">
                    <Settings className="w-4 h-4 mb-1" />
                    <span className="text-xs">Admin</span>
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Overview Tab - Clock In/Out */}
              <TabsContent value="overview" className="space-y-6 mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-600" />
                        Clock In / Out
                      </CardTitle>
                      <CardDescription>
                        Track your work hours and manage your shifts
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <QuickClockIn 
                        users={users} 
                        onClockIn={handleClockIn}
                        authenticatedUser={currentUser}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Quick Actions</CardTitle>
                      <CardDescription>Common tasks and shortcuts</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button 
                        variant="outline" 
                        className="w-full justify-start h-auto py-4"
                        onClick={handleGoToKiosk}
                      >
                        <MonitorPlay className="w-5 h-5 mr-3 text-blue-600" />
                        <div className="text-left">
                          <div className="font-semibold">Open Kiosk Mode</div>
                          <div className="text-xs text-muted-foreground">Access the full POS interface</div>
                        </div>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="w-full justify-start h-auto py-4"
                        onClick={() => setActiveTab("messages")}
                      >
                        <MessageSquare className="w-5 h-5 mr-3 text-green-600" />
                        <div className="text-left">
                          <div className="font-semibold">View Messages</div>
                          <div className="text-xs text-muted-foreground">Check team communications</div>
                        </div>
                      </Button>

                      <Button 
                        variant="outline" 
                        className="w-full justify-start h-auto py-4"
                        onClick={() => setActiveTab("payslips")}
                      >
                        <FileText className="w-5 h-5 mr-3 text-purple-600" />
                        <div className="text-left">
                          <div className="font-semibold">View Payslips</div>
                          <div className="text-xs text-muted-foreground">Access your payment history</div>
                        </div>
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Messages Tab */}
              <TabsContent value="messages" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-green-600" />
                      Message Center
                    </CardTitle>
                    <CardDescription>
                      Team communications and announcements
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {currentUser && currentUser.default_venue_id ? (
                      <MessageCenter currentUser={currentUser} venueId={currentUser.default_venue_id} />
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <p>Please select a default venue in your profile to see messages.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Payslips Tab - Placeholder */}
              <TabsContent value="payslips" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-purple-600" />
                      Payslips
                    </CardTitle>
                    <CardDescription>
                      View and download your payment history
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-12 space-y-4">
                      <div className="w-16 h-16 bg-purple-100 dark:bg-purple-950 rounded-full flex items-center justify-center mx-auto">
                        <FileText className="w-8 h-8 text-purple-600" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">Payslips Coming Soon</h3>
                        <p className="text-muted-foreground max-w-md mx-auto">
                          This feature is currently under development. You'll be able to view and download your payslips here once it's ready.
                        </p>
                      </div>
                      <Button variant="outline" disabled>
                        <FileText className="w-4 h-4 mr-2" />
                        Feature In Development
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Admin Tab - Quick Access to Admin Features */}
              {isAdmin && (
                <TabsContent value="admin" className="mt-6">
                  <div className="space-y-6">
                    <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Settings className="w-5 h-5 text-blue-600" />
                          Admin Tools
                        </CardTitle>
                        <CardDescription>
                          Quick access to administrative features
                        </CardDescription>
                      </CardHeader>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {adminFeatures.map((feature) => {
                        const Icon = feature.icon;
                        return (
                          <Card
                            key={feature.href}
                            className="group cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1"
                            onClick={() => router.push(feature.href)}
                          >
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between mb-3">
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color.replace("text-", "from-")} to-blue-600 flex items-center justify-center`}>
                                  <Icon className="w-6 h-6 text-white" />
                                </div>
                                <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <h3 className="font-semibold text-lg mb-1">{feature.title}</h3>
                              <p className="text-sm text-muted-foreground">{feature.description}</p>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                </TabsContent>
              )}
            </Tabs>
          </div>
        </main>
      </div>
    </>
  );
}
