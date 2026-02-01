import { Button } from "@/components/ui/button";
import {
  Package,
  CheckCircle,
  Clock,
  MapPin,
  Shield,
  Smartphone,
  Users,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import bgImage from "@/assets/bg.jpg";

export default function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <section
        className="relative min-h-screen flex items-center pt-20"
        style={{
          backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.85)), url(${bgImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="container mx-auto px-6 py-20">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-6">
              <Package className="w-6 h-6 text-primary" />
              <span className="text-primary font-medium">
                Nepal's Premier Courier Platform
              </span>
            </div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Deliver Smarter, <span className="text-primary">Not Harder</span>
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl leading-relaxed">
              Door2Door connects senders, courier companies, and riders in one
              unified digital ecosystem. Experience seamless parcel management
              with real-time tracking and local payment integration.
            </p>

            <div className="flex flex-wrap gap-4 mb-16">
              <Button size="lg" className="text-base px-8" asChild>
                <Link to="/register-courier">
                  Register Your Courier
                  <svg
                    className="ml-2 w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-base px-8">
                Explore Services
              </Button>
            </div>

            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Free to Start</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">eSewa Integration</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">24/7 Support</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Everything You Need for Modern Delivery
            </h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              From pickup scheduling to digital proof-of-delivery, we've got
              every step covered.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* On-Demand Pickup */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Clock className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">On-Demand Pickup</h3>
              <p className="text-muted-foreground leading-relaxed">
                Schedule pickups instantly with our consumer app. No more
                waiting in queues.
              </p>
            </div>

            {/* Real-Time Tracking */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Real-Time Tracking</h3>
              <p className="text-muted-foreground leading-relaxed">
                Track your parcels in real-time from pickup to delivery with
                live GPS updates.
              </p>
            </div>

            {/* Secure Delivery */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Secure Delivery</h3>
              <p className="text-muted-foreground leading-relaxed">
                QR-verified deliveries ensure your packages reach the right
                recipient safely.
              </p>
            </div>

            {/* Local Payments */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Smartphone className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Local Payments</h3>
              <p className="text-muted-foreground leading-relaxed">
                Pay with eSewa, Khalti, and other popular Nepali payment
                methods.
              </p>
            </div>

            {/* Rider Network */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Rider Network</h3>
              <p className="text-muted-foreground leading-relaxed">
                Verified riders with complete KYC documentation for trusted
                deliveries.
              </p>
            </div>

            {/* Business CRM */}
            <div className="bg-white rounded-2xl p-8 border shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Business CRM</h3>
              <p className="text-muted-foreground leading-relaxed">
                Powerful CRM for courier companies to manage orders, riders, and
                billing.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
