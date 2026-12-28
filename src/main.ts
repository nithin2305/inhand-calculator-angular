import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .then(() => {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(() => {});
      }, {once:true});
      if (document.readyState === 'complete') navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(() => {});
    }
  })
  .catch((err) => console.error(err));
