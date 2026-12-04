import { HourlyForecast, Sensors } from './components';
import { useEffect, useState } from 'react';
import { usePixelShift } from './hooks/usePixelShift.ts';

const DEFAULT_ROTATION_SECONDS = 30;
const configuredRotationSeconds = Number(import.meta.env.VITE_ROTATION_SECONDS);
// An unset placeholder survives env.sh substitution as the raw DISPLAY_APP_ name, which is NaN.
const ROTATION_MS = (Number.isFinite(configuredRotationSeconds) && configuredRotationSeconds > 0
  ? configuredRotationSeconds
  : DEFAULT_ROTATION_SECONDS) * 1000;

type Page = 'sensors' | 'weather';

function App() {
  const [page, setPage] = useState<Page>('sensors');
  const shift = usePixelShift();

  useEffect(() => {
    const interval = setInterval(() => {
      setPage((current) => current === 'sensors' ? 'weather' : 'sensors');
    }, ROTATION_MS);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="h-screen overflow-hidden"
             style={ { transform: `translate(${ shift.x }px, ${ shift.y }px)` } }>
      {
        page === 'sensors' &&
        <div className="flex justify-evenly items-center h-full">
          <Sensors/>
        </div>
      }
      {
        page === 'weather' &&
        <HourlyForecast/>
      }
    </section>
  );
}

export default App;
