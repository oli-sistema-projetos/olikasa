# OliKasa

Aplicativo mobile-first de controle financeiro familiar, desenvolvido com React, TypeScript, Vite, Capacitor e Supabase.

## Configuração do Supabase

1. Crie um projeto no Supabase e execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor.
2. Copie `.env.example` para `.env` e preencha as credenciais públicas do projeto:

   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon
   ```

3. Configure a autenticação por e-mail no Supabase. Se a confirmação de e-mail estiver habilitada, confirme a mensagem enviada antes do primeiro login.

O cliente usa somente a chave `anon`/publishable e as tabelas estão protegidas por RLS. **Nunca coloque `service_role` no aplicativo.** O trigger de cadastro cria a família e o código de convite, ou associa a pessoa a uma família pelo código informado.

## Instalação e execução web

```bash
npm install
npm run dev
```

## Build web e sincronização Android

Pré-requisitos Android: Android Studio, Android SDK e JDK suportado pela versão do Gradle gerada pelo Capacitor.

```bash
npm run build
npx cap add android
npx cap sync
```

`npx cap add android` é necessário somente na primeira criação da plataforma Android. Para as sincronizações seguintes, use `npx cap sync android`.

## Gerar APK debug

No Windows PowerShell, a partir da pasta do projeto:

```powershell
cd android
.\gradlew.bat assembleDebug
```

No macOS/Linux:

```bash
cd android
./gradlew assembleDebug
```

O APK debug fica em `android/app/build/outputs/apk/debug/app-debug.apk`. Para atualizar o APK após mudanças web, rode `npm run build` e `npx cap sync android` antes do Gradle.
