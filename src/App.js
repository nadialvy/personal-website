import { lazy, Suspense } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import Greetings from "./pages/Greetings";
import Loading from "./component/Loading";

const Igsas = lazy(() => import("./pages/Igsas"));
const Framework = lazy(() => import("./pages/Framework"));
const ZeroTwo = lazy(() => import("./pages/ZeroTwo"));
const SpinningWheel = lazy(() => import("./pages/SpinningWheel"));

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Greetings />} />
        <Route path="/igsas" element={<Igsas />} />
        <Route path="/framework" element={<Framework />} />
        <Route path="/zero-two" element={<ZeroTwo />} />
        <Route path="/spinning-wheel" element={<SpinningWheel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
