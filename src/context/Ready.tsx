import { createContext, useContext } from 'react';

/** True once the preloader has opened, so the hero can play its entrance. */
export const ReadyCtx = createContext(false);
export const useReady = () => useContext(ReadyCtx);
