import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Clock, LogIn, Building2, User, Phone } from "lucide-react";
import { User as UserType, Venue } from "@/types";
import { getRoleDisplayName } from "@/lib/permissions";
import { useVenueStore, useUserStore } from "@/stores";
import { useApp } from "@/contexts/AppContext";

interface QuickClockInProps {
  users: UserType[];
  onClockIn: (userId: string, venueId: string) => void;
  authenticatedUser?: UserType; // Optional: if provided, skip login screen
}

export function QuickClockIn({ users, onClockIn, authenticatedUser }: QuickClockInProps) {
  const router = useRouter();
  const { setActiveVenue } = useApp();
  const venues = useVenueStore((state) => state.venues);
  const timesheets = useUserStore((state) => state.timesheets);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [isVerified, setIsVerified] = useState(false);

  // If authenticatedUser is provided, automatically set as verified
  useEffect(() => {
    if (authenticatedUser) {
      setSelectedUser(authenticatedUser);
      setIsVerified(true);
      if (authenticatedUser.default_venue_id) {
        setSelectedVenueId(authenticatedUser.default_venue_id);
      }
    }
  }, [authenticatedUser]);

  const activeWorkers = users.filter(u => 
    u.active && 
    u.assigned_venues && 
    u.assigned_venues.length > 0
  );

  const handleVerify = () => {
    setError("");
    
    if (!phoneNumber.trim()) {
      setError("Please enter your phone number");
      return;
    }

    if (pin.length < 4) {
      setError("Please enter your 4-digit PIN");
      return;
    }

    // Find user by phone number AND PIN
    const matchedUser = activeWorkers.find(
      u => u.phone === phoneNumber && u.pin === pin
    );

    if (matchedUser) {
      setSelectedUser(matchedUser);
      setIsVerified(true);
      if (matchedUser.default_venue_id) {
        setSelectedVenueId(matchedUser.default_venue_id);
      }
      setError("");
    } else {
      setError("Invalid phone number or PIN. Please try again.");
      setSelectedUser(null);
      setIsVerified(false);
    }
  };

  const handleReset = () => {
    setPhoneNumber("");
    setPin("");
    setSelectedUser(null);
    setSelectedVenueId("");
    setError("");
    setIsVerified(false);
  };

  const getAvailableVenues = (): Venue[] => {
    if (!selectedUser || !selectedUser.assigned_venues) return [];
    return venues.filter(v => selectedUser.assigned_venues?.includes(v.id));
  };

  const handleClockIn = () => {
    if (!selectedUser) {
      setError("Please verify your credentials first");
      return;
    }

    if (!selectedVenueId) {
      setError("Please select a venue");
      return;
    }

    const existingTimesheet = timesheets.find(
      ts => ts.user_id === selectedUser.id && 
            ts.venue_id === selectedVenueId && 
            ts.status === "PENDING" &&
            !ts.clock_out
    );

    if (existingTimesheet) {
      setError("You are already clocked in at this venue");
      return;
    }

    const selectedVenue = venues.find(v => v.id === selectedVenueId);
    if (selectedVenue) {
      setActiveVenue(selectedVenue);
    }

    onClockIn(selectedUser.id, selectedVenueId);
    router.push("/pos");
  };

  const availableVenues = getAvailableVenues();

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center flex items-center justify-center gap-2">
          <Clock className="w-6 h-6" />
          Quick Clock In
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isVerified ? (
          <>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+1234567890"
                    className="pl-10"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleVerify();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pin">PIN Code</Label>
                <Input
                  id="pin"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 4-6 digit PIN"
                  className="text-center text-2xl tracking-widest font-mono"
                  maxLength={6}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleVerify();
                    }
                  }}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              )}

              <Button
                className="w-full"
                size="lg"
                onClick={handleVerify}
                disabled={!phoneNumber.trim() || pin.length < 4}
              >
                Verify & Continue
              </Button>
            </div>

            <div className="text-center text-sm text-muted-foreground pt-4 border-t">
              <p>Enter your phone number and PIN to clock in</p>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-4 p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-white">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">{selectedUser?.name}</p>
                    <Badge variant="outline" className="mt-1">
                      {selectedUser && getRoleDisplayName(selectedUser.role)}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                >
                  Change
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="venue">Select Venue *</Label>
                <Select value={selectedVenueId} onValueChange={setSelectedVenueId}>
                  <SelectTrigger id="venue">
                    <SelectValue placeholder="Choose your work location" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableVenues.map((venue) => (
                      <SelectItem key={venue.id} value={venue.id}>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4" />
                          {venue.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              )}

              <Button
                className="w-full"
                size="lg"
                onClick={handleClockIn}
                disabled={!selectedVenueId}
              >
                <LogIn className="w-5 h-5 mr-2" />
                Clock In & Start Shift
              </Button>
            </div>
          </>
        )}

        <div className="text-center text-sm text-muted-foreground pt-4 border-t">
          <p>Need help? Contact your manager</p>
        </div>
      </CardContent>
    </Card>
  );
}
