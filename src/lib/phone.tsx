// The in-game phone hosts existing screens. Inside it, links between those
// screens open phone apps instead of leaving the world.
import { createContext, useContext } from 'react';

export type PhoneApp = 'map' | 'progress' | 'room' | 'shop' | 'profile';

export const PhoneContext = createContext<((app: PhoneApp) => void) | null>(null);

/** Opens a phone app, or null when the screen is not inside the phone. */
export const usePhone = () => useContext(PhoneContext);
