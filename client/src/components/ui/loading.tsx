import React from 'react';

export function LoadingSpinner() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="glass-container p-8 rounded-xl flex flex-col items-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
        <p className="text-primary font-medium">Loading...</p>
      </div>
    </div>
  );
}