import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Ticket, Calendar, User, IndianRupee } from "lucide-react";

interface Booking {
  id: string;
  journey_date: string;
  passenger_name: string;
  passenger_age: number;
  passenger_gender: string;
  total_fare: number;
  status: string;
  train_routes: {
    departure_time: string;
    arrival_time: string;
    from_station: { name: string; code: string };
    to_station: { name: string; code: string };
    trains: {
      train_name: string;
      train_number: string;
    };
  };
}

const MyBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("Please login to view bookings");
        navigate("/auth");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("bookings")
          .select(`
            *,
            train_routes:route_id(
              departure_time,
              arrival_time,
              from_station:stations!train_routes_from_station_id_fkey(name, code),
              to_station:stations!train_routes_to_station_id_fkey(name, code),
              trains:train_id(train_name, train_number)
            )
          `)
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setBookings(data || []);
      } catch (error: any) {
        toast.error("Error loading bookings");
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetch();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-muted">
      <Navbar />
      <div className="container py-8">
        <h1 className="text-3xl font-bold text-foreground mb-6">My Bookings</h1>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading bookings...</p>
          </div>
        ) : bookings.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="py-12 text-center">
              <Ticket className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">
                No bookings yet. Book your first train ticket!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {bookings.map((booking) => (
              <Card key={booking.id} className="shadow-card hover:shadow-elevated transition-all">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex-1 space-y-4">
                      <div>
                        <h3 className="text-xl font-bold text-foreground">
                          {booking.train_routes.trains.train_name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {booking.train_routes.trains.train_number}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">From</p>
                          <p className="font-semibold text-foreground">
                            {booking.train_routes.from_station.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {booking.train_routes.departure_time}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">To</p>
                          <p className="font-semibold text-foreground">
                            {booking.train_routes.to_station.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {booking.train_routes.arrival_time}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(booking.journey_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <User className="h-4 w-4" />
                          <span>{booking.passenger_name}, {booking.passenger_age}y, {booking.passenger_gender}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between items-end gap-4 md:min-w-[150px]">
                      <div className="flex items-center gap-1 text-2xl font-bold text-foreground">
                        <IndianRupee className="h-5 w-5" />
                        {booking.total_fare}
                      </div>
                      <div className="px-3 py-1 rounded-full bg-accent/20 text-accent text-sm font-medium">
                        {booking.status}
                      </div>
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

export default MyBookings;
