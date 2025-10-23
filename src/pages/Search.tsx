import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Train, Clock, MapPin, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { calculateProportionalFare } from "@/utils/pricingCalculator";

interface TrainRoute {
  id: string;
  train_id: string;
  from_station_id: string;
  to_station_id: string;
  departure_time: string;
  arrival_time: string;
  fare: number;
  bogie_type?: string;
  intermediate_stops?: string[];
  calculated_fare?: number; // Dynamic calculated fare
  journey_distance?: number; // Distance for this journey
  trains: {
    id: string;
    train_number: string;
    train_name: string;
    total_seats: number;
  };
  from_station: {
    name: string;
    code: string;
  };
  to_station: {
    name: string;
    code: string;
  };
  route_bogies: Array<{
    id: string;
    bogie_type_id: string;
    fare: number;
    available_seats: number;
    bogie_types: {
      id: string;
      name: string;
      code: string;
    };
  }>;
}

const Search = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<TrainRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [selectedBogies, setSelectedBogies] = useState<{[routeId: string]: string}>({});

  const searchParams = new URLSearchParams(location.search);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const date = searchParams.get("date");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
  }, []);

  useEffect(() => {
    const fetchRoutes = async () => {
      if (!from || !to) return;

      setLoading(true);
      try {
        // Search for direct routes first
        const { data: directRoutes, error: directError } = await supabase
          .from("train_routes")
          .select(`
            *,
            trains:train_id(*),
            from_station:stations!train_routes_from_station_id_fkey(name, code),
            to_station:stations!train_routes_to_station_id_fkey(name, code),
            route_bogies(
              id,
              bogie_type_id,
              fare,
              available_seats,
              bogie_types(
                id,
                name,
                code
              )
            )
          `)
          .eq("from_station_id", from)
          .eq("to_station_id", to)
          .eq("status", "active");

        // Search for routes with intermediate stops
        const { data: intermediateRoutes, error: intermediateError } = await supabase
          .from("train_routes")
          .select(`
            *,
            trains:train_id(*),
            from_station:stations!train_routes_from_station_id_fkey(name, code),
            to_station:stations!train_routes_to_station_id_fkey(name, code),
            route_bogies(
              id,
              bogie_type_id,
              fare,
              available_seats,
              bogie_types(
                id,
                name,
                code
              )
            )
          `)
          .contains("intermediate_stops", [from, to])
          .eq("status", "active");

        if (directError || intermediateError) {
          throw directError || intermediateError;
        }

        // Combine and deduplicate routes
        const allRoutes = [...(directRoutes || []), ...(intermediateRoutes || [])];
        const uniqueRoutes = allRoutes.filter((route, index, self) => 
          index === self.findIndex(r => r.id === route.id)
        );

        const data = uniqueRoutes;
        
        // Calculate dynamic pricing for each route
        const routesWithPricing = (data || []).map(route => {
          // For now, use the full route fare
          // In the future, this will calculate based on actual journey segments
          const calculatedFare = route.fare;
          const journeyDistance = 100; // Default distance - will be calculated from segments
          
          return {
            ...route,
            calculated_fare: calculatedFare,
            journey_distance: journeyDistance
          };
        });
        
        setRoutes(routesWithPricing);
      } catch (error: any) {
        toast.error("Error fetching train routes");
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, [from, to]);

  const handleBookNow = (route: TrainRoute) => {
    if (!session) {
      toast.error("Please login to book tickets");
      navigate("/auth");
      return;
    }
    
    const selectedBogie = selectedBogies[route.id];
    if (!selectedBogie) {
      toast.error("Please select a bogie type");
      return;
    }
    
    navigate(`/book/${route.id}?date=${date}&bogie=${selectedBogie}`);
  };

  return (
    <div className="min-h-screen bg-muted">
      <Navbar />
      <div className="container py-8">
        <h1 className="text-3xl font-bold text-foreground mb-6">
          Available Trains
        </h1>
        
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading trains...</p>
          </div>
        ) : routes.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="py-12 text-center">
              <Train className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">
                No trains found for this route
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {routes.map((route) => (
              <Card key={route.id} className="shadow-card hover:shadow-elevated transition-all">
                <CardContent className="p-4">
                  <div className="space-y-4">
                    {/* Train Info Header */}
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-bold text-foreground">
                          {route.trains.train_name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {route.trains.train_number}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Departure</p>
                        <p className="font-semibold">{route.departure_time}</p>
                      </div>
                    </div>

                    {/* Route Info */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <span className="font-medium">{route.from_station.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {route.arrival_time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-accent" />
                        <span className="font-medium">{route.to_station.name}</span>
                      </div>
                    </div>

                    {/* Bogie Options */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-foreground">Available Classes:</h4>
                      <div className="space-y-2">
                        {route.route_bogies?.map((bogie) => (
                          <label key={bogie.id} className="flex items-center justify-between p-2 border rounded cursor-pointer hover:bg-muted/50 transition-colors">
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`bogie-${route.id}`}
                                value={bogie.id}
                                checked={selectedBogies[route.id] === bogie.id}
                                onChange={(e) => setSelectedBogies({
                                  ...selectedBogies,
                                  [route.id]: e.target.value
                                })}
                                className="w-4 h-4 text-primary"
                              />
                              <div>
                                <p className="font-medium text-sm">{bogie.bogie_types.name}</p>
                                <p className="text-xs text-muted-foreground">({bogie.bogie_types.code})</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="flex items-center gap-1 font-bold">
                                <IndianRupee className="h-3 w-3" />
                                {bogie.fare}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {bogie.available_seats} seats
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                    
                    <Button 
                      onClick={() => handleBookNow(route)}
                      className="w-full bg-gradient-primary"
                      disabled={!selectedBogies[route.id]}
                    >
                      Book Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
