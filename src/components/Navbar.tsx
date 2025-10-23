import { Train, User, LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { toast } from "sonner";

export const Navbar = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // Check for admin bypass
    const adminBypass = localStorage.getItem('admin-bypass');
    const adminSession = localStorage.getItem('supabase.auth.token');
    setIsAdmin(!!(adminBypass && adminSession));

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/");
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="rounded-xl bg-gradient-to-br from-primary to-accent p-3 shadow-lg group-hover:shadow-xl transition-all duration-300">
            <Train className="h-7 w-7 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Mes Rails
            </span>
            <span className="text-xs text-muted-foreground -mt-1">Railway Booking System</span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/routes">
              <Button variant="ghost" className="hover:bg-primary/10 transition-colors">
                All Routes
              </Button>
            </Link>
          )}
          {session ? (
            <>
              <Link to="/my-bookings">
                <Button variant="ghost" className="hover:bg-primary/10 transition-colors">
                  My Bookings
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleLogout}
                className="hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" className="gap-2 hover:bg-primary/10 transition-colors">
                  <User className="h-5 w-5" />
                  Login
                </Button>
              </Link>
              <Link to="/auth">
                <Button className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-lg hover:shadow-xl transition-all duration-300">
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
