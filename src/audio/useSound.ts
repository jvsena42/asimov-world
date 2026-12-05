import { useEffect } from 'react';
import { useAtlas } from '../state/store';
import { sound } from './sound';

/** Keeps the synthesiser in step with the Sound setting and clicks on jumps. */
export function useSound(): void {
  const on = useAtlas((s) => s.sound);
  useEffect(() => {
    if (!on) return;
    sound.start();
    const unsubscribe = useAtlas.subscribe((s, prev) => {
      if (s.partId !== prev.partId || s.stopIndex !== prev.stopIndex || s.threadId !== prev.threadId)
        sound.click();
    });
    return () => {
      unsubscribe();
      sound.stop();
    };
  }, [on]);
}
