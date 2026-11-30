# Rota Sustentável RMR (PWA)

Roteamento multicritério (tempo, custo e CO₂) para a Região Metropolitana do Recife.

## Publicar (Vercel)
1. Em vercel.com, **Add New > Project** e importe este repositório do GitHub.
2. Framework: **Other**. Não precisa de build. Clique em **Deploy**.
3. Abra a URL `https://...vercel.app` no celular: o navegador oferece **Instalar**.

> O PWA só instala e funciona offline em **HTTPS** (a Vercel já fornece) ou em `localhost`.

## Banco de dados
Rode `supabase.sql` no SQL Editor do Supabase (cria a tabela `viagens` com RLS).
No Supabase, em Authentication > URL Configuration, coloque a URL publicada em **Site URL**.

## Atualizar o app instalado
Altere o número em `VERSAO` no `sw.js` (ex.: `rota-rmr-v2`) a cada publicação.
