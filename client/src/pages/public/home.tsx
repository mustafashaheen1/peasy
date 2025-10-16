import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Users, Calendar, CheckCircle } from "lucide-react";

export default function PublicHome() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <header className="bg-gradient-to-r from-primary/90 to-primary px-4 sm:px-6 lg:px-8 py-12 md:py-16 lg:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 md:mb-6">
              Grow Naturally, Together
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-white/90 max-w-3xl mx-auto mb-6 md:mb-8">
              Like plants that thrive when planted together, your career grows best with the right companions. 
              We'll nurture connections that help you both flourish in your own unique ways. 🌱
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
                <a href="/register">
                  Let's Grow! <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <Button asChild size="lg" variant="secondary" className="bg-white/20 text-white border-white hover:bg-white/30">
                <a href="/login" className="text-white">
                  Welcome Back!
                </a>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">How Growth Happens</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            <div className="flex flex-col items-center text-center p-6 rounded-lg border border-gray-100 shadow-sm">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Natural Connections</h3>
              <p className="text-gray-600">
                Like finding the perfect growing conditions, we pair you with someone whose energy complements yours. Together, you'll create an environment where both can thrive. 🌿
              </p>
            </div>
            
            <div className="flex flex-col items-center text-center p-6 rounded-lg border border-gray-100 shadow-sm">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Calendar className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Organic Growth</h3>
              <p className="text-gray-600">
                Growth happens at its own pace. Whether through casual conversations or focused collaborations, let your connection develop naturally without forced expectations. 🌸
              </p>
            </div>
            
            <div className="flex flex-col items-center text-center p-6 rounded-lg border border-gray-100 shadow-sm">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <CheckCircle className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Gentle Guidance</h3>
              <p className="text-gray-600">
                Like sunlight and water for plants, we provide the gentle support and tools you need to nurture meaningful professional relationships. 🌞
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Stories of Growth</h2>
          <div className="grid sm:grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <p className="italic text-gray-600 mb-4">
                "Like two trees that grow stronger when their roots intertwine, my growth partner and I supported each other through new challenges. Their grant expertise helped me flourish while my fresh perspective revitalized their approach. 🌳"
              </p>
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-3">
                  <span className="font-semibold text-primary">SJ</span>
                </div>
                <div>
                  <p className="font-semibold">Sarah Johnson</p>
                  <p className="text-sm text-gray-500">Program Manager</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <p className="italic text-gray-600 mb-4">
                "Nurturing someone's growth rekindled my own passion! Like a garden where different plants support each other, we created something beautiful together that neither could achieve alone. The natural flow of our conversations was remarkable. 🌺"
              </p>
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-3">
                  <span className="font-semibold text-primary">DT</span>
                </div>
                <div>
                  <p className="font-semibold">David Thompson</p>
                  <p className="text-sm text-gray-500">Development Director</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-primary/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Bloom?</h2>
          <p className="text-lg text-gray-600 mb-8">
            Join a community where growth flows naturally. Whether you're putting down new roots or sharing the wisdom you've cultivated, 
            find your place in an ecosystem that nurtures everyone's potential. 🌻
          </p>
          <Button asChild size="lg" className="bg-primary hover:bg-primary/90">
            <a href="/register">
              Plant My Seeds! <ArrowRight className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <h3 className="text-xl font-bold">Peasy</h3>
              <p className="text-gray-400">© {new Date().getFullYear()} Peasy. All rights reserved.</p>
            </div>
            <div className="flex space-x-6">
              <a href="/login" className="text-gray-400 hover:text-white">
                Login
              </a>
              <a href="/register" className="text-gray-400 hover:text-white">
                Register
              </a>
              <Link to="/login?admin=true" className="text-gray-400 hover:text-white opacity-70 hover:opacity-100">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}