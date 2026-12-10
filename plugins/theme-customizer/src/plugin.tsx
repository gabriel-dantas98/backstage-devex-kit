import {
  AppRootElementBlueprint,
  createFrontendPlugin,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  SavedThemeApplicator,
  ThemeCustomizerPage,
} from './components/theme-customizer-page';
import { ThemeIndexRedirect } from './index-redirect';

const themeRouteRef = createRouteRef();

const themeIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 3a9 9 0 0 0 0 18h.4a1.6 1.6 0 0 0 1.6-1.6 1.5 1.5 0 0 1 1.5-1.5H16a4 4 0 0 0 4-4c0-.6-.5-1-1-1h-1.2A7 7 0 0 0 12 3zm-5.2 8.2a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm3.1-4.1a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm5 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm2.9 4.1a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z" />
  </svg>
);

const themePage = PageBlueprint.make({
  params: {
    path: '/theme-customizer',
    title: 'Theme',
    icon: themeIcon,
    routeRef: themeRouteRef,
    loader: async () => <ThemeCustomizerPage />,
  },
});

const themeApplicator = AppRootElementBlueprint.make({
  name: 'applicator',
  params: {
    element: <SavedThemeApplicator />,
  },
});

const themeIndex = AppRootElementBlueprint.make({
  name: 'index',
  params: {
    element: <ThemeIndexRedirect />,
  },
});

export const themeCustomizerPlugin = createFrontendPlugin({
  pluginId: 'theme-customizer',
  extensions: [themePage, themeApplicator, themeIndex],
});
