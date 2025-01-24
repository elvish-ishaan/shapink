import { useState, useEffect } from 'react';

/**
 * Custom React hook to get the current mouse position (x, y) on the screen.
 * @returns {{ x: number, y: number }} The current x and y coordinates of the mouse pointer.
 */
export function useMousePosition(): { x: number; y: number } {
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    // Handler function to update the position state when the mouse moves
    const handleMouseMove = (event: MouseEvent) => {
      setPosition({ x: event.clientX, y: event.clientY });
    };

    // Add the mousemove event listener
    window.addEventListener('mousemove', handleMouseMove);

    // Cleanup function to remove the event listener
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []); // Empty dependency array ensures the effect runs only once

  return position;
}