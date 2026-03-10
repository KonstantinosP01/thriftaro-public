import { Search, Heart, MessageCircle, User, Menu, X, LogOut, Package } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSearch } from "@/contexts/SearchContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = useSearch();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fetch all products for suggestions
  const { data: allProducts } = useQuery({
    queryKey: ['all-products-search'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('title, category, size, condition')
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Generate suggestions based on input
  const getSuggestions = () => {
    if (!localSearch || !allProducts) return [];

    const query = localSearch.toLowerCase();
    const suggestions = new Set<string>();

    // Add matching titles
    allProducts.forEach(product => {
      if (product.title?.toLowerCase().includes(query)) {
        suggestions.add(product.title);
      }
      if (product.category?.toLowerCase().includes(query)) {
        suggestions.add(product.category);
      }
      if (product.size?.toLowerCase().includes(query)) {
        suggestions.add(`Size ${product.size}`);
      }
      if (product.condition?.toLowerCase().includes(query)) {
        suggestions.add(product.condition);
      }
    });

    return Array.from(suggestions).slice(0, 5);
  };

  const suggestions = getSuggestions();

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAuthClick = () => {
    if (!user) {
      navigate('/auth');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localSearch.trim()) {
      setSearchQuery(localSearch);
      setShowSuggestions(false);
      navigate('/search');
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalSearch(value);
    setShowSuggestions(value.length > 0);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setLocalSearch(suggestion);
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    navigate('/search');
  };

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-md border-b border-border">
      <div className="container mx-auto">
        <div className="flex items-center justify-between h-16 px-4 lg:px-0">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2" onClick={() => setSearchQuery('')}>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">V</span>
            </div>
            <span className="text-xl font-bold text-foreground">Vintaged</span>
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground z-10" />
              <input
                type="text"
                value={localSearch}
                onChange={handleSearchChange}
                onFocus={() => localSearch && setShowSuggestions(true)}
                placeholder="Search for clothes, brands, categories..."
                className="w-full pl-10 pr-4 py-2.5 bg-muted rounded-full border border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full mt-2 w-full bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-4 py-2.5 text-left hover:bg-muted transition-colors flex items-center gap-2"
                    >
                      <Search className="w-4 h-4 text-muted-foreground" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <Heart className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => navigate('/messages')}
                >
                  <MessageCircle className="w-5 h-5" />
                </Button>

                {/* User Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="rounded-full w-10 h-10 p-0 overflow-hidden border border-border hover:border-primary ml-2">
                      <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/profile')}>
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/orders')}>
                      <Package className="mr-2 h-4 w-4" />
                      <span>Orders</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/sell')}>
                      <span className="font-semibold text-primary">Sell now</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={logout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground"
                onClick={handleAuthClick}
              >
                <User className="w-5 h-5" />
              </Button>
            )}

            <Link to="/sell" className="ml-2">
              <Button variant="hero" size="sm">
                Sell Now
              </Button>
            </Link>
          </nav>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* Mobile Search */}
        <div className="md:hidden px-4 pb-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={localSearch}
              onChange={handleSearchChange}
              placeholder="Search for clothes..."
              className="w-full pl-10 pr-4 py-2.5 bg-muted rounded-full border border-border focus:border-primary focus:outline-none transition-all"
            />
          </form>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <nav className="md:hidden border-t border-border py-4 px-4 animate-fade-in">
            <div className="flex flex-col gap-2">
              {user && (
                <>
                  <div className="px-4 py-2 text-sm text-muted-foreground">
                    Signed in as <span className="font-medium text-foreground">{user.email}</span>
                  </div>
                  <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition-colors">
                    <Heart className="w-5 h-5" />
                    <span>Favorites</span>
                  </a>
                  <Link to="/messages" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition-colors">
                    <MessageCircle className="w-5 h-5" />
                    <span>Messages</span>
                  </Link>
                </>
              )}
              <button
                onClick={handleAuthClick}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted transition-colors w-full text-left"
              >
                {user ? <LogOut className="w-5 h-5" /> : <User className="w-5 h-5" />}
                <span>{user ? 'Logout' : 'Login / Sign Up'}</span>
              </button>
              <Link to="/sell" className="mt-2">
                <Button variant="hero" className="w-full">
                  Sell Now
                </Button>
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;