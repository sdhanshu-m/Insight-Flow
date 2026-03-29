import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Typewriter({ text, speed = 20 }: { text: string, speed?: number }) {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let i = 0;
    setDisplayedText('');
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayedText((prev) => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {displayedText}
      <span className="animate-pulse-slow inline-block w-1.5 h-4 ml-1 bg-primary align-middle" />
    </motion.span>
  );
}
