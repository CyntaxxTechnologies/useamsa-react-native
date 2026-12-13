import { createContext, useContext } from "react";
import type { AmsaContextValue } from './types';

export const AmsaContext = createContext<AmsaContextValue>({} as AmsaContextValue);

export const useAmsa = () => {
    const context = useContext(AmsaContext);
    if (context === undefined) throw new Error('useAmsa must be used within an AmsaProvider');

    return context;
};