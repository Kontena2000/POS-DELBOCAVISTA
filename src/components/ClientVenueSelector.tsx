import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Client, Venue } from "@/types";
import { Building2 } from "lucide-react";

interface ClientWithVenues {
  client: Client;
  venues: Venue[];
}

interface ClientVenueSelectorProps {
  clientsWithVenues: ClientWithVenues[];
  onSelect: (venueId: string) => void;
}

export function ClientVenueSelector({ clientsWithVenues, onSelect }: ClientVenueSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = clientsWithVenues
    .map(group => ({
      ...group,
      venues: group.venues.filter(venue =>
        venue.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.client.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    }))
    .filter(group => group.venues.length > 0);

  if (!clientsWithVenues || clientsWithVenues.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No venues available for selection.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search for a client or venue..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <Accordion type="multiple" defaultValue={clientsWithVenues.map(c => c.client.id)} className="w-full">
        {filteredData.map(({ client, venues }) => (
          <AccordionItem value={client.id} key={client.id}>
            <AccordionTrigger className="font-semibold text-lg">
              {client.name}
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {venues.map((venue) => (
                  <Card key={venue.id} className="flex flex-col">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-muted-foreground" />
                        {venue.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow">
                      <CardDescription>
                        Timezone: {venue.timezone}
                      </CardDescription>
                    </CardContent>
                    <div className="p-4 pt-0">
                      <Button className="w-full" onClick={() => onSelect(venue.id)}>
                        Select Venue
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      {filteredData.length === 0 && (
        <div className="text-center py-8">
            <p className="text-muted-foreground">No venues match your search.</p>
        </div>
      )}
    </div>
  );
}
