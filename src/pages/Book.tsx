import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { IndianRupee } from "lucide-react";

const Book = () => {
  const { routeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const journeyDate = searchParams.get("date") || new Date().toISOString().split('T')[0];

  const [route, setRoute] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [passengerName, setPassengerName] = useState("");
  const [passengerAge, setPassengerAge] = useState("");
  const [passengerGender, setPassengerGender] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        const { data, error } = await supabase
          .from("train_routes")
          .select(`
            *,
            trains:train_id(*),
            from_station:stations!train_routes_from_station_id_fkey(name, code),
            to_station:stations!train_routes_to_station_id_fkey(name, code)
          `)
          .eq("id", routeId)
          .single();

        if (error) throw error;
        setRoute(data);
      } catch (error: any) {
        toast.error("Error loading booking details");
        navigate("/");
      } finally {
        setLoading(false);
      }
    };

    fetchRoute();
  }, [routeId, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please login to continue");
        navigate("/auth");
        return;
      }

      const { error } = await supabase.from("bookings").insert({
        user_id: session.user.id,
        train_id: route.train_id,
        route_id: routeId,
        booking_date: new Date().toISOString().split('T')[0],
        journey_date: journeyDate,
        passenger_name: passengerName,
        passenger_age: parseInt(passengerAge),
        passenger_gender: passengerGender,
        total_fare: route.fare,
        status: "confirmed",
      });

      if (error) throw error;

      toast.success("Ticket booked successfully!");
      navigate("/my-bookings");
    } catch (error: any) {
      toast.error(error.message || "Error booking ticket");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted">
        <Navbar />
        <div className="container py-8">
          <p className="text-center">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <Navbar />
      <div className="container py-8 max-w-2xl">
        <Card className="shadow-elevated">
          <CardHeader className="bg-gradient-primary text-primary-foreground rounded-t-lg">
            <CardTitle className="text-2xl">Book Your Ticket</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="bg-gradient-card p-4 rounded-lg space-y-2">
              <h3 className="font-bold text-lg text-foreground">{route.trains.train_name}</h3>
              <p className="text-sm text-muted-foreground">{route.trains.train_number}</p>
              <div className="flex justify-between items-center pt-2">
                <div>
                  <p className="font-semibold text-foreground">{route.from_station.name}</p>
                  <p className="text-sm text-muted-foreground">{route.departure_time}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">{route.to_station.name}</p>
                  <p className="text-sm text-muted-foreground">{route.arrival_time}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xl font-bold text-primary pt-2">
                <IndianRupee className="h-5 w-5" />
                {route.fare}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Passenger Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Full name as per ID"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    placeholder="Age"
                    value={passengerAge}
                    onChange={(e) => setPassengerAge(e.target.value)}
                    required
                    min="1"
                    max="120"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={passengerGender} onValueChange={setPassengerGender} required>
                    <SelectTrigger id="gender">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="journey-date">Journey Date</Label>
                <Input
                  id="journey-date"
                  type="date"
                  value={journeyDate}
                  readOnly
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-gradient-primary"
                disabled={submitting}
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Book;
