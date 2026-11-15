// Java From Zero: everything under /java, loaded lazily from App.tsx as one
// chunk so the rest of the portfolio doesn't get heavier (§5, §6.11).

import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import "./theme.css";
import { CourseAuthProvider } from "./auth/CourseAuth";
import { CourseLayout } from "./components/CourseLayout";
import { CourseNotFound, Loading } from "./components/States";
import Dashboard from "./pages/Dashboard";
import ModulePage from "./pages/ModulePage";

// Pages that render markdown pull in react-markdown, highlight.js, js-yaml and
// zod; loading them on demand keeps the dashboard light on mobile data.
const LessonPage = lazy(() => import("./pages/LessonPage"));
const ProjectPage = lazy(() => import("./pages/ProjectPage"));
const ResourcePage = lazy(() => import("./pages/ResourcePage"));
const CheckoutCallback = lazy(() => import("./pages/CheckoutCallback"));
const AccountPage = lazy(() => import("./pages/AccountPage"));

export default function CourseApp() {
  return (
    <CourseAuthProvider>
      <Routes>
        <Route element={<CourseLayout />}>
          {/* The sales page (§7.1) arrives in Phase 2; until then /java opens the course. */}
          <Route index element={<Navigate to="learn" replace />} />
          <Route path="learn" element={<Dashboard />} />
          <Route path="learn/:moduleSlug" element={<ModulePage />} />
          <Route path="learn/:moduleSlug/cheatsheet" element={<Lazy el={<ResourcePage kind="cheatsheet" />} />} />
          <Route path="learn/:moduleSlug/practice" element={<Lazy el={<ResourcePage kind="practice" />} />} />
          <Route path="learn/:moduleSlug/:lessonSlug" element={<Lazy el={<LessonPage />} />} />
          <Route path="projects/:projectSlug" element={<Lazy el={<ProjectPage />} />} />
          <Route path="checkout/callback" element={<Lazy el={<CheckoutCallback />} />} />
          <Route path="account" element={<Lazy el={<AccountPage />} />} />
          <Route path="*" element={<CourseNotFound />} />
        </Route>
      </Routes>
    </CourseAuthProvider>
  );
}

const Lazy = ({ el }: { el: React.ReactNode }) => <Suspense fallback={<Loading />}>{el}</Suspense>;
