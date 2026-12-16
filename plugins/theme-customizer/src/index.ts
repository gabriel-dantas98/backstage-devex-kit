import { installThemeBoot } from './storage';
import { themeCustomizerPlugin } from './plugin';

installThemeBoot();

export { themeCustomizerPlugin, themeCustomizerPlugin as default };
export { ThemeCustomizerPage } from './components/theme-customizer-page';
