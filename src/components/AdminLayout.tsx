import React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Bell,
  Home,
  LineChart,
  Package,
  Package2,
  ShoppingCart,
  Users,
  Building2,
  Settings,
  Briefcase,
  User,
  FileText,
  Truck,
  Warehouse,
  ChevronsUpDown,
  Building,
  ChefHat,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useUserStore } from "@/stores/userStore";
import { useVenueStore } from "@/stores/venueStore";
import { useMessageStore } from "@/stores/messageStore";
import { venueService } from "@/services/venueService";
import { Client, Venue } from "@/types";
import { ClientVenueSelector } from "./ClientVenueSelector";
import { ThemeSwitch } from "./ThemeSwitch";
import { MessageCenter } from "@/components/MessageCenter";

const navItems = [
  { href: "/admin/clients", icon: Briefcase, label: "Clients" },
  { href: "/admin/venues", icon: Building2, label: "Venues" },
  { href: "/admin/menus", icon: ChefHat, label: "Menus" },
  { href: "/admin/users", icon: User, label: "System Users" },
  { href: "/admin/workforce", icon: Users, label: "Workforce" },
  { href: "/admin/inventory", icon: Warehouse, label: "Inventory" },
  { href: "/admin/suppliers", icon: Truck, label: "Suppliers" },
  { href: "/admin/purchase-orders", icon: FileText, label: "Purchase Orders" },
  { href: "/admin/reports", icon: LineChart, label: "Reports" },
  { href: "/admin/billing", icon: FileText, label: "Billing" },
  { href: "/admin/settings", icon: Settings, label: "Settings" },
];

interface ClientWithVenues {
  client: Client;
  venues: Venue[];
}

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const { currentUser, logout } = useUserStore();
  const { unreadCount } = useMessageStore();
  const { activeVenue, setActiveVenue } = useVenueStore();
  
  const [clientsWithVenues, setClientsWithVenues] = useState<ClientWithVenues[]>([]);
  const [showVenueSelector, setShowVenueSelector] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!currentUser) return;
      
      let venues: Venue[] = [];
      let allClients: Client[] = [];

      if (currentUser.role === 'TENANT_ADMIN' && currentUser.tenant_id) {
        venues = await venueService.getVenues(currentUser.tenant_id);
        allClients = await venueService.getClients();
      } else if (currentUser.assigned_venues && currentUser.assigned_venues.length > 0) {
        venues = await venueService.getVenuesByIds(currentUser.assigned_venues);
        const clientIds = [...new Set(venues.map(v => v.client_id).filter(id => id))];
        if (clientIds.length > 0) {
          const allSystemClients = await venueService.getClients();
          allClients = allSystemClients.filter(c => clientIds.includes(c.id));
        }
      }

      if (venues.length > 0) {
        if (!activeVenue || !venues.some(v => v.id === activeVenue.id)) {
          setActiveVenue(venues[0]);
        }

        if (allClients.length > 0) {
            const groupedData = allClients.map(client => ({
            client,
            venues: venues.filter(venue => venue.client_id === client.id)
          })).filter(group => group.venues.length > 0);

          setClientsWithVenues(groupedData);
        }
      }
    };

    fetchData();
  }, [currentUser, activeVenue, setActiveVenue]);

  const handleVenueSelect = (venueId: string) => {
    const venue = clientsWithVenues.flatMap(c => c.venues).find(v => v.id === venueId);
    if (venue) {
      setActiveVenue(venue);
    }
    setShowVenueSelector(false);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Package2 className="h-6 w-6" />
              <span className="">POS Inc</span>
            </Link>
          </div>
          <div className="flex-1">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              {navItems.map(({ href, icon: Icon, label }) => (
                <Link
                  key={label}
                  href={href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary ${
                    router.pathname.startsWith(href) ? "bg-muted text-primary" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <div className="w-full flex-1">
             <Sheet open={showVenueSelector} onOpenChange={setShowVenueSelector}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-[200px] justify-between">
                    {activeVenue ? activeVenue.name : "Select Venue"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[500px] sm:w-[640px] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>Switch Venue</SheetTitle>
                  </SheetHeader>
                  <div className="py-4">
                    <ClientVenueSelector 
                      clientsWithVenues={clientsWithVenues} 
                      onSelect={handleVenueSelect}
                    />
                  </div>
                </SheetContent>
              </Sheet>
          </div>
           <ThemeSwitch />
          <Button variant="outline" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                {unreadCount}
              </Badge>
            )}
            <span className="sr-only">Toggle notifications</span>
          </Button>
          <Button onClick={handleLogout}>Logout</Button>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
