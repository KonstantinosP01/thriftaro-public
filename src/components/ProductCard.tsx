import { Heart, MapPin } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

interface ProductCardProps {
  id: number;
  image: string;
  title: string;
  price: number;
  originalPrice?: number;
  size: string;
  brand: string;
  location: string;
  isNew?: boolean;
}

const ProductCard = ({
  id,
  image,
  title,
  price,
  originalPrice,
  size,
  brand,
  location,
  isNew,
}: ProductCardProps) => {
  const [isFavorited, setIsFavorited] = useState(false);

  return (
    <Link to={`/product/${id}`} className="block h-full">
      <article className="group relative bg-card rounded-2xl overflow-hidden border border-border hover:border-primary/30 hover:shadow-card-hover transition-all duration-300 h-full flex flex-col">
        {/* Image Container */}
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Favorite Button - Prevent link click */}
          <button
            onClick={(e) => {
              e.preventDefault();
              setIsFavorited(!isFavorited);
            }}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-card/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform z-10"
            aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart
              className={`w-5 h-5 transition-colors ${isFavorited ? "fill-accent text-accent" : "text-muted-foreground"
                }`}
            />
          </button>

          {/* New Badge */}
          {isNew && (
            <span className="absolute top-3 left-3 px-2.5 py-1 bg-primary text-primary-foreground text-xs font-medium rounded-full">
              New
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-grow">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
              {brand}
            </span>
            <span className="text-xs text-muted-foreground">• {size}</span>
          </div>

          <h3 className="font-medium text-foreground line-clamp-1 mb-2 group-hover:text-primary transition-colors">
            {title}
          </h3>

          <div className="flex items-center justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-foreground">€{price}</span>
              {originalPrice && (
                <span className="text-sm text-muted-foreground line-through">
                  €{originalPrice}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" />
            <span>{location}</span>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default ProductCard;