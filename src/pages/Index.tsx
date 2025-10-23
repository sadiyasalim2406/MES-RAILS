import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Train, Search } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const [stations, setStations] = useState<any[]>([]);
  const [fromStation, setFromStation] = useState("");
  const [toStation, setToStation] = useState("");
  const [journeyDate, setJourneyDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetchStations = async () => {
      const { data } = await supabase
        .from("stations")
        .select("*")
        .order("name");
      setStations(data || []);
    };
    fetchStations();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromStation || !toStation) return;
    navigate(`/search?from=${fromStation}&to=${toStation}&date=${journeyDate}`);
  };

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navbar />
      
      <div className="container px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto text-center mb-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 mb-6 px-6 py-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/20">
            <Train className="h-5 w-5 text-white" />
            <span className="text-sm font-medium text-white">Book Train Tickets with Mes Rails</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 bg-gradient-to-r from-white to-white/90 bg-clip-text text-transparent">
            Your Journey Starts Here
          </h1>
          <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
            Experience seamless train travel with our modern booking system. Fast, reliable, and convenient.
          </p>
        </div>

        <Card className="max-w-4xl mx-auto shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
          <CardContent className="p-8 md:p-10">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-foreground mb-2">Find Your Perfect Train</h2>
              <p className="text-muted-foreground">Search and book trains across all routes</p>
            </div>
            
            <form onSubmit={handleSearch} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label htmlFor="from" className="text-sm font-semibold">From Station</Label>
                  <Select value={fromStation} onValueChange={setFromStation} required>
                    <SelectTrigger id="from" className="h-12 border-2 focus:border-primary transition-colors">
                      <SelectValue placeholder="Select departure station" />
                    </SelectTrigger>
                    <SelectContent>
                      {stations.map((station) => (
                        <SelectItem key={station.id} value={station.id}>
                          {station.name} ({station.code}) - {station.district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="to" className="text-sm font-semibold">To Station</Label>
                  <Select value={toStation} onValueChange={setToStation} required>
                    <SelectTrigger id="to" className="h-12 border-2 focus:border-primary transition-colors">
                      <SelectValue placeholder="Select arrival station" />
                    </SelectTrigger>
                    <SelectContent>
                      {stations.map((station) => (
                        <SelectItem key={station.id} value={station.id}>
                          {station.name} ({station.code}) - {station.district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <Label htmlFor="date" className="text-sm font-semibold">Journey Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  className="h-12 border-2 focus:border-primary transition-colors"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white text-lg h-14 gap-3 shadow-lg hover:shadow-xl transition-all duration-300"
                disabled={!fromStation || !toStation}
              >
                <Search className="h-6 w-6" />
                Search Trains
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm hover:shadow-2xl transition-all duration-300 group">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Train className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Extensive Network</h3>
              <p className="text-muted-foreground leading-relaxed">
                Connect across multiple routes with comprehensive station coverage
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm hover:shadow-2xl transition-all duration-300 group">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-secondary to-primary rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Search className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Easy Booking</h3>
              <p className="text-muted-foreground leading-relaxed">
                Simple and intuitive booking process with instant confirmations
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm hover:shadow-2xl transition-all duration-300 group">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-accent to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <Train className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Real-time Updates</h3>
              <p className="text-muted-foreground leading-relaxed">
                Get instant notifications and live updates on your journey
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
