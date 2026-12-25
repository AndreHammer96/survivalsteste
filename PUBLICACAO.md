# Publicação
## Web
Rode `npm run build` e envie a pasta `dist` para um site estático:
- itch.io: compacte o `index.html`, crie um projeto HTML e marque "play in browser".
- Netlify Drop: arraste a pasta `dist`.
- GitHub Pages: publique o `index.html` no repositório.

## Android (não testado)
    npm install @capacitor/core @capacitor/cli @capacitor/android
    npx cap init "Football Survivors" com.exemplo.footballsurvivors --web-dir dist
    npx cap add android
    npm run build && npx cap sync && npx cap open android
Requer Android Studio. Fixe a orientação horizontal no AndroidManifest.xml.
