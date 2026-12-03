import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import Stage2dHeroDemo from './Stage2dHeroDemo.vue';
import LibraryCards from './LibraryCards.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'home-hero-image': () => h(Stage2dHeroDemo),
    });
  },
  enhanceApp({ app }) {
    app.component('Stage2dHeroDemo', Stage2dHeroDemo);
    app.component('LibraryCards', LibraryCards);
  },
};
