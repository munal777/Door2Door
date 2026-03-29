import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
  const location = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Package className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">Door2Door</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className={
                location.pathname === "/"
                  ? "text-primary font-medium hover:text-primary/80 transition"
                  : "text-muted-foreground hover:text-foreground transition"
              }
            >
              Home
            </Link>
            <Link
              to="/track"
              className={
                location.pathname === "/track"
                  ? "text-primary font-medium hover:text-primary/80 transition"
                  : "text-muted-foreground hover:text-foreground transition"
              }
            >
              Track Order
            </Link>
            <Link
              to="/services"
              className={
                location.pathname === "/services"
                  ? "text-primary font-medium hover:text-primary/80 transition"
                  : "text-muted-foreground hover:text-foreground transition"
              }
            >
              Services
            </Link>
            <Link
              to="/about"
              className={
                location.pathname === "/about"
                  ? "text-primary font-medium hover:text-primary/80 transition"
                  : "text-muted-foreground hover:text-foreground transition"
              }
            >
              About
            </Link>
          </div>

          <Button asChild>
            <Link to="/register-courier">Get Started</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}
