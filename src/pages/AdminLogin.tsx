import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Shield } from "lucide-react";

const AdminLogin = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (username !== "admin" || password !== "admin") {
      toast.error("Invalid admin credentials");
      return;
    }

    setLoading(true);

    try {
      // Simple admin bypass - create a mock session that bypasses RLS
      console.log("Admin login successful - using bypass method");
      
      // Create a mock admin session
      const mockSession = {
        user: {
          id: "admin-bypass-id",
          email: "admin@keralarail.com",
          user_metadata: { full_name: "Admin" }
        },
        access_token: "admin-bypass-token",
        refresh_token: "admin-bypass-refresh"
      };

      // Store in localStorage to bypass Supabase auth
      localStorage.setItem('supabase.auth.token', JSON.stringify(mockSession));
      localStorage.setItem('admin-bypass', 'true');
      
      toast.success("Admin login successful!");
      navigate("/admin/dashboard");
      
    } catch (error: any) {
      console.error("Admin Login Error:", error);
      toast.error("Error logging in as admin");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-elevated">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 rounded-lg bg-accent p-3 w-fit">
            <Shield className="h-8 w-8 text-accent-foreground" />
          </div>
          <CardTitle className="text-2xl">Admin Portal</CardTitle>
          <CardDescription>Kerala Rail Administration</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full bg-accent hover:bg-accent/90"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login as Admin"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminLogin;
