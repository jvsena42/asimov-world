import { useEffect, useState } from 'react';
import { xrStore } from './xrStore';

/** "Enter VR", shown only when the browser can open an immersive session. */
export function VRButton() {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    let alive = true;
    void navigator.xr
      ?.isSessionSupported('immersive-vr')
      .then((ok) => alive && setSupported(ok))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  if (!supported) return null;
  return (
    <button type="button" className="brass-button vr-button" onClick={() => void xrStore.enterVR()}>
      Enter VR · preview
    </button>
  );
}
