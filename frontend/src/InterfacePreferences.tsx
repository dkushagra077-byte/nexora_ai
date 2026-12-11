import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

const defaults = { advanced: false, reduced: false, largeText: false, walkthroughs: true, demos: true };
type Preferences = typeof defaults;
const key = 'nexora-interface-v1';
export const tutorialProgressKey = 'nexora-tutorial-progress-v1';
const PreferenceContext = createContext({ preferences: defaults, toggle: (_name: keyof Preferences) => {} });

export function InterfaceProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
      return Object.fromEntries(Object.entries(defaults).map(([name, value]) =>
        [name, typeof stored?.[name] === 'boolean' ? stored[name] : value],
      )) as Preferences;
    } catch { return defaults; }
  });
  useLayoutEffect(() => {
    document.documentElement.dataset.reduceMotion = String(preferences.reduced);
    document.documentElement.dataset.largeText = String(preferences.largeText);
    try { localStorage.setItem(key, JSON.stringify(preferences)); } catch {}
  }, [preferences]);
  function toggle(name: keyof Preferences) {
    setPreferences(current => ({ ...current, [name]: !current[name] }));
  }
  return <PreferenceContext.Provider value={{ preferences, toggle }}>{children}</PreferenceContext.Provider>;
}

export function useInterface() {
  return useContext(PreferenceContext);
}

export function InterfaceSettings() {
  const { preferences, toggle } = useInterface();
  const [message, setMessage] = useState('');
  const controls = [
    ['advanced', 'Advanced layout'],
    ['reduced', 'Reduce motion'],
    ['largeText', 'Larger text'],
    ['walkthroughs', 'Show interactive walkthroughs'],
    ['demos', 'Show visual demonstrations'],
  ] as const;
  return <div data-tour="interface-preferences">
    <fieldset className="interface-fields">
      <legend>Interface and guidance</legend>
      {controls.map(([name, label]) => <label key={name}>
        <input type="checkbox" checked={preferences[name]} onChange={() => toggle(name)}/>{label}
      </label>)}
    </fieldset>
    <button className="subtle" type="button" onClick={() => {
      try {
        localStorage.removeItem(tutorialProgressKey);
        setMessage('Tutorial progress cleared.');
      } catch { setMessage('Tutorial progress could not be cleared in this browser.'); }
    }}>Clear tutorial progress</button>
    {message && <p role="status">{message}</p>}
  </div>;
}
