import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Clock, MapPin, Shield, Smartphone, Users, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function Services() {
  const services = [
    {
      icon: Clock,
      title: "On-Demand Pickup",
      description: "Schedule pickups instantly through our user-friendly app. Never wait in long queues at the courier office again. We come to your doorstep.",
    },
    {
      icon: MapPin,
      title: "Real-Time Tracking",
      description: "Keep an eye on your parcels in real-time. Our live GPS tracking ensures you always know exactly where your package is, from pickup to delivery.",
    },
    {
      icon: Shield,
      title: "Secure Delivery",
      description: "Security is our top priority. With QR-verified deliveries and complete rider KYC, we ensure your packages safely reach the intended recipient.",
    },
    {
      icon: Smartphone,
      title: "Local Payments",
      description: "Seamless integration with popular Nepali payment gateways. Pay for your deliveries quickly and securely using eSewa, Khalti, and more.",
    },
    {
      icon: Users,
      title: "Verified Rider Network",
      description: "Our extensive network consists only of verified riders with complete KYC documentation, ensuring a trusted and professional delivery experience.",
    },
    {
      icon: TrendingUp,
      title: "Business CRM",
      description: "A powerful, all-in-one CRM solution for courier companies to effortlessly manage orders, dispatch riders, and handle billing and invoicing.",
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-linear-to-br from-primary/5 to-primary/10 grow">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
            Our <span className="text-primary">Services</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-10">
            Comprehensive logistics solutions tailored for individuals, businesses, and courier services across Nepal.
          </p>
          <Button size="lg" asChild>
            <Link to="/register-courier">
              Get Started with Door2Door
            </Link>
          </Button>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => {
              const Icon = service.icon;
              return (
                <div key={index} className="bg-slate-50 rounded-2xl p-8 border hover:shadow-lg transition-all duration-300 group">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                    <Icon className="w-7 h-7 text-primary group-hover:text-white transition-colors duration-300" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4">{service.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {service.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground text-center">
        <div className="container mx-auto px-6 max-w-4xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to transform your delivery experience?</h2>
          <p className="text-lg mb-8 opacity-90">
            Join thousands of users and businesses who already trust Door2Door for their logistics needs.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
             <Button size="lg" variant="secondary" asChild>
                <Link to="/register-courier" className="text-primary">Register Your Business</Link>
             </Button>
             <Button size="lg" variant="outline" className="bg-transparent text-white border-white hover:bg-white hover:text-primary font-medium" asChild>
                <Link to="/track">Track a Package</Link>
             </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
