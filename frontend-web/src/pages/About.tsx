import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Target, Users, Zap, ShieldCheck } from "lucide-react";

export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-linear-to-br from-primary/5 to-primary/10">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground">
            About <span className="text-primary">Door2Door</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Revolutionizing the logistics landscape in Nepal by connecting senders, couriers, and riders through a single, seamless platform.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="grid md:grid-cols-2 gap-12">
            <div className="p-8 rounded-2xl bg-slate-50 border shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                To simplify and accelerate delivery operations across Nepal. We aim to empower businesses with cutting-edge tools and provide everyday users with unparalleled reliability and transparency in their parcel deliveries.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-50 border shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Our Vision</h2>
              <p className="text-muted-foreground leading-relaxed">
                To become the backbone of e-commerce and personal logistics in Nepal, fostering a trusted digital ecosystem where every delivery is prompt, secure, and fully traceable from pickup to drop-off.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-6 max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">Why Choose Door2Door?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Trust & Security</h3>
              <p className="text-muted-foreground">
                Verified riders and a secure QR-code-based delivery protocol ensure your packages are always in safe hands.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Users className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Community Driven</h3>
              <p className="text-muted-foreground">
                We support local courier businesses and riders, helping them grow and operate more efficiently in a competitive market.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Zap className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Cutting-Edge Tech</h3>
              <p className="text-muted-foreground">
                From real-time GPS tracking to seamless integration with local payment gateways like eSewa, we bring the best tech to logistics.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
