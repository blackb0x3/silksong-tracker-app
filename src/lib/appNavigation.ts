import { createContext, useContext } from "react";

export type AppTab = "Progress" | "Room atlas" | "Save data" | "Help";
export type ProgressTarget = { itemId: string; requestId: number };
export type AppNavigation = {
  showLocation: (sceneId: string, itemId: string) => void;
  showProgress: (itemId: string) => void;
  progressTarget: ProgressTarget | null;
  clearProgressTarget: () => void;
};
export const AppNavigationContext = createContext<AppNavigation | null>(null);
export function useAppNavigation() { return useContext(AppNavigationContext); }
