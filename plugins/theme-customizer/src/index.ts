import { installThemeBoot } from '@devex-kit/backstage-plugin-ui-kit';
import { themeCustomizerPlugin } from './plugin';

installThemeBoot();

export { themeCustomizerPlugin, themeCustomizerPlugin as default };
export { ThemeCustomizerPage } from './components/theme-customizer-page';
