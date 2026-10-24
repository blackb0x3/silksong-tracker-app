import { AppDialogs } from "./components/AppDialogs";
import { AppMainLayout } from "./components/AppMainLayout";
import { useStartupLogging } from "./hooks/useStartupLogging";
import "./App.css";

export default function App() {
  useStartupLogging();
  return (
    <>
      <AppMainLayout />
      <AppDialogs />
    </>
  );
}
