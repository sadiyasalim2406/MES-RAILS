import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { adminSupabase } from "@/integrations/supabase/admin-client";
import { toast } from "sonner";
import { Train, Route, MapPin, Users, Calendar, IndianRupee } from "lucide-react";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stations, setStations] = useState<any[]>([]);
  const [trains, setTrains] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [bogieTypes, setBogieTypes] = useState<any[]>([]);
  const [trainBogies, setTrainBogies] = useState<any[]>([]);

  // Train form
  const [trainNumber, setTrainNumber] = useState("");
  const [trainName, setTrainName] = useState("");
  const [totalSeats, setTotalSeats] = useState("100");

  // Route form
  const [selectedTrain, setSelectedTrain] = useState("");
  const [fromStation, setFromStation] = useState("");
  const [toStation, setToStation] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [intermediateStops, setIntermediateStops] = useState<any[]>([]);
  const [selectedIntermediateStops, setSelectedIntermediateStops] = useState<string[]>([]);
  
  // Train bogies form
  const [selectedBogieType, setSelectedBogieType] = useState("");
  const [bogieCount, setBogieCount] = useState("1");
  const [seatsPerBogie, setSeatsPerBogie] = useState("72");
  const [routeBogieFares, setRouteBogieFares] = useState<{[key: string]: string}>({});
  const [routeSegments, setRouteSegments] = useState<any[]>([]);
  const [segmentFares, setSegmentFares] = useState<{[key: string]: {[key: string]: string}}>({});
  const [runningDays, setRunningDays] = useState<string[]>([]);

  useEffect(() => {
    const checkAdmin = async () => {
      // Check for admin bypass
      const adminBypass = localStorage.getItem('admin-bypass');
      const adminSession = localStorage.getItem('supabase.auth.token');
      
      if (!adminBypass || !adminSession || adminBypass !== 'true') {
        toast.error("Please login as admin");
        navigate("/admin");
        return;
      }

      setIsAdmin(true);
      fetchStations();
      fetchTrains();
      fetchBookings();
      fetchBogieTypes();
      setLoading(false);
    };

    checkAdmin();
  }, [navigate]);

  const fetchStations = async () => {
    const { data } = await adminSupabase
      .from("stations")
      .select("*")
      .order("name");
    setStations(data || []);
    setIntermediateStops(data || []);
  };

  const fetchTrains = async () => {
    const { data } = await adminSupabase
      .from("trains")
      .select("*")
      .order("train_name");
    setTrains(data || []);
  };

  const fetchBookings = async () => {
    const { data } = await adminSupabase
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
      .order("created_at", { ascending: false });
    setBookings(data || []);
  };

  const fetchBogieTypes = async () => {
    try {
      const { data, error } = await adminSupabase
        .from("bogie_types")
        .select("*")
        .order("name");
      
      if (error) {
        console.error("Error fetching bogie types:", error);
        toast.error("Error loading bogie types: " + error.message);
        return;
      }
      
      setBogieTypes(data || []);
      console.log("Loaded bogie types:", data);
    } catch (error) {
      console.error("Error fetching bogie types:", error);
      toast.error("Error loading bogie types");
    }
  };

  const fetchTrainBogies = async (trainId: string) => {
    try {
      const { data, error } = await adminSupabase
        .from("train_bogies")
        .select(`
          *,
          bogie_types:bogie_type_id(*)
        `)
        .eq("train_id", trainId);
      
      if (error) {
        console.error("Error fetching train bogies:", error);
        toast.error("Error loading train bogies: " + error.message);
        setTrainBogies([]);
        return;
      }
      
      setTrainBogies(data || []);
      console.log("Loaded train bogies:", data);
    } catch (error) {
      console.error("Error fetching train bogies:", error);
      toast.error("Error loading train bogies");
      setTrainBogies([]);
    }
  };

  // Auto-fetch bogies when train is selected
  useEffect(() => {
    if (selectedTrain) {
      fetchTrainBogies(selectedTrain);
    } else {
      setTrainBogies([]);
    }
  }, [selectedTrain]);

  const handleAddTrain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTrainId) {
        // Update existing train
        const { error } = await adminSupabase
          .from("trains")
          .update({
            train_number: trainNumber,
            train_name: trainName,
            total_seats: parseInt(totalSeats),
          })
          .eq("id", editingTrainId);

        if (error) throw error;
        toast.success("Train updated successfully!");
        setEditingTrainId(null);
      } else {
        // Add new train
        const { error } = await adminSupabase.from("trains").insert({
        train_number: trainNumber,
        train_name: trainName,
        total_seats: parseInt(totalSeats),
      });

      if (error) throw error;
      toast.success("Train added successfully!");
      }
      
      setTrainNumber("");
      setTrainName("");
      setTotalSeats("100");
      fetchTrains();
      fetchBookings();
    } catch (error: any) {
      toast.error(error.message || "Error saving train");
    }
  };

  const [editingTrainId, setEditingTrainId] = useState<string | null>(null);

  const handleEditTrain = (train: any) => {
    setEditingTrainId(train.id);
    setTrainNumber(train.train_number);
    setTrainName(train.train_name);
    setTotalSeats(train.total_seats.toString());
    // Scroll to the form
    document.getElementById('train-number')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDeleteTrain = async (trainId: string) => {
    if (!confirm("Are you sure you want to delete this train? This will also delete all associated routes and bookings.")) {
      return;
    }
    
    try {
      const { error } = await adminSupabase.from("trains").delete().eq("id", trainId);
      if (error) throw error;
      toast.success("Train deleted successfully!");
      fetchTrains();
    } catch (error: any) {
      toast.error(error.message || "Error deleting train");
    }
  };

  const handleAddTrainBogie = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await adminSupabase.from("train_bogies").insert({
        train_id: selectedTrain,
        bogie_type_id: selectedBogieType,
        bogie_count: parseInt(bogieCount),
        seats_per_bogie: parseInt(seatsPerBogie),
      });

      if (error) {
        console.error("Error adding bogie:", error);
        toast.error("Error adding bogie: " + error.message);
        return;
      }

      toast.success("Bogie added to train successfully!");
      setSelectedBogieType("");
      setBogieCount("1");
      setSeatsPerBogie("72");
      fetchTrainBogies(selectedTrain);
    } catch (error: any) {
      console.error("Error adding bogie:", error);
      toast.error("Error adding bogie: " + error.message);
    }
  };

  const createRouteSegments = async (routeId: string, fromStation: string, toStation: string, intermediateStops: string[]) => {
    try {
      // Create segments for the route
      const allStations = [fromStation, ...intermediateStops, toStation];
      const segments = [];
      
      for (let i = 0; i < allStations.length - 1; i++) {
        const segment = {
          route_id: routeId,
          from_station_id: allStations[i],
          to_station_id: allStations[i + 1],
          segment_order: i + 1,
          distance_km: 50, // Default distance - you can make this configurable
          base_fare: 100, // Base fare per segment
        };
        segments.push(segment);
      }

      // Insert segments
      const { data: segmentData, error: segmentsError } = await adminSupabase
        .from("route_segments")
        .insert(segments)
        .select();

      if (segmentsError) throw segmentsError;

      // Create bogie fares for each segment
      if (segmentData) {
        for (const segment of segmentData) {
          for (const [bogieTypeId, fare] of Object.entries(routeBogieFares)) {
            if (fare && parseFloat(fare) > 0) {
              await adminSupabase.from("segment_bogie_fares").insert({
                segment_id: segment.id,
                bogie_type_id: bogieTypeId,
                fare: parseFloat(fare) / (allStations.length - 1), // Proportional fare
              });
            }
          }
        }
      }

    } catch (error: any) {
      console.error("Error creating route segments:", error);
      toast.error("Route created but segment pricing failed: " + error.message);
    }
  };

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Calculate base fare from bogie fares (use the first available fare as base)
      const baseFare = Object.values(routeBogieFares).find(fare => fare && parseFloat(fare) > 0);
      const defaultFare = baseFare ? parseFloat(baseFare) : 100;

      // First create the route
      const { data: routeData, error: routeError } = await adminSupabase.from("train_routes").insert({
        train_id: selectedTrain,
        from_station_id: fromStation,
        to_station_id: toStation,
        departure_time: departureTime,
        arrival_time: arrivalTime,
        fare: defaultFare, // Use calculated fare or default
        running_days: runningDays.length > 0 ? runningDays : ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        status: 'active'
      }).select().single();

      if (routeError) throw routeError;

      // Create route segments for dynamic pricing
      await createRouteSegments(routeData.id, fromStation, toStation, selectedIntermediateStops);

      // Then add route bogies with fares
      const routeBogieInserts = Object.entries(routeBogieFares).map(([bogieTypeId, fare]) => ({
        route_id: routeData.id,
        bogie_type_id: bogieTypeId,
        fare: parseFloat(fare),
        available_seats: 0, // Will be calculated based on train bogies
      }));

      if (routeBogieInserts.length > 0) {
        const { error: bogieError } = await adminSupabase.from("route_bogies").insert(routeBogieInserts);
        if (bogieError) throw bogieError;
      }

      toast.success("Route added successfully!");
      setSelectedTrain("");
      setFromStation("");
      setToStation("");
      setDepartureTime("");
      setArrivalTime("");
      setRouteBogieFares({});
      setSelectedIntermediateStops([]);
      fetchBookings();
    } catch (error: any) {
      toast.error(error.message || "Error adding route");
    }
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <Navbar />
      <div className="container py-8">
        <h1 className="text-3xl font-bold text-foreground mb-6">Admin Dashboard</h1>

        <Tabs defaultValue="bookings" className="space-y-6">
          <TabsList className="grid w-full max-w-4xl grid-cols-4">
            <TabsTrigger value="bookings">All Bookings</TabsTrigger>
            <TabsTrigger value="trains">Manage Trains</TabsTrigger>
            <TabsTrigger value="bogies">Train Bogies</TabsTrigger>
            <TabsTrigger value="routes">Manage Routes</TabsTrigger>
          </TabsList>

          <TabsContent value="bookings">
            <Card className="shadow-card">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="h-6 w-6 text-primary" />
                  <div>
                    <CardTitle>All User Bookings</CardTitle>
                    <CardDescription>View and manage all train bookings</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No bookings found</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.map((booking) => (
                      <Card key={booking.id} className="shadow-card">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Train className="h-4 w-4 text-primary" />
                                <span className="font-semibold">
                                  {booking.train_routes?.trains?.train_name}
                                </span>
                                <span className="text-sm text-muted-foreground">
                                  ({booking.train_routes?.trains?.train_number})
                                </span>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
                                <div>
                                  <p className="text-sm text-muted-foreground">From</p>
                                  <p className="font-medium">
                                    {booking.train_routes?.from_station?.name}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {booking.train_routes?.departure_time}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">To</p>
                                  <p className="font-medium">
                                    {booking.train_routes?.to_station?.name}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {booking.train_routes?.arrival_time}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-4 text-sm">
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Calendar className="h-4 w-4" />
                                  <span>{new Date(booking.journey_date).toLocaleDateString()}</span>
                                </div>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Users className="h-4 w-4" />
                                  <span>{booking.passenger_name}, {booking.passenger_age}y, {booking.passenger_gender}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col justify-between items-end gap-2">
                              <div className="flex items-center gap-1 text-xl font-bold text-foreground">
                                <IndianRupee className="h-5 w-5" />
                                {booking.total_fare}
                              </div>
                              <div className="px-3 py-1 rounded-full bg-accent/20 text-accent text-sm font-medium">
                                {booking.status}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Booked: {new Date(booking.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bogies">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-card">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Train className="h-6 w-6 text-primary" />
                    <div>
                      <CardTitle>Add Bogies to Train</CardTitle>
                      <CardDescription>Configure bogie types for trains</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddTrainBogie} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="train-select">Select Train</Label>
                      <Select value={selectedTrain} onValueChange={setSelectedTrain} required>
                        <SelectTrigger id="train-select">
                          <SelectValue placeholder="Choose a train" />
                        </SelectTrigger>
                        <SelectContent>
                          {trains.map((train) => (
                            <SelectItem key={train.id} value={train.id}>
                              {train.train_name} ({train.train_number})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bogie-type-select">Bogie Type</Label>
                      <Select value={selectedBogieType} onValueChange={setSelectedBogieType} required>
                        <SelectTrigger id="bogie-type-select">
                          <SelectValue placeholder="Choose bogie type" />
                        </SelectTrigger>
                        <SelectContent>
                          {bogieTypes.map((bogie) => (
                            <SelectItem key={bogie.id} value={bogie.id}>
                              {bogie.name} ({bogie.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="bogie-count">Number of Bogies</Label>
                        <Input
                          id="bogie-count"
                          type="number"
                          placeholder="2"
                          value={bogieCount}
                          onChange={(e) => setBogieCount(e.target.value)}
                          required
                          min="1"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="seats-per-bogie">Seats per Bogie</Label>
                        <Input
                          id="seats-per-bogie"
                          type="number"
                          placeholder="72"
                          value={seatsPerBogie}
                          onChange={(e) => setSeatsPerBogie(e.target.value)}
                          required
                          min="1"
                        />
                      </div>
                    </div>

                    <Button type="submit" className="bg-gradient-primary">
                      Add Bogies to Train
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Current Train Bogies</CardTitle>
                  <CardDescription>View bogies for selected train</CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedTrain ? (
                    <div className="space-y-2">
                      {trainBogies.map((bogie) => (
                        <div key={bogie.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-semibold">{bogie.bogie_types?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {bogie.bogie_count} bogies × {bogie.seats_per_bogie} seats = {bogie.bogie_count * bogie.seats_per_bogie} total seats
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">({bogie.bogie_types?.code})</p>
                          </div>
                        </div>
                      ))}
                      {trainBogies.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No bogies added to this train yet</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Select a train to view its bogies</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="trains">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-card">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Train className="h-6 w-6 text-primary" />
                    <div>
                    <CardTitle>{editingTrainId ? "Edit Train" : "Add New Train"}</CardTitle>
                    <CardDescription>{editingTrainId ? "Update train information" : "Register a new train in the system"}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddTrain} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="train-number">Train Number</Label>
                      <Input
                        id="train-number"
                        placeholder="e.g., 12345"
                        value={trainNumber}
                        onChange={(e) => setTrainNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="train-name">Train Name</Label>
                      <Input
                        id="train-name"
                        placeholder="e.g., Kerala Express"
                        value={trainName}
                        onChange={(e) => setTrainName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="total-seats">Total Seats</Label>
                    <Input
                      id="total-seats"
                      type="number"
                      placeholder="100"
                      value={totalSeats}
                      onChange={(e) => setTotalSeats(e.target.value)}
                      required
                    />
                  </div>
                    <div className="flex gap-2">
                  <Button type="submit" className="bg-gradient-primary">
                        {editingTrainId ? "Update Train" : "Add Train"}
                      </Button>
                      {editingTrainId && (
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => {
                            setEditingTrainId(null);
                            setTrainNumber("");
                            setTrainName("");
                            setTotalSeats("100");
                          }}
                        >
                          Cancel
                  </Button>
                      )}
                    </div>
                </form>
              </CardContent>
            </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Existing Trains</CardTitle>
                  <CardDescription>Manage existing trains</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {trains.map((train) => (
                      <div key={train.id} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-semibold">{train.train_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {train.train_number} • {train.total_seats} seats
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditTrain(train)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteTrain(train.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                    {trains.length === 0 && (
                      <p className="text-muted-foreground text-center py-4">No trains found</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="routes">
            <Card className="shadow-card">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Route className="h-6 w-6 text-primary" />
                  <div>
                    <CardTitle>Add New Route</CardTitle>
                    <CardDescription>Define train routes between stations</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddRoute} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="train">Select Train</Label>
                    <Select value={selectedTrain} onValueChange={setSelectedTrain} required>
                      <SelectTrigger id="train">
                        <SelectValue placeholder="Choose a train" />
                      </SelectTrigger>
                      <SelectContent>
                        {trains.map((train) => (
                          <SelectItem key={train.id} value={train.id}>
                            {train.train_name} ({train.train_number})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="from-station">From Station</Label>
                      <Select value={fromStation} onValueChange={setFromStation} required>
                        <SelectTrigger id="from-station">
                          <SelectValue placeholder="Select station" />
                        </SelectTrigger>
                        <SelectContent>
                          {stations.map((station) => (
                            <SelectItem key={station.id} value={station.id}>
                              {station.name} ({station.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="to-station">To Station</Label>
                      <Select value={toStation} onValueChange={setToStation} required>
                        <SelectTrigger id="to-station">
                          <SelectValue placeholder="Select station" />
                        </SelectTrigger>
                        <SelectContent>
                          {stations.map((station) => (
                            <SelectItem key={station.id} value={station.id}>
                              {station.name} ({station.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="departure">Departure Time</Label>
                      <Input
                        id="departure"
                        type="time"
                        value={departureTime}
                        onChange={(e) => setDepartureTime(e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="arrival">Arrival Time</Label>
                      <Input
                        id="arrival"
                        type="time"
                        value={arrivalTime}
                        onChange={(e) => setArrivalTime(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Set Fares for Each Bogie Type</Label>
                    <div className="space-y-3 max-h-60 overflow-y-auto border rounded-md p-3">
                      {bogieTypes.map((bogie) => (
                        <div key={bogie.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{bogie.name}</span>
                            <span className="text-sm text-muted-foreground">({bogie.code})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm">₹</span>
                    <Input
                      type="number"
                      step="0.01"
                              placeholder="0.00"
                              value={routeBogieFares[bogie.id] || ""}
                              onChange={(e) => setRouteBogieFares({
                                ...routeBogieFares,
                                [bogie.id]: e.target.value
                              })}
                              className="w-24"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Intermediate Stops (Optional)</Label>
                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-md p-2">
                      {intermediateStops
                        .filter(station => station.id !== fromStation && station.id !== toStation)
                        .map((station) => (
                          <div key={station.id} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`stop-${station.id}`}
                              checked={selectedIntermediateStops.includes(station.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedIntermediateStops([...selectedIntermediateStops, station.id]);
                                } else {
                                  setSelectedIntermediateStops(selectedIntermediateStops.filter(id => id !== station.id));
                                }
                              }}
                              className="rounded"
                            />
                            <label htmlFor={`stop-${station.id}`} className="text-sm">
                              {station.name} ({station.code})
                            </label>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Running Days</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
                        <div key={day} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={`day-${day}`}
                            checked={runningDays.includes(day)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setRunningDays([...runningDays, day]);
                              } else {
                                setRunningDays(runningDays.filter(d => d !== day));
                              }
                            }}
                            className="rounded"
                          />
                          <label htmlFor={`day-${day}`} className="text-sm capitalize">
                            {day}
                          </label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Select the days this train runs. Leave empty for daily service.
                    </p>
                  </div>

                  <Button type="submit" className="bg-gradient-primary">
                    Add Route
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
