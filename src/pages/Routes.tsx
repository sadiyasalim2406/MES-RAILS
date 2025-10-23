import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { adminSupabase } from "@/integrations/supabase/admin-client";
import { Train, Clock, MapPin, Calendar, Trash2, Edit, Eye } from "lucide-react";
import { toast } from "sonner";

interface Route {
  id: string;
  train_id: string;
  from_station_id: string;
  to_station_id: string;
  departure_time: string;
  arrival_time: string;
  fare: number;
  running_days: string[];
  status: string;
  intermediate_stops: string[];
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
}

const Routes = () => {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckComplete, setAdminCheckComplete] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const adminBypass = localStorage.getItem('admin-bypass');
      const adminSession = localStorage.getItem('supabase.auth.token');
      
      if (adminBypass && adminSession) {
        setIsAdmin(true);
        setAdminCheckComplete(true);
        fetchRoutes();
      } else {
        // Redirect non-admin users to home page
        setAdminCheckComplete(true);
        navigate("/");
        toast.error("Access denied. Admin privileges required.");
        return;
      }
    };

    checkAdmin();
  }, [navigate, isAdmin]);

  const fetchRoutes = async () => {
    try {
      const { data, error } = await adminSupabase
        .from("train_routes")
        .select(`
          *,
          trains:train_id(*),
          from_station:stations!train_routes_from_station_id_fkey(name, code),
          to_station:stations!train_routes_to_station_id_fkey(name, code)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRoutes(data || []);
    } catch (error: any) {
      toast.error("Error fetching routes: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRoute = async (routeId: string) => {
    if (!confirm("Are you sure you want to cancel this route? This will cancel all future bookings.")) {
      return;
    }

    try {
      const { error } = await adminSupabase
        .from("train_routes")
        .update({ status: 'cancelled' })
        .eq("id", routeId);

      if (error) throw error;
      toast.success("Route cancelled successfully!");
      fetchRoutes();
    } catch (error: any) {
      toast.error("Error cancelling route: " + error.message);
    }
  };

  const handleReactivateRoute = async (routeId: string) => {
    try {
      const { error } = await adminSupabase
        .from("train_routes")
        .update({ status: 'active' })
        .eq("id", routeId);

      if (error) throw error;
      toast.success("Route reactivated successfully!");
      fetchRoutes();
    } catch (error: any) {
      toast.error("Error reactivating route: " + error.message);
    }
  };

  const formatRunningDays = (days: string[]) => {
    if (!days || days.length === 0) return "Daily";
    if (days.length === 7) return "Daily";
    return days.map(day => day.charAt(0).toUpperCase() + day.slice(1)).join(", ");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-muted">
      <Navbar />
      <div className="container py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-foreground">All Routes</h1>
          {isAdmin && (
            <Button 
              onClick={() => navigate("/admin")}
              className="bg-gradient-primary"
            >
              Admin Dashboard
            </Button>
          )}
        </div>

        {!adminCheckComplete ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Checking admin access...</p>
          </div>
        ) : !isAdmin ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Access denied. Redirecting...</p>
          </div>
        ) : loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading routes...</p>
          </div>
        ) : routes.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="py-12 text-center">
              <Train className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">No routes found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {routes.map((route) => (
              <Card key={route.id} className="shadow-card hover:shadow-elevated transition-all">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{route.trains.train_name}</CardTitle>
                      <CardDescription>{route.trains.train_number}</CardDescription>
                    </div>
                    <Badge className={getStatusColor(route.status)}>
                      {route.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <div>
                        <p className="font-semibold">{route.from_station.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {route.departure_time}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-accent" />
                      <div>
                        <p className="font-semibold">{route.to_station.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {route.arrival_time}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        {formatRunningDays(route.running_days)}
                      </p>
                    </div>

                    {route.intermediate_stops && route.intermediate_stops.length > 0 && (
                      <div className="text-sm text-muted-foreground">
                        <p className="font-medium">Intermediate Stops:</p>
                        <p>{route.intermediate_stops.length} stops</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <p className="text-lg font-bold">₹{route.fare}</p>
                        <p className="text-sm text-muted-foreground">per person</p>
                      </div>
                      
                      {isAdmin && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/admin?tab=routes&edit=${route.id}`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {route.status === 'active' ? (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleCancelRoute(route.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReactivateRoute(route.id)}
                            >
                              Reactivate
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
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

export default Routes;
