# Alexy Talks — Publicação no GitHub Pages

O **Alexy Talks** é um aplicativo web estático (HTML/CSS/JS) conectado diretamente ao Firebase Authentication e Cloud Firestore, pronto para rodar no **GitHub Pages**.

## Como publicar no GitHub

1. Baixe os arquivos do projeto (ou faça push para um repositório no GitHub com branch `main`).
2. No repositório do GitHub, abra **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. O workflow em `.github/workflows/deploy.yml` gerará automaticamente a pasta `dist/` e publicará o site HTML em `https://<seu-usuario>.github.io/<nome-do-repositorio>/`.

> Caso prefira subir apenas os arquivos já compilados em HTML, execute `npm run build` localmente e publique o conteúdo da pasta `dist/`.

## Passo obrigatório para o login Google funcionar no GitHub Pages

Por segurança do Firebase, o login com Google só funciona em domínios autorizados:

1. Acesse o [Firebase Console](https://console.firebase.google.com/project/gen-lang-client-0090024276/authentication/settings).
2. Vá em **Authentication → Settings → Authorized domains**.
3. Clique em **Add domain** e adicione `<seu-usuario>.github.io` (ou seu domínio personalizado).
