interface PeasyLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PeasyLogo({ className = "", size = 'md' }: PeasyLogoProps) {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8', 
    lg: 'w-12 h-12'
  };

  return (
    <div className={`inline-flex items-center ${className}`}>
      <div className={`relative ${sizeClasses[size]} mr-2`}>
        {/* Leaf-shaped P using SVG */}
        <svg 
          viewBox="0 0 100 100" 
          className="w-full h-full"
          fill="none"
        >
          {/* Leaf outline creating the P shape */}
          <path
            d="M15 10 
               C15 10, 45 5, 65 25
               C80 40, 75 55, 60 60
               L35 60
               L35 70
               C35 70, 50 65, 65 75
               C80 85, 75 95, 55 95
               C35 95, 15 85, 15 70
               Z"
            fill="currentColor"
            className="text-primary opacity-90"
          />
          
          {/* Inner cutout to form the P */}
          <path
            d="M25 20
               C25 20, 40 18, 50 30
               C55 38, 52 45, 45 48
               L25 48
               Z"
            fill="white"
          />
          
          {/* Leaf vein details */}
          <path
            d="M20 25 C30 30, 40 35, 50 45"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            className="text-primary/60"
          />
          <path
            d="M20 35 C25 38, 35 42, 45 50"
            stroke="currentColor"
            strokeWidth="1"
            fill="none"
            className="text-primary/40"
          />
          <path
            d="M20 45 C28 50, 38 55, 48 65"
            stroke="currentColor"
            strokeWidth="1"
            fill="none"
            className="text-primary/40"
          />
        </svg>
      </div>
      
      <span className="font-bold text-xl bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
        Peasy
      </span>
    </div>
  );
}